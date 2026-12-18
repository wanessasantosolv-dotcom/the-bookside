/** Identificadores explícitos, sem confundir títulos numéricos curtos com ISBN. */
export function identificadorDeBusca(entrada: string): { tipo: "isbn" | "asin"; valor: string } | undefined {
  const t = entrada.trim();
  const link = /^https?:\/\/(?:www\.)?(?:amazon\.(?:com(?:\.br|\.au|\.mx)?|co\.uk|de|fr|es|it|ca|jp)|amzn\.com)\/(?:[^?#]*\/)?(?:dp\/|gp\/product\/)?(B0[A-Z0-9]{8})(?:[/?#]|$)/i.exec(t);
  if (link) return { tipo: "asin", valor: link[1].toUpperCase() };
  const limpo = t.replace(/^(isbn(?:-1[03])?|asin)\s*:\s*/i, "").replace(/[\s-]/g, "").toUpperCase();
  if (/^(?:\d{13}|\d{9}[\dX])$/.test(limpo)) return { tipo: "isbn", valor: limpo };
  if (/^B0[A-Z0-9]{8}$/.test(limpo)) return { tipo: "asin", valor: limpo };
}

type Obra = { id: string; titulo: string; autor: string; isbn?: string; asin?: string; idioma?: string; capa?: string; paginas?: number; sinopse?: string; ano?: number; capaGrande?: string; editora?: string; genero?: string; categorias?: string[] };
const normal = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function isbnCanonico(isbn?: string) {
  const s = isbn?.replace(/[\s-]/g, "").toUpperCase();
  if (!s || !/^\d{9}[\dX]$|^\d{13}$/.test(s)) return undefined;
  if (s.length === 13) return s;
  const base = "978" + s.slice(0, 9);
  return base + ((10 - [...base].reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0) % 10) % 10);
}
function autorQuaseIgual(a: string, b: string) {
  const x = normal(a), y = normal(b);
  if (!x || !y || x === "autoria desconhecida" || y === "autoria desconhecida") return false;
  if (x === y) return true;
  const xs = x.split(" "), ys = y.split(" ");
  if (xs.length < 2 || xs.length !== ys.length || xs.slice(0, -1).join(" ") !== ys.slice(0, -1).join(" ")) return false;
  const u = xs.at(-1)!, v = ys.at(-1)!;
  if (Math.min(u.length,v.length) < 6) return false;
  return [...Array(Math.max(u.length,v.length)).keys()].some(i => u.length === v.length ? u.slice(0,i) + u.slice(i+1) === v.slice(0,i) + v.slice(i+1) : u.length > v.length ? u.slice(0,i) + u.slice(i+1) === v : v.slice(0,i) + v.slice(i+1) === u);
}
export function mesmaEdicao(a: Obra, b: Obra) {
  if (a.id === b.id) return true;
  const x = isbnCanonico(a.isbn), y = isbnCanonico(b.isbn);
  if (x && y && x !== y) return false;
  if (a.asin && b.asin && a.asin.toUpperCase() !== b.asin.toUpperCase()) return false;
  if (x && y) return true;
  if (a.asin && b.asin) return true;
  if (a.idioma && b.idioma && a.idioma !== b.idioma) return false;
  // Sem identificador comum, dados contraditórios podem representar edições diferentes.
  if (a.paginas && b.paginas && a.paginas !== b.paginas) return false;
  if (a.ano && b.ano && a.ano !== b.ano) return false;
  return normal(a.titulo.split(":")[0]) === normal(b.titulo.split(":")[0]) && autorQuaseIgual(a.autor, b.autor);
}
export function reunirEdicoes<T extends Obra>(livros: T[], qualidade: (l: T) => number): T[] {
  const unicos: T[] = [];
  for (const livro of livros) {
    const i = unicos.findIndex(l => mesmaEdicao(l, livro));
    if (i < 0) { unicos.push(livro); continue; }
    const outro = unicos[i];
    const [melhor, extra] = qualidade(livro) > qualidade(outro) + 0.5 ? [livro, outro] : [outro, livro];
    unicos[i] = { ...melhor, capa: melhor.capa || extra.capa, capaGrande: melhor.capaGrande || (melhor.capa ? undefined : extra.capaGrande), sinopse: melhor.sinopse || extra.sinopse, paginas: melhor.paginas || extra.paginas, isbn: melhor.isbn || extra.isbn, asin: melhor.asin || extra.asin, idioma: melhor.idioma || extra.idioma, ano: melhor.ano || extra.ano, editora: melhor.editora || extra.editora, genero: melhor.genero || extra.genero, categorias: melhor.categorias?.length ? melhor.categorias : extra.categorias };
  }
  return unicos;
}
