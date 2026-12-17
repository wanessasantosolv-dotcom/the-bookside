import { NextResponse, type NextRequest } from "next/server";

/**
 * Busca no Google Books pelo servidor, com a chave do projeto.
 * A chave fica só na Vercel (GOOGLE_BOOKS_API_KEY, sem NEXT_PUBLIC) e nunca
 * vai para o navegador. Resultados ficam em cache por 1 dia na Vercel, então
 * a mesma busca volta na hora para todo mundo.
 * Sem chave, responde { semChave: true } e o app busca direto do navegador, como antes.
 */
const CAMPOS =
  "items(id,volumeInfo(title,subtitle,authors,publishedDate,pageCount,categories,description,imageLinks/thumbnail,language,industryIdentifiers,averageRating,ratingsCount))";

export async function GET(req: NextRequest) {
  const chave = process.env.GOOGLE_BOOKS_API_KEY;
  if (!chave) return NextResponse.json({ semChave: true });

  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 300);
  if (!q) return NextResponse.json({ items: [] });
  const max = Math.min(
    40,
    Math.max(1, Math.trunc(Number(req.nextUrl.searchParams.get("max"))) || 20),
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
  if (Number.isInteger(inicio) && inicio > 0 && inicio < 200)
    url.searchParams.set("startIndex", String(inicio));
  if (req.nextUrl.searchParams.get("ordem") === "novos")
    url.searchParams.set("orderBy", "newest");
  url.searchParams.set("key", chave);

  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(10000)]);
  const opts = { next: { revalidate: 86400 }, signal };
  let r = await fetch(url, opts).catch(() => null);
  // o Google às vezes recusa por excesso de pedidos: tenta mais uma vez
  if (r && (r.status === 429 || r.status >= 500) && !signal.aborted) {
    await new Promise((ok) => setTimeout(ok, 700));
    r = await fetch(url, opts).catch(() => null);
  }
  if (!r) return NextResponse.json({ erro: "catálogo indisponível" }, { status: 502 });
  if (!r.ok)
    return NextResponse.json(
      { erro: `google ${r.status}` },
      { status: r.status === 429 ? 429 : 502 },
    );
  const dados = await r.json().catch(() => null);
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return NextResponse.json({ erro: "resposta inválida do catálogo" }, { status: 502 });
  return NextResponse.json(dados, {
    headers: {
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
