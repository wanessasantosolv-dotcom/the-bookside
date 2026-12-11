import { chaveTitulo } from "@/lib/catalogo";

/** aplica a ordem que a pessoa escolheu para a lista; o que entrou depois vai para o fim */
export function naOrdem<T extends { titulo: string }>(livros: T[], ordem?: string[]): T[] {
  if (!ordem?.length) return livros;
  const posicao = new Map(ordem.map((k, i) => [k, i]));
  return [...livros].sort((a, b) => (posicao.get(chaveTitulo(a.titulo)) ?? ordem.length) - (posicao.get(chaveTitulo(b.titulo)) ?? ordem.length));
}
