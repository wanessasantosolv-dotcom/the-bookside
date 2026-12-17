import { NextResponse, type NextRequest } from "next/server";

/**
 * Busca na Open Library pelo servidor: o resultado fica em cache na rede (1 dia), então
 * a mesma busca volta na hora para todo mundo, e o celular não espera a Open Library direto.
 */
const CAMPOS = "key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject,ratings_average,ratings_count";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 300);
  if (!q) return NextResponse.json({ docs: [] });
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=20&fields=${CAMPOS}`;
  const r = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.any([req.signal, AbortSignal.timeout(8000)]) }).catch(() => null);
  if (!r || !r.ok) return NextResponse.json({ erro: "open library indisponível" }, { status: 502 });
  const dados = await r.json().catch(() => null);
  if (!dados || typeof dados !== "object" || !Array.isArray(dados.docs)) return NextResponse.json({ erro: "resposta inválida do catálogo" }, { status: 502 });
  return NextResponse.json(dados, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
}
