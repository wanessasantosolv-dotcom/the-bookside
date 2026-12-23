/**
 * O livro que o ISBN trouxe é mesmo o da linha do arquivo? Planilhas às vezes
 * vêm com o ISBN de outro livro: sem esta conferência, entra o livro errado.
 */
const limpo = (t: string) =>
  t
    .replace(/\([^)]*\)/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(o|a|os|as|um|uma|the) /, "");

const palavras = (t: string) => t.split(" ").filter((p) => p.length > 2);

export function isbnConfere(pedido: { titulo: string; autor?: string }, achado: { titulo: string; autor: string }): boolean {
  const a = limpo(pedido.titulo);
  const b = limpo(achado.titulo);
  if (!a || !b) return false;
  if (a === b) return true;
  // título parecido (subtítulo, nome da série) só vale com a autoria batendo
  const autoria = palavras(limpo(achado.autor));
  if (pedido.autor && !palavras(limpo(pedido.autor)).some((p) => autoria.includes(p))) return false;
  if (` ${a} `.includes(` ${b} `) || ` ${b} `.includes(` ${a} `)) return true;
  const x = new Set(palavras(a));
  const y = new Set(palavras(b));
  const iguais = [...x].filter((p) => y.has(p)).length;
  return iguais >= 2 && iguais / Math.max(x.size, y.size) >= 0.6;
}
