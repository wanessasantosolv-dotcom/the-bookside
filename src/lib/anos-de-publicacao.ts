"use client";

import { useEffect, useState } from "react";
import { buscaDoApp, chaveTitulo } from "@/lib/catalogo";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

const tentados = new Set<string>();
const mesmaAutoria = (a: string, b: string) => {
  const x = chaveTitulo(a), y = chaveTitulo(b);
  return !x || !y || x.includes(y) || y.includes(x);
};

/** busca o ano e as páginas de um livro no catálogo e guarda; só acerta quando título e autoria batem */
async function descobrir(l: LivroSalvo) {
  try {
    const achados = await buscaDoApp(`${l.titulo} ${l.autor}`.trim());
    const certo = achados.find((r) => (r.ano || r.paginas) && chaveTitulo(r.titulo) === chaveTitulo(l.titulo) && mesmaAutoria(r.autor, l.autor));
    const dados: { ano?: number; paginas?: number } = {};
    if (certo?.ano && !l.ano) dados.ano = certo.ano;
    if (certo?.paginas && !l.paginas) dados.paginas = certo.paginas;
    if (dados.ano || dados.paginas) usePerfil.getState().editarLivro(l, dados, { silenciarProgresso: true });
  } catch { /* sem rede ou sem resultado: tenta de novo na próxima sessão */ }
}

/** 4 buscas por vez, uma única vez por livro; devolve quando acabou */
export async function completarAnosDePublicacao(livros: LivroSalvo[], limite = 60) {
  const fila = livros.filter((l) => (!l.ano || !l.paginas) && !tentados.has(l.id)).slice(0, limite);
  fila.forEach((l) => tentados.add(l.id));
  await Promise.all(Array.from({ length: 4 }, async () => { for (let l = fila.shift(); l; l = fila.shift()) await descobrir(l); }));
}

/** em segundo plano, logo que o perfil carrega: quando a retrospectiva abrir, os anos já estão guardados */
export function iniciarAnosDePublicacao() {
  const t = setTimeout(() => {
    const lidos = usePerfil.getState().livros.filter((l) => l.status === "lido");
    void completarAnosDePublicacao(lidos, 80);
  }, 6000);
  return () => clearTimeout(t);
}

/** na retrospectiva: espera (no máximo 7 segundos) o que falta, para a primeira abertura já sair completa */
export function useAnosDePublicacao(livros: LivroSalvo[], ativo: boolean) {
  const faltam = livros.some((l) => (!l.ano || !l.paginas) && !tentados.has(l.id));
  const [pronto, setPronto] = useState(!faltam);
  useEffect(() => {
    if (!ativo || pronto) return;
    let vivo = true;
    const fim = () => vivo && setPronto(true);
    const limite = setTimeout(fim, 7000);
    void completarAnosDePublicacao(livros).then(() => { clearTimeout(limite); fim(); });
    return () => { vivo = false; clearTimeout(limite); };
    // roda uma vez ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo]);
  return pronto || !ativo;
}
