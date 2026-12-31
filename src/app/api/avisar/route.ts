import { enviarParaAparelho, type Inscricao } from "@/lib/envio-de-avisos";
import { configuracaoSupabase } from "@/lib/homologacao";

/**
 * Envia as notificações. Quem chama é o próprio banco (gatilhos do Supabase),
 * com o segredo AVISOS_SEGREDO; o app e o público não conseguem usar.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  const segredo = process.env.AVISOS_SEGREDO;
  const privada = process.env.VAPID_PRIVADA;
  if (!segredo || !privada) return Response.json({ ok: false, motivo: "avisos não configurados" }, { status: 503 });
  if (req.headers.get("x-aviso-segredo") !== segredo) return Response.json({ ok: false }, { status: 401 });

  const corpo = (await req.json().catch(() => null)) as { inscricoes?: Inscricao[]; titulo?: string; corpo?: string; url?: string; tag?: string; tipo?: string } | null;
  if (!corpo?.inscricoes?.length) return Response.json({ ok: true, enviados: 0 });

  const mensagem = JSON.stringify({ titulo: corpo.titulo, corpo: corpo.corpo, url: corpo.url, tag: corpo.tag, tipo: corpo.tipo });
  const config = configuracaoSupabase();
  let enviados = 0;
  await Promise.all(
    corpo.inscricoes.slice(0, 200).map(async (i) => {
      const erro = await enviarParaAparelho(i, mensagem, privada);
      if (!erro) enviados++;
      // celular que desativou ou desinstalou: esquece a inscrição
      else if ((erro === 404 || erro === 410) && config)
        await fetch(`${config.url}/rest/v1/rpc/apagar_inscricao`, {
          method: "POST",
          headers: { apikey: config.chave, "Content-Type": "application/json" },
          body: JSON.stringify({ p_endpoint: i.endpoint }),
        }).catch(() => null);
    }),
  );
  return Response.json({ ok: true, enviados });
}
