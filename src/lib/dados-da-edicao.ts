"use client";

import { useEffect, useState } from "react";
import { livroPeloCodigo, livrosDoGoogle, type LivroBusca } from "@/lib/catalogo";
import { mesmaObra } from "@/lib/mesma-obra";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/**
 * O que identifica a edição (páginas, ano, editora, idioma, ISBN), para quem guardou o livro
 * sem isso. Editora e ISBN só valem da mesma edição; páginas e ano podem vir de outra em português.
 */
export type DadosDaEdicao = Pick<LivroBusca, "paginas" | "ano" | "editora" | "idioma" | "isbn">;
type Livro = { id: string; titulo: string; autor: string };

const CHAVE = "bookside-edicoes-v1";
const MES = 30 * 864e5;
type Guardado = { em: number; d: DadosDaEdicao };
const ler = (): Record<string, Guardado> => { try { return JSON.parse(localStorage.getItem(CHAVE) ?? "{}"); } catch { return {}; } };
function guardar(id: string, d: DadosDaEdicao) {
  try {
    const todos = Object.entries({ ...ler(), [id]: { em: Date.now(), d } }).sort((a, b) => b[1].em - a[1].em).slice(0, 300);
    localStorage.setItem(CHAVE, JSON.stringify(Object.fromEntries(todos)));
  } catch { /* sem armazenamento */ }
}

/** junta a edição guardada com o que outra, da mesma obra e em português, souber */
export function juntarEdicao(livro: Livro, achados: LivroBusca[]): DadosDaEdicao {
  const mesma = achados.find((a) => a.id === livro.id);
  const outras = achados.filter((a) => a !== mesma && mesmaObra(a, livro) && (!a.idioma || a.idioma === "pt"));
  // livretos e amostras não servem de medida: vale a mediana das edições
  const paginas = outras.map((a) => a.paginas ?? 0).filter((n) => n >= 20).sort((a, b) => a - b);
  const d: DadosDaEdicao = {
    paginas: mesma?.paginas ?? paginas[Math.floor((paginas.length - 1) / 2)],
    ano: mesma?.ano ?? outras.find((a) => a.ano)?.ano,
    editora: mesma?.editora,
    idioma: mesma?.idioma ?? outras.find((a) => a.idioma)?.idioma,
    isbn: mesma?.isbn,
  };
  return Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) as DadosDaEdicao;
}

const pedidos = new Map<string, Promise<DadosDaEdicao>>();
export function dadosDaEdicao(livro: Livro): Promise<DadosDaEdicao> {
  const g = ler()[livro.id];
  if (g && Date.now() - g.em < MES) return Promise.resolve(g.d);
  const emCurso = pedidos.get(livro.id);
  if (emCurso) return emCurso;
  const sem = (t: string) => t.replace(/"/g, "");
  const espera = AbortSignal.timeout(9000);
  // pelo código vem a edição exata; pela busca, o que faltar nela
  const p = Promise.all([livroPeloCodigo(livro.id, espera).catch(() => null), livrosDoGoogle(`intitle:"${sem(tituloLimpo(livro.titulo))}"${livro.autor && !livro.autor.startsWith("autoria") ? ` inauthor:"${sem(livro.autor)}"` : ""}`, undefined, espera)])
    .then(([exata, outros]) => { const achados = exata ? [exata, ...outros.filter((o) => o.id !== exata.id)] : outros; const d = juntarEdicao(livro, achados); guardar(livro.id, d); return d; })
    .finally(() => pedidos.delete(livro.id));
  pedidos.set(livro.id, p);
  return p;
}

export function useDadosDaEdicao(livro: Livro | null | undefined, completo: boolean) {
  const [estado, setEstado] = useState<{ id: string; d: DadosDaEdicao }>();
  const { id, titulo, autor } = livro ?? {};
  useEffect(() => {
    if (!id || !titulo || completo) return;
    let vivo = true;
    dadosDaEdicao({ id, titulo, autor: autor ?? "" }).then((d) => { if (vivo) setEstado({ id, d }); }).catch(() => {});
    return () => { vivo = false; };
  }, [id, titulo, autor, completo]);
  return estado?.id === id ? estado?.d : undefined;
}

/** quem está lendo um livro sem o total de páginas não vê a barra: o total é procurado sozinho */
export function CompletarPaginas() {
  const livros = usePerfil((s) => s.livros);
  const hidratado = usePerfil((s) => s.onboardingConcluido);
  const faltam = livros.filter((l) => l.titulo && !l.paginas && ((l.status ?? "lendo") === "lendo" || l.status === "pausado")).slice(0, 6);
  const chave = faltam.map((l) => l.id).join("|");
  useEffect(() => {
    if (!hidratado || !chave) return;
    const espera = setTimeout(() => {
      for (const id of chave.split("|")) {
        const l = usePerfil.getState().livros.find((x) => x.id === id);
        if (!l) continue;
        void dadosDaEdicao(l).then(({ paginas }) => {
          // a pessoa pode ter preenchido, ou passado desse ponto, enquanto a resposta vinha
          const agora = usePerfil.getState().livros.find((x) => x.id === id);
          if (paginas && agora && !agora.paginas && (agora.paginaAtual ?? 0) <= paginas) usePerfil.getState().editarLivro(agora, { paginas });
        }).catch(() => {});
      }
    }, 2500);
    return () => clearTimeout(espera);
  }, [hidratado, chave]);
  return null;
}
