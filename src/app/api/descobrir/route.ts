/** Descoberta literária no servidor (lógica em lib/descoberta-servidor.ts). */
import { createHash } from "node:crypto";
import { SEMANA, VERSAO_DESCOBERTA, contaDaDescoberta, executarDescoberta, type RespostaDescobrir } from "@/lib/descoberta-servidor";

import { configuracaoSupabase } from "@/lib/homologacao";

export const maxDuration = 60;

const memoria = new Map<string, { em: number; valor: RespostaDescobrir }>();
const MAX_BODY = 64 * 1024;

async function lerCorpo(req: Request): Promise<{ json: unknown; grande: boolean }> {
  if (Number(req.headers.get("content-length")) > MAX_BODY) return { json: null, grande: true };
  const leitor = req.body?.getReader();
  if (!leitor) return { json: null, grande: false };
  const decoder = new TextDecoder();
  let texto = "", bytes = 0;
  try {
    while (true) {
      const { done, value } = await leitor.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY) {
        await leitor.cancel().catch(() => {});
        return { json: null, grande: true };
      }
      texto += decoder.decode(value, { stream: true });
    }
    return { json: JSON.parse(texto + decoder.decode()), grande: false };
  } catch {
    return { json: null, grande: false };
  } finally {
    leitor.releaseLock();
  }
}

async function consumirLimite(token: string | undefined): Promise<boolean | null> {
  const s = configuracaoSupabase();
  if (!s || !token) return null;
  const r = await fetch(`${s.url}/rest/v1/rpc/consumir_limite_descoberta`, {
    method: "POST",
    headers: { apikey: s.chave, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: "{}", cache: "no-store", signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  if (!r?.ok) return null;
  const resultado: unknown = await r.json().catch(() => null);
  return typeof resultado === "boolean" ? resultado : null;
}

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  const quem = await contaDaDescoberta(token);
  if (!quem) return Response.json({ erro: "entre na sua conta" }, { status: 401 });

  const { json, grande } = await lerCorpo(req);
  if (grande) return Response.json({ erro: "pesquisa muito grande" }, { status: 413 });
  if (!json || typeof json !== "object" || Array.isArray(json))
    return Response.json({ erro: "pesquisa inválida" }, { status: 400 });
  const corpo = json as Record<string, unknown>;
  const agora = Date.now();
  const chave = createHash("sha256").update(JSON.stringify([VERSAO_DESCOBERTA, quem, corpo])).digest("hex");
  const pronto = memoria.get(chave);
  if (pronto && agora - pronto.em < SEMANA) return Response.json(pronto.valor);

  // As duas etapas (incluindo a rápida) consultam catálogos externos e usam a cota.
  const permitido = await consumirLimite(token);
  if (permitido === null) return Response.json({ erro: "pesquisa temporariamente indisponível" }, { status: 503 });
  if (!permitido) return Response.json({ erro: "limite" }, { status: 429 });

  const resposta = await executarDescoberta(corpo, req.signal);
  if (resposta.pesquisaExterna) {
    for (const [id, item] of memoria) if (agora - item.em >= SEMANA) memoria.delete(id);
    if (memoria.size >= 500) {
      const primeira = memoria.keys().next().value;
      if (primeira) memoria.delete(primeira);
    }
    memoria.set(chave, { em: agora, valor: resposta });
  }
  return Response.json(resposta);
}
