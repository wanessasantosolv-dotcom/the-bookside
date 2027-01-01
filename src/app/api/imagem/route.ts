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
  "mzstatic.com",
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

/** a Open Library e o Internet Archive não aceitam pedidos da borda: vão pela função comum */
const ACERVO = /(^|\.)(openlibrary|archive)\.org$/;
async function origem(alvo: URL, req: NextRequest) {
  const pedir = () => ACERVO.test(alvo.hostname)
    ? fetch(new URL(`/api/acervo?url=${encodeURIComponent(alvo.href)}`, req.url), { signal: AbortSignal.timeout(24000) })
    : fetch(alvo, { signal: AbortSignal.timeout(12000) });
  const r = await pedir();
  return r.status >= 500 || r.status === 429 ? pedir() : r;
}
function tipoPeloConteudo(corpo: ArrayBuffer) {
  const b = new Uint8Array(corpo.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50) return "image/png";
  if (b[0] === 0x47 && b[1] === 0x49) return "image/gif";
  if (b[0] === 0x52 && b[8] === 0x57) return "image/webp";
  return "";
}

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
    const r = await origem(alvo, req);
    const corpo = r.ok ? await r.arrayBuffer() : new ArrayBuffer(0);
    // alguns acervos mandam a imagem sem dizer que é imagem: vale o começo do arquivo
    const declarado = r.headers.get("content-type") ?? "";
    const tipo = declarado.startsWith("image/") ? declarado : tipoPeloConteudo(corpo);
    if (!r.ok || !tipo)
      return new NextResponse("sem imagem", { status: 404, headers: { "x-origem": r.headers.get("x-origem") ?? `${r.status} ${declarado.slice(0, 40)}` } });
    return new NextResponse(corpo, {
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
