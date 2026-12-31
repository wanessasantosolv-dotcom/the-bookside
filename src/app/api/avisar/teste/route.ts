import { configuracaoSupabase } from "@/lib/homologacao";
import { enviarParaAparelho, type Inscricao } from "@/lib/envio-de-avisos";

/** Aviso de teste: a pessoa só consegue mandar para um aparelho que é dela (o banco confere pela sessão). */
export const runtime = "nodejs";

export async function POST(req: Request) {
  const privada = process.env.VAPID_PRIVADA;
  const config = configuracaoSupabase();
  const sessao = req.headers.get("authorization");
  if (!privada || !config) return Response.json({ ok: false, motivo: "desligado" }, { status: 503 });
  if (!sessao?.startsWith("Bearer ")) return Response.json({ ok: false, motivo: "conta" }, { status: 401 });
  const { endpoint } = ((await req.json().catch(() => null)) ?? {}) as { endpoint?: unknown };
  if (typeof endpoint !== "string" || !endpoint) return Response.json({ ok: false, motivo: "aparelho" }, { status: 400 });
  const r = await fetch(`${config.url}/rest/v1/avisos_inscricoes?select=endpoint,p256dh,auth&endpoint=eq.${encodeURIComponent(endpoint)}&limit=1`, {
    headers: { apikey: config.chave, Authorization: sessao },
    cache: "no-store",
  }).catch(() => null);
  const [inscricao] = r?.ok ? ((await r.json()) as Inscricao[]) : [];
  if (!inscricao) return Response.json({ ok: false, motivo: "aparelho" }, { status: 404 });
  const erro = await enviarParaAparelho(inscricao, JSON.stringify({ titulo: "deu certo", corpo: "os avisos do bookside chegam neste celular", url: "/configuracoes", tag: "teste", tipo: "teste" }), privada);
  return Response.json({ ok: !erro, motivo: erro ? "servico" : undefined, codigo: erro || undefined }, { status: erro ? 502 : 200 });
}
