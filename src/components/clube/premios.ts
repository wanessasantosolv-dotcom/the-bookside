import { anoDe, type Dados, type LinhaRanking } from "@/components/clube/Conquistas";
import type { LivroDoClube } from "@/lib/clubes";

export type Premio = { id: string; objeto: string; nome: string; quem: LinhaRanking[] };

export function premiosDe(linhas: LinhaRanking[], livros: LivroDoClube[], d: Dados, ano: number | null): Premio[] {
  const melhores = (valor: (l: LinhaRanking) => number | null, menor = false) => {
    const com = linhas.filter((l) => (valor(l) ?? 0) > 0);
    if (!com.length) return [];
    const vs = com.map((l) => valor(l)!);
    const alvo = menor ? Math.min(...vs) : Math.max(...vs);
    return com.filter((l) => valor(l) === alvo);
  };
  // quem terminou primeiro cada livro do período
  const primeiras = new Map<string, number>();
  for (const l of livros.filter((x) => x.estado !== "sugerido" && (ano === null || anoDe(x) === ano))) {
    const [primeira] = d.progresso.filter((p) => p.clube_livro_id === l.id && p.status === "terminei").sort((a, b) => a.atualizado_em.localeCompare(b.atualizado_em));
    if (primeira) primeiras.set(primeira.usuario_id, (primeiras.get(primeira.usuario_id) ?? 0) + 1);
  }
  const lista: Premio[] = [];
  // prêmio que todo mundo ganha não é prêmio
  const add = (id: string, objeto: string, nome: string, quem: LinhaRanking[]) => {
    if (quem.length && (quem.length < linhas.length || linhas.length === 1)) lista.push({ id, objeto, nome, quem });
  };
  add("pilha", "a pilha", "quem mais leu", melhores((l) => l.leituras));
  add("maratona", "a maratona", "mais páginas viradas", melhores((l) => l.paginas));
  add("largada", "a largada", "primeiro a terminar", melhores((l) => primeiras.get(l.m.usuario_id) ?? 0));
  add("relogio", "o relógio", "sempre no prazo", melhores((l) => l.emDia));
  add("caneta", "a caneta", "quem mais escreveu", melhores((l) => l.fichas));
  if (linhas.filter((l) => l.media !== null).length >= 2) {
    const mole = melhores((l) => l.media);
    const afiada = melhores((l) => l.media, true);
    if (mole[0] && afiada[0] && mole[0].media !== afiada[0].media) {
      add("coracao", "o coração mole", "as notas mais generosas", mole);
      add("lupa", "a lupa", "o crítico mais exigente", afiada);
    }
  }
  return lista;
}
