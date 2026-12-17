import { configuracaoSupabase } from "@/lib/homologacao";
import { clienteValido, eventoValido } from "@/lib/analytics-consent";

const resposta = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const measurementId = process.env.GA_MEASUREMENT_ID;
  const secret = process.env.GA_API_SECRET;
  if (process.env.NEXT_PUBLIC_ANALYTICS_ENABLED !== "true" ||
      process.env.VERCEL_ENV === "preview" || process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" ||
      !measurementId || !/^G-[A-Z0-9]+$/.test(measurementId) || !secret) return resposta(404);

  if (req.headers.get("origin") !== new URL(req.url).origin) return resposta(403);
  const auth = req.headers.get("authorization");
  const config = configuracaoSupabase();
  if (!auth?.startsWith("Bearer ")) return resposta(401);
  if (!config) return resposta(503);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return resposta(415);
  if (Number(req.headers.get("content-length")) > 512) return resposta(413);
  let dados: unknown;
  try {
    if (!req.body) return resposta(400);
    const reader = req.body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0, corpo = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 512) { await reader.cancel(); return resposta(413); }
      corpo += decoder.decode(value, { stream: true });
    }
    dados = JSON.parse(corpo + decoder.decode());
  } catch { return resposta(400); }
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return resposta(400);
  const { evento, cliente } = dados as Record<string, unknown>;
  if (Object.keys(dados).length !== 2 || !eventoValido(evento) || !clienteValido(cliente)) return resposta(400);

  try {
    const headers = { apikey: config.chave, Authorization: auth, "Content-Type": "application/json" };
    const usuario = await fetch(config.url + "/auth/v1/user", { headers, cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!usuario.ok) return resposta(usuario.status === 401 || usuario.status === 403 ? 401 : 503);
    const pessoa = await usuario.json();
    if (!pessoa?.id) return resposta(401);
    const cota = await fetch(config.url + "/rest/v1/rpc/consumir_limite_analytics", {
      method: "POST", headers, body: "{}", cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    if (!cota.ok) return resposta(503);
    if (await cota.json() !== true) return resposta(429);
    const destino = new URL("https://www.google-analytics.com/mp/collect");
    destino.searchParams.set("measurement_id", measurementId);
    destino.searchParams.set("api_secret", secret);
    const envio = await fetch(destino, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: cliente,
        consent: { ad_user_data: "DENIED", ad_personalization: "DENIED" },
        events: [{ name: evento }],
      }),
      cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    return resposta(envio.ok ? 204 : 503);
  } catch { return resposta(503); }
}
