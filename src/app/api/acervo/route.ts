import { get } from "node:https";
import { NextResponse, type NextRequest } from "next/server";

/**
 * As capas da Open Library e do Internet Archive. Esses dois recusam (erro 400) os pedidos
 * que saem da borda da Vercel, então o /api/imagem passa por aqui, numa função comum.
 * Cada capa vem uma vez só: depois fica no cache da rede.
 */
export const runtime = "nodejs";
export const maxDuration = 30;

const DO_ACERVO = /(^|\.)(openlibrary|archive)\.org$/;
const LIMITE = 8 * 1024 * 1024;

type Resposta = { status: number; tipo: string; corpo: Buffer };
/** segue os redirecionamentos (a Open Library manda para um servidor do Internet Archive), sem sair do acervo */
function baixar(alvo: URL, saltos = 5): Promise<Resposta> {
  return new Promise((ok, falha) => {
    const pedido = get(alvo, { headers: { "User-Agent": "TheBookside/1.0 (+https://the-bookside.vercel.app)", Accept: "image/*,*/*;q=0.8" }, timeout: 10000 }, (r) => {
      const status = r.statusCode ?? 0, para = r.headers.location;
      if (status >= 300 && status < 400 && para) {
        r.resume();
        const proximo = new URL(para, alvo);
        proximo.protocol = "https:";
        if (!saltos || !DO_ACERVO.test(proximo.hostname)) return falha(new Error(`desvio para ${proximo.hostname}`));
        return baixar(proximo, saltos - 1).then(ok, falha);
      }
      const partes: Buffer[] = [];
      let total = 0;
      r.on("data", (p: Buffer) => { total += p.length; if (total > LIMITE) r.destroy(new Error("grande demais")); else partes.push(p); });
      r.on("end", () => ok({ status, tipo: r.headers["content-type"] ?? "", corpo: Buffer.concat(partes) }));
      r.on("error", falha);
    });
    pedido.on("timeout", () => pedido.destroy(new Error("demorou")));
    pedido.on("error", falha);
  });
}

export async function GET(req: NextRequest) {
  let alvo: URL;
  try { alvo = new URL(req.nextUrl.searchParams.get("url") ?? ""); } catch { return new NextResponse("endereço inválido", { status: 400 }); }
  alvo.protocol = "https:";
  if (!DO_ACERVO.test(alvo.hostname)) return new NextResponse("site não permitido", { status: 400 });
  try {
    const r = await baixar(alvo);
    return new NextResponse(new Uint8Array(r.corpo), { status: r.status === 200 ? 200 : 404, headers: { "Content-Type": r.tipo || "application/octet-stream", "x-origem": `${r.status} ${r.tipo.slice(0, 40)}` } });
  } catch (e) {
    return new NextResponse("sem imagem", { status: 502, headers: { "x-origem": encodeURIComponent(e instanceof Error ? e.message : "falhou").slice(0, 120) } });
  }
}
