import { NextResponse, type NextRequest } from "next/server";

/** Proxy de capas para compartilhamento. Só aceita imagens raster de origens aprovadas. */
const PERMITIDOS = [
  "books.google.com",
  "books.googleusercontent.com",
  "covers.openlibrary.org",
  "archive.org",
];
const TIPOS = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/bmp"]);
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_REDIRECIONAMENTOS = 4;

function doStorage(alvo: URL) {
  try {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return !!base && alvo.origin === new URL(base).origin && alvo.pathname.startsWith("/storage/v1/object/public/imagens/");
  } catch { return false; }
}

function permitido(alvo: URL) {
  return alvo.protocol === "https:" && !alvo.username && !alvo.password && !alvo.port
    && (doStorage(alvo) || PERMITIDOS.some(h => alvo.hostname === h || alvo.hostname.endsWith(`.${h}`)));
}

export const runtime = "edge";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url || url.length > 4096) return new NextResponse("endereço inválido", { status: 400 });
  let alvo: URL;
  try {
    alvo = new URL(url);
    if (alvo.protocol === "http:" && !alvo.port) alvo.protocol = "https:";
    if (!permitido(alvo)) return new NextResponse("site não permitido", { status: 400 });
  } catch { return new NextResponse("endereço inválido", { status: 400 }); }

  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(8000)]);
  try {
    // Nunca siga redirecionamentos automaticamente: valide também cada destino.
    let r: Response | undefined;
    for (let i = 0; i <= MAX_REDIRECIONAMENTOS; i++) {
      r = await fetch(alvo, { redirect: "manual", signal });
      if (![301, 302, 303, 307, 308].includes(r.status)) break;
      const destino = r.headers.get("location");
      await r.body?.cancel().catch(() => {});
      if (!destino || i === MAX_REDIRECIONAMENTOS) return new NextResponse("redirecionamento inválido", { status: 502 });
      alvo = new URL(destino, alvo);
      if (!permitido(alvo)) return new NextResponse("destino não permitido", { status: 400 });
    }
    const tipo = r?.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
    if (!r?.ok || !r.body || !TIPOS.has(tipo)) {
      await r?.body?.cancel().catch(() => {});
      return new NextResponse("sem imagem", { status: 404 });
    }
    if (Number(r.headers.get("content-length")) > MAX_BYTES) {
      await r.body.cancel().catch(() => {});
      return new NextResponse("imagem muito grande", { status: 413 });
    }
    const leitor = r.body.getReader();
    const partes: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await leitor.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BYTES) {
          await leitor.cancel().catch(() => {});
          return new NextResponse("imagem muito grande", { status: 413 });
        }
        partes.push(value);
      }
    } finally { leitor.releaseLock(); }
    const bytes = new Uint8Array(total);
    let pos = 0;
    for (const parte of partes) { bytes.set(parte, pos); pos += parte.byteLength; }
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": tipo,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": "public, max-age=2592000, s-maxage=2592000, stale-while-revalidate=604800, immutable",
      },
    });
  } catch { return new NextResponse("sem imagem", { status: 502 }); }
}
