/** Quando a pessoa digita o título errado ("torto aradu"), descobre o que ela quis dizer. */

const limpar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(o|a|os|as) (?=.)/, "");

/** letras que precisam mudar para um texto virar o outro (letras trocadas de lugar contam 1) */
function distancia(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

/** de 0 (nada a ver) a 1 (igual), sem ligar para acento, maiúscula ou artigo do começo */
export function semelhanca(a: string, b: string) {
  const x = limpar(a);
  const y = limpar(b);
  return x && y ? 1 - distancia(x, y) / Math.max(x.length, y.length) : 0;
}

/** o título conhecido mais parecido com o que foi digitado, se for parecido o bastante */
export function maisParecido(termo: string, titulos: string[]) {
  let melhor = "";
  let nota = 0.74;
  for (const t of titulos) {
    const n = semelhanca(termo, t);
    if (n > nota && limpar(t) !== limpar(termo)) [melhor, nota] = [t, n];
  }
  return melhor;
}

/** o "você quis dizer" da Wikipédia em português (de graça e sem chave) */
export async function sugestaoDaWikipedia(termo: string, signal?: AbortSignal) {
  const url = `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(termo)}&srinfo=suggestion%7Crewrittenquery&srenablerewrites=1&srlimit=1&srprop=&format=json&origin=*`;
  const r = await fetch(url, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(4000)]) : AbortSignal.timeout(4000) });
  if (!r.ok) return "";
  const d = (await r.json()) as { query?: { searchinfo?: { suggestion?: string; rewrittenquery?: string } } };
  const s = d.query?.searchinfo?.rewrittenquery ?? d.query?.searchinfo?.suggestion ?? "";
  return s && semelhanca(termo, s) >= 0.65 ? s : "";
}
