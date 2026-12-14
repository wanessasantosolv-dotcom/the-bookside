// As duas pranchas aprovadas do Bookside. IDs estáveis, sem sorteio a cada render.
export const artesCelebracao = {
  inicio: [1, 2, 14, 18],
  progresso: [3, 4, 15],
  livro: [5, 6],
  desafio: [7, 8, 19],
  sequencia: [9, 10, 21, 22],
  meta: [11, 12, 23],
  conquista: [20],
  lote: [6, 18],
  coletivo: [24],
  focoInicio: [13],
  focoPausa: [16],
  focoFim: [17],
} as const;

export type MomentoMascote = keyof typeof artesCelebracao;

export function arteDaCelebracao(momento: MomentoMascote, variante = 0) {
  const artes = artesCelebracao[momento];
  const id = artes[Math.abs(Math.trunc(variante)) % artes.length];
  return `/celebracoes/granuladas/${String(id).padStart(2, "0")}.webp`;
}
