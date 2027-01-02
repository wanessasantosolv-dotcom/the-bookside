import { NextResponse, type NextRequest } from "next/server";
import { chavesDoGoogle, fetchGoogleBooks } from "@/lib/chaves-google";

/**
 * Busca no Google Books pelo servidor, com a chave do projeto.
 * A chave fica só na Vercel (GOOGLE_BOOKS_API_KEY, sem NEXT_PUBLIC) e nunca
 * vai para o navegador. Resultados ficam em cache por 1 dia na Vercel, então
 * a mesma busca volta na hora para todo mundo.
 * Sem chave, responde { semChave: true } e o app busca direto do navegador, como antes.
 */
const CAMPOS =
  "items(id,volumeInfo(title,subtitle,publisher,authors,publishedDate,pageCount,categories,description,imageLinks/thumbnail,language,industryIdentifiers,averageRating,ratingsCount))";

export async function GET(req: NextRequest) {
  if (!chavesDoGoogle().length) return NextResponse.json({ semChave: true });

  // um livro só, pelo código: a página aberta por um link compartilhado
  const id = req.nextUrl.searchParams.get("id");
  if (id) {
    if (!/^[\w-]{6,20}$/.test(id)) return NextResponse.json({ items: [] });
    const r = await fetchGoogleBooks(new URL(`https://www.googleapis.com/books/v1/volumes/${id}`), { next: { revalidate: 86400 } });
    if (!r?.ok) return NextResponse.json({ items: [] }, { status: r?.status === 404 ? 200 : 502 });
    return NextResponse.json({ items: [await r.json()] }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  }

  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 300);
  if (!q) return NextResponse.json({ items: [] });
  const max = Math.min(
    40,
    Math.max(1, Number(req.nextUrl.searchParams.get("max")) || 20),
  );

  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", q);
  url.searchParams.set("maxResults", String(max));
  url.searchParams.set("printType", "books");
  url.searchParams.set("fields", CAMPOS);
  const lang = req.nextUrl.searchParams.get("lang");
  if (lang && /^[a-z]{2}$/.test(lang))
    url.searchParams.set("langRestrict", lang);
  const inicio = Number(req.nextUrl.searchParams.get("inicio"));
  if (inicio > 0 && inicio < 200)
    url.searchParams.set("startIndex", String(inicio));
  if (req.nextUrl.searchParams.get("ordem") === "novos")
    url.searchParams.set("orderBy", "newest");

  // passa pelas chaves configuradas: quando uma chega ao limite do dia, a próxima responde
  const r = await fetchGoogleBooks(url, { next: { revalidate: 86400 } });
  if (!r?.ok)
    return NextResponse.json(
      { erro: `google ${r?.status ?? 0}` },
      { status: r?.status === 429 ? 429 : 502 },
    );
  const dados = await r.json();
  return NextResponse.json(dados, {
    headers: {
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
