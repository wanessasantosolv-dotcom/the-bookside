"use client";

import { supabase } from "@/lib/supabase";

/** chave pública do envio (a privada fica só na Vercel, em VAPID_PRIVADA) */
export const CHAVE_PUBLICA = "BAXC4XJprdXSJuIamqMjaU0PJijyoquJizGK6Z-cbIPYWBud3pXtaeKG6jSlsXW378LEXhNdRnTHJWVGwzr9ZNw";

export type Preferencias = {
  comentario: boolean; resposta: boolean; curtida: boolean; seguidor: boolean; clube: boolean;
  convite: boolean; clube_entrou: boolean; clube_terminou: boolean;
  clube_vez: boolean; clube_prazo: boolean; clube_votacao: boolean; clube_ficha: boolean;
  conjunto: boolean; encontro: boolean; emprestimo: boolean;
  lembrete: boolean; hora_lembrete: number; resumo: boolean;
  silencio: boolean; silencio_ini: number; silencio_fim: number;
};
export const PREFERENCIAS_PADRAO: Preferencias = {
  comentario: true, resposta: true, curtida: true, seguidor: true, clube: true,
  convite: true, clube_entrou: true, clube_terminou: true,
  clube_vez: true, clube_prazo: true, clube_votacao: true, clube_ficha: true,
  conjunto: true, encontro: true, emprestimo: true,
  lembrete: false, hora_lembrete: 20, resumo: false,
  silencio: true, silencio_ini: 22, silencio_fim: 8,
};

export type Situacao = "ligado" | "desligado" | "bloqueado" | "instalar" | "sem-suporte";

const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const naTelaDeInicio = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

async function inscricaoAtual() {
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function situacaoDosAvisos(): Promise<{ situacao: Situacao; prefs: Preferencias }> {
  const prefs = PREFERENCIAS_PADRAO;
  if (ehIphone() && !naTelaDeInicio()) return { situacao: "instalar", prefs };
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return { situacao: "sem-suporte", prefs };
  if (Notification.permission === "denied") return { situacao: "bloqueado", prefs };
  const s = await inscricaoAtual();
  if (!s || !supabase) return { situacao: "desligado", prefs };
  const { data } = await supabase.from("avisos_inscricoes").select("*").eq("endpoint", s.endpoint).maybeSingle();
  // quem ainda não tem as colunas novas no banco continua com os padrões
  return data ? { situacao: "ligado", prefs: { ...PREFERENCIAS_PADRAO, ...(data as Partial<Preferencias>) } } : { situacao: "desligado", prefs };
}

function emBytes(base64: string) {
  const bruto = atob(base64.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0));
}

/** marca neste aparelho que a pessoa quer os avisos: é o que permite refazer a inscrição sozinho */
const LIGADOS = "bookside-avisos-ligados";
const lembrar = (sim: boolean) => { try { if (sim) localStorage.setItem(LIGADOS, "1"); else localStorage.removeItem(LIGADOS); } catch {} };
const queriaAvisos = () => { try { return localStorage.getItem(LIGADOS) === "1"; } catch { return false; } };

/**
 * O navegador troca ou perde a inscrição sem avisar, principalmente no Android, e os avisos param de chegar.
 * Ao abrir o app, confere e refaz sem perguntar nada, se a pessoa já tinha ligado.
 */
export async function manterAvisos() {
  if (!supabase || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window) || Notification.permission !== "granted") return;
  const s = await inscricaoAtual();
  if (s) {
    const { data, error } = await supabase.from("avisos_inscricoes").select("endpoint").eq("endpoint", s.endpoint).maybeSingle();
    if (error) return;
    if (data) return lembrar(true);
  } else if (!queriaAvisos()) return;
  await ligarAvisos(PREFERENCIAS_PADRAO);
}

export type ResultadoDoTeste = "enviado" | "refeito" | "falhou";
/** manda um aviso para este aparelho; se a inscrição estava vencida, refaz e tenta de novo */
export async function testarAvisos(prefs: Preferencias, deNovo = false): Promise<ResultadoDoTeste> {
  const s = await inscricaoAtual();
  const sessao = (await supabase?.auth.getSession())?.data.session?.access_token;
  if (!sessao) return "falhou";
  const r = s ? await fetch("/api/avisar/teste", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessao}` }, body: JSON.stringify({ endpoint: s.endpoint }) }).catch(() => null) : null;
  if (r?.ok) return deNovo ? "refeito" : "enviado";
  if (deNovo) return "falhou";
  const corpo = r ? ((await r.json().catch(() => null)) as { motivo?: string } | null) : null;
  if (s && corpo?.motivo !== "aparelho" && corpo?.motivo !== "servico") return "falhou";
  // inscrição velha: começa outra do zero
  await s?.unsubscribe().catch(() => false);
  await ligarAvisos(prefs);
  return testarAvisos(prefs, true);
}

/** precisa ser chamado a partir de um toque (exigência do iPhone) */
export async function ligarAvisos(prefs: Preferencias) {
  if (!supabase) throw new Error("sem conta");
  if ((await Notification.requestPermission()) !== "granted") throw new Error("bloqueado");
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const s = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: emBytes(CHAVE_PUBLICA) }));
  const j = s.toJSON();
  const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Fortaleza";
  const { error } = await supabase.rpc("guardar_inscricao_v2", { p_endpoint: s.endpoint, p_p256dh: j.keys?.p256dh, p_auth: j.keys?.auth, p_prefs: { ...prefs, fuso } });
  if (!error) return lembrar(true);
  // banco ainda sem a atualização das notificações: usa o jeito antigo
  const { error: antigo } = await supabase.rpc("guardar_inscricao", {
    p_endpoint: s.endpoint,
    p_p256dh: j.keys?.p256dh,
    p_auth: j.keys?.auth,
    p_comentario: prefs.comentario,
    p_seguidor: prefs.seguidor,
    p_clube: prefs.clube,
  });
  if (antigo) throw antigo;
  lembrar(true);
}

export async function desligarAvisos() {
  lembrar(false);
  const s = await inscricaoAtual();
  if (!s) return;
  await supabase?.rpc("apagar_inscricao", { p_endpoint: s.endpoint });
  await s.unsubscribe();
}
