import { NextResponse, type NextRequest } from "next/server";

/**
 * Capas de livro pelo próprio app: para montar a imagem do story, o navegador
 * só consegue "fotografar" imagens do mesmo endereço do app.
 * Só aceita os sites de capas que o app usa e as imagens públicas do próprio
 * Storage (as capas que a pessoa enviou).
 */
const PERMITIDOS = [
  "books.google.com",
  "books.googleusercontent.com",
  "covers.openlibrary.org",
  "archive.org",
  "googleusercontent.com",
  "m.media-amazon.com",
  "images-na.ssl-images-amazon.com",
  "gr-assets.com",
  "skoob.com.br",
  "s3.amazonaws.com",
];
/* o Google também serve capas por domínios de país (books.google.com.br etc.) */
const GOOGLE_PAIS = /(^|\.)books\.google\.[a-z]{2,3}(\.[a-z]{2})?$/;

function doStorage(alvo: URL) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return !!base && alvo.origin === new URL(base).origin && alvo.pathname.startsWith("/storage/v1/object/public/imagens/");
}

/* na borda: sem a partida lenta de uma função comum, e a capa fica no cache da rede */
export const runtime = "edge";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  let alvo: URL;
  try {
    alvo = new URL(url ?? "");
  } catch {
    return new NextResponse("endereço inválido", { status: 400 });
  }
  if (
    (alvo.protocol !== "https:" && alvo.protocol !== "http:") ||
    (!doStorage(alvo) &&
      !GOOGLE_PAIS.test(alvo.hostname) &&
      !PERMITIDOS.some(
        (h) => alvo.hostname === h || alvo.hostname.endsWith(`.${h}`),
      ))
  )
    return new NextResponse("site não permitido", { status: 400 });
  alvo.protocol = "https:";
  try {
    const r = await fetch(alvo);
    const tipo = r.headers.get("content-type") ?? "";
    if (!r.ok || !tipo.startsWith("image/"))
      return new NextResponse("sem imagem", { status: 404 });
    return new NextResponse(await r.arrayBuffer(), {
      headers: {
        "Content-Type": tipo,
        "Cache-Control": "public, max-age=2592000, s-maxage=2592000, stale-while-revalidate=604800, immutable",
        // a capa de um endereço não muda: a rede da Vercel pode ficar com ela por um ano
        "Vercel-CDN-Cache-Control": "public, max-age=31536000, stale-while-revalidate=31536000",
      },
    });
  } catch {
    return new NextResponse("sem imagem", { status: 502 });
  }
}
