import { RESERVA, type LivroDaReserva } from "./reserva";

/** Uma seleção estável por pessoa, com os gostos antes da variedade geral. */
export function selecionarSugestoes(gostos: string[], semente: string, excluidos: string[] = []): LivroDaReserva[] {
  const chave = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const gs = new Set(gostos.map(chave));
  const fora = new Set(excluidos.map(chave));
  const hash = (s: string) => {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  };
  const candidatos = RESERVA.filter((l) => !fora.has(chave(l.titulo)));
  const ordenar = (ls: LivroDaReserva[]) => ls.sort((a, b) => hash(semente + a.titulo) - hash(semente + b.titulo));
  const afins = ordenar(candidatos.filter((l) => l.generos.some((g) => gs.has(chave(g)))));
  const outros = ordenar(candidatos.filter((l) => !l.generos.some((g) => gs.has(chave(g)))));
  // Intercala gêneros escolhidos: não enche a primeira página com um gênero só.
  const lista: LivroDaReserva[] = [];
  while (afins.length) {
    for (const g of gs) {
      const i = afins.findIndex((l) => l.generos.some((x) => chave(x) === g));
      if (i >= 0) lista.push(...afins.splice(i, 1));
    }
  }
  return [...lista, ...outros];
}
