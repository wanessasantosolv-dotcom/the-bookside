import { NextResponse, type NextRequest } from "next/server";
import { identificadorDeBusca } from "@/lib/catalogo-identificadores";

type Resultado = { id: string; titulo: string; autor: string; isbn?: string; asin?: string; ano?: number; paginas?: number; sinopse?: string; capa?: string; idioma?: string; editora?: string; categorias?: string[] };
const texto = (x: unknown): string | undefined => typeof x === "string" && x.trim() ? x.trim() : undefined;
const textos = (x: unknown): string[] => (Array.isArray(x) ? x : [x]).flatMap(v => texto(v) ?? []);
const numero = (x: unknown) => { const n = Number(x); return Number.isFinite(n) && n > 0 ? n : undefined; };
const sinopse = (x: unknown) => texto(x)?.replace(/<[^>]*>/g, "").slice(0, 4000);
const idioma = (x: unknown) => ({ por: "pt", eng: "en", spa: "es", fre: "fr", fra: "fr", ger: "de", deu: "de", ita: "it" } as Record<string,string>)[String(x)] ?? (/^[a-z]{2}$/.test(String(x)) ? String(x) : undefined);
const capaSegura = (x: unknown) => { const s = texto(x)?.replace(/^http:/, "https:"); return s?.startsWith("https://") ? s : undefined; };
const isbnValido = (s: string) => /^(\d{13}|\d{9}[\dX])$/.test(s);

async function buscaArchive(q: string): Promise<Resultado[]> {
  const ident = identificadorDeBusca(q);
  const termo = q.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().replace(/\s+/g, " ");
  if (!termo && !ident) return [];
  // Só metadados públicos de textos; não retornamos arquivos ou links de download.
  const busca = ident ? `${ident.tipo}:"${ident.valor}"` : `(title:("${termo}") OR creator:("${termo}"))`;
  const url = new URL("https://archive.org/advancedsearch.php");
  url.searchParams.set("q", `mediatype:texts AND ${busca}`);
  for (const campo of ["identifier","title","creator","isbn","asin","year","language","description","publisher","subject"]) url.searchParams.append("fl[]", campo);
  url.searchParams.set("rows", "20"); url.searchParams.set("output", "json");
  const r = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6500) });
  if (!r.ok) throw new Error(`archive ${r.status}`);
  const d = await r.json() as { response?: { docs?: Record<string, unknown>[] } };
  return (d.response?.docs ?? []).flatMap((x): Resultado[] => {
    const id = texto(x.identifier), titulo = texto(x.title), autor = textos(x.creator)[0];
    if (!id || !/^[\w.-]+$/.test(id) || !titulo || !autor) return [];
    const isbn = textos(x.isbn).map(s => s.replace(/-/g, "")).find(isbnValido);
    const asin = textos(x.asin).find(s => /^B0[A-Z0-9]{8}$/i.test(s));
    return [{ id: `ia-${id}`, titulo, autor, isbn, asin, ano: numero(x.year), idioma: idioma(textos(x.language)[0]), editora: textos(x.publisher)[0], sinopse: sinopse(textos(x.description)[0]), categorias: textos(x.subject).slice(0, 15), capa: `https://archive.org/services/img/${encodeURIComponent(id)}` }];
  });
}

async function buscaBrasil(isbn: string): Promise<Resultado[]> {
  const r = await fetch(`https://brasilapi.com.br/api/isbn/v1/${isbn}`, { next: { revalidate: 604800 }, signal: AbortSignal.timeout(6500) });
  if (r.status === 404 || r.status === 400) return [];
  if (!r.ok) throw new Error(`brasil ${r.status}`);
  const x = await r.json() as Record<string,unknown>;
  const titulo = texto(x.title), autor = textos(x.authors)[0];
  if (!titulo || !autor) return [];
  return [{ id: `br-${isbn}`, isbn, titulo, autor, paginas: numero(x.page_count), ano: numero(x.year), editora: texto(x.publisher), idioma: idioma(x.language), sinopse: sinopse(x.synopsis), capa: capaSegura(x.cover_url), categorias: textos(x.subjects) }];
}

async function buscaHardcover(q: string, token: string): Promise<Resultado[]> {
  const r = await fetch("https://api.hardcover.app/v1/graphql", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token.replace(/^Bearer\s+/i, "")}` }, body: JSON.stringify({ query: 'query Busca($q: String!) { search(query: $q, query_type: "books", per_page: 15, page: 1) { results } }', variables: { q } }), signal: AbortSignal.timeout(6500), next: { revalidate: 86400 } });
  if (!r.ok) throw new Error(`hardcover ${r.status}`);
  const d = await r.json() as { errors?: unknown[]; data?: { search?: { results?: { hits?: { document?: Record<string,unknown> }[] } | string } } };
  if (d.errors?.length) throw new Error("hardcover graphql");
  const raw = d.data?.search?.results;
  const result = typeof raw === "string" ? JSON.parse(raw) as { hits?: { document?: Record<string,unknown> }[] } : raw;
  return (result?.hits ?? []).flatMap(({document: x}): Resultado[] => {
    if (!x) return [];
    const id = numero(x.id), titulo = texto(x.title), autor = textos(x.author_names)[0];
    if (!id || !titulo || !autor) return [];
    const img = x.image as { url?: unknown } | undefined;
    const codigos = [...textos(x.isbns), ...textos(x.isbn), ...textos(x.asins), ...textos(x.asin)].map(s => s.replace(/-/g, "").toUpperCase());
    const ident = identificadorDeBusca(q);
    if (ident && !codigos.includes(ident.valor)) return [];
    return [{ id: `hc-${id}`, titulo, autor, isbn: codigos.find(isbnValido), asin: codigos.find(s => /^B0[A-Z0-9]{8}$/.test(s)), capa: capaSegura(img?.url ?? x.image_url), paginas: numero(x.pages), ano: numero(texto(x.release_date)?.slice(0,4) ?? x.release_year), sinopse: sinopse(x.description), categorias: textos(x.genres).slice(0,15) }];
  });
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0,250);
  if (!q || q.length < 2) return NextResponse.json({ livros: [] });
  const ident = identificadorDeBusca(q);
  const token = process.env.HARDCOVER_API_TOKEN?.trim();
  const fontes = [buscaArchive(q)];
  if (ident?.tipo === "isbn") fontes.push(buscaBrasil(ident.valor));
  if (token) fontes.push(buscaHardcover(ident?.valor ?? q, token));
  const respostas = await Promise.allSettled(fontes);
  const livros = respostas.flatMap(r => r.status === "fulfilled" ? r.value : []);
  const incompleta = respostas.some(r => r.status === "rejected");
  return NextResponse.json({ livros, incompleta }, { status: respostas.every(r => r.status === "rejected") ? 502 : 200, headers: { "Cache-Control": incompleta ? "no-store" : "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
