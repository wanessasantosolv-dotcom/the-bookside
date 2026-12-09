"use client";

import { fichasComAntigas, type Ficha, type LivroDoClube, type Membro } from "@/lib/clubes";
import { mesmaObra } from "@/lib/mesma-obra";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { meuId } from "@/lib/social";
import { supabase } from "@/lib/supabase";

/** "leu": não está entre os lidos da estante, precisa perguntar · "nota": está, mas sem avaliação */
export type LidoSemMim = { l: LivroDoClube; pergunta: "leu" | "nota"; meu?: LivroSalvo };
export type Preenchida = { id: string; clube: string; titulo: string };

const AVISOS = "bookside-fichas-preenchidas";
export function fichasPreenchidas(): Preenchida[] {
  try {
    return JSON.parse(localStorage.getItem(AVISOS) ?? "[]");
  } catch {
    return [];
  }
}
export function guardarPreenchidas(lista: Preenchida[]) {
  try {
    localStorage.setItem(AVISOS, JSON.stringify(lista.filter((p, i) => lista.findIndex((x) => x.id === p.id) === i).slice(-60)));
  } catch {
    /* sem localStorage: só não mostra o aviso */
  }
}

/** a ficha que veio da revista antiga do clube já fala por mim (o nome bate com o meu) */
function tenhoAntiga(l: LivroDoClube, eu: string) {
  if (!l.fichas_antigas?.length) return false;
  const { nome, usuario } = usePerfil.getState();
  const mim = { usuario_id: eu, pessoa: { id: eu, nome, usuario, foto: null } } as unknown as Membro;
  return fichasComAntigas(l, [{ autor: eu } as Ficha], [mim]).length - 1 < l.fichas_antigas.filter((a) => a.pessoa).length;
}

/**
 * Livros que o clube leu antes do app e em que eu ainda não apareço.
 * Se o livro está na minha estante como lido e avaliado, a minha ficha do clube é preenchida com ele
 * (sem aviso no feed e sem passar por cima de ficha que já exista). O resto volta como pergunta.
 */
export async function completarLidos(livros: LivroDoClube[]): Promise<LidoSemMim[]> {
  const eu = meuId();
  const antigos = livros.filter((l) => l.estado === "lido" && l.livro.historico);
  if (!supabase || !eu || !antigos.length) return [];
  const ids = antigos.map((l) => l.id);
  const [fichas, progresso] = await Promise.all([
    supabase.from("fichas").select("clube_livro_id").eq("autor", eu).in("clube_livro_id", ids),
    supabase.from("progresso_leitura").select("clube_livro_id,status").eq("usuario_id", eu).in("clube_livro_id", ids),
  ]);
  if (fichas.error || progresso.error) return [];
  const resolvidos = new Set([
    ...(fichas.data ?? []).map((f) => f.clube_livro_id as string),
    // "não li" fica guardado como não comecei
    ...(progresso.data ?? []).filter((p) => p.status === "nao_comecei").map((p) => p.clube_livro_id as string),
  ]);
  const { livros: estante, publicarNoFeed } = usePerfil.getState();
  const perguntas: LidoSemMim[] = [];
  const novas: { l: LivroDoClube; ficha: Record<string, unknown> }[] = [];
  for (const l of antigos) {
    if (resolvidos.has(l.id) || tenhoAntiga(l, eu)) continue;
    const meu = estante.find((x) => mesmaObra(x, l.livro));
    // a pessoa escolheu não mostrar a ficha neste clube
    if (meu?.fichaNoClube?.[l.id] === false) continue;
    if (meu?.status !== "lido") perguntas.push({ l, pergunta: "leu", meu });
    else if (!meu.nota) perguntas.push({ l, pergunta: "nota", meu });
    else {
      // quem não publica no feed leva só a nota; o texto continua só no perfil
      const t = meu.fichaClubes?.[l.id] ?? (meu.fichaUnificadaEm ? false : publicarNoFeed);
      const detalhes = meu.fichaClubesDetalhes?.[l.id] ?? (meu.fichaUnificadaEm ? false : publicarNoFeed);
      novas.push({
        l,
        ficha: {
          clube_livro_id: l.id,
          autor: eu,
          nota: meu.nota,
          notas: Object.fromEntries(Object.entries(meu.notas ?? {}).filter(([, v]) => v)),
          personagem: (detalhes && meu.personagem?.slice(0, 80)) || null,
          citacao: (detalhes && meu.citacao?.slice(0, 400)) || null,
          texto: (t && meu.resenha?.slice(0, 4000)) || null,
          spoiler: !!(t && meu.resenha && meu.resenhaSpoiler),
          criado_em: l.encerrado_em ?? l.criado_em,
        },
      });
    }
  }
  if (novas.length) {
    const { data, error } = await supabase
      .from("fichas")
      .upsert(
        novas.map((n) => n.ficha),
        { onConflict: "clube_livro_id,autor", ignoreDuplicates: true },
      )
      .select("clube_livro_id");
    if (!error && data?.length) {
      const criadas = new Set(data.map((f) => f.clube_livro_id as string));
      guardarPreenchidas([...fichasPreenchidas(), ...novas.filter((n) => criadas.has(n.l.id)).map(({ l }) => ({ id: l.id, clube: l.clube_id, titulo: l.livro.titulo }))]);
    }
  }
  return perguntas;
}
