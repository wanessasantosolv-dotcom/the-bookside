"use client";

import { useClube } from "@/components/clube/Contexto";
import { fichasDoClube, progressoDoClube, type Ficha, type LivroDoClube, type Membro, type Progresso } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

/**
 * Dados e ranking do clube. Tudo sai só dos dados do clube (leituras, progresso,
 * fichas e encontros), sem baixar a estante de ninguém.
 */

export type Dados = { progresso: Progresso[]; fichas: Ficha[] };

export function useDadosDoClube() {
  const { livros } = useClube();
  const ids = livros.filter((l) => l.estado !== "sugerido").map((l) => l.id);
  const chave = ids.join();
  const progresso = useConsulta(() => progressoDoClube(ids), [chave]);
  const fichas = useConsulta(() => fichasDoClube(ids), [chave]);
  const dados: Dados | null = progresso.dados && fichas.dados ? { progresso: progresso.dados, fichas: fichas.dados } : null;
  return dados;
}

export type LinhaRanking = { m: Membro; leituras: number; emDia: number; fichas: number; paginas: number; media: number | null; pontos: number; posicao: number };

export const anoDe = (l: LivroDoClube) => new Date(l.encerrado_em ?? l.iniciado_em ?? l.criado_em).getFullYear();

/** pontos: 3 por leitura terminada, +1 se terminou no prazo, 2 por ficha deixada */
export function ranking(membros: Membro[], livros: LivroDoClube[], d: Dados, ano: number | null): LinhaRanking[] {
  const doPeriodo = new Map(livros.filter((l) => l.estado !== "sugerido" && (ano === null || anoDe(l) === ano)).map((l) => [l.id, l]));
  const linhas = membros.map((m) => {
    const minhas = d.progresso.filter((p) => p.usuario_id === m.usuario_id && p.status === "terminei" && doPeriodo.has(p.clube_livro_id));
    const emDia = minhas.filter((p) => {
      const prazo = doPeriodo.get(p.clube_livro_id)?.prazo;
      return prazo && p.atualizado_em.slice(0, 10) <= prazo.slice(0, 10);
    }).length;
    const minhasFichas = d.fichas.filter((f) => f.autor === m.usuario_id && doPeriodo.has(f.clube_livro_id));
    const fichas = minhasFichas.length;
    const paginas = minhas.reduce((t, p) => t + (doPeriodo.get(p.clube_livro_id)?.livro.paginas ?? 0), 0);
    const notas = minhasFichas.map((f) => f.nota).filter((n): n is number => !!n);
    const media = notas.length >= 2 ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
    return { m, leituras: minhas.length, emDia, fichas, paginas, media, pontos: minhas.length * 3 + emDia + fichas * 2, posicao: 0 };
  });
  linhas.sort((a, b) => b.pontos - a.pontos || b.leituras - a.leituras || a.m.entrou_em.localeCompare(b.m.entrou_em));
  let anterior = -1;
  let pos = 0;
  linhas.forEach((l, i) => {
    if (l.pontos !== anterior) pos = i + 1;
    anterior = l.pontos;
    l.posicao = pos;
  });
  return linhas;
}
