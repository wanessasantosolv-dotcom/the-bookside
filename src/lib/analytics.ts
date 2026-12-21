"use client";

import { supabase } from "@/lib/supabase";
import { useNuvem } from "@/lib/nuvem";

export const TELAS = [
  "inicio", "estantes", "livro", "buscar", "descobrir", "comunidade", "atividade",
  "clubes", "juntos", "co-read", "foco", "perfil", "pessoas", "u", "autor", "avaliar",
  "caderno", "journal", "listas", "desafios", "conquistas", "nas-entrelinhas", "teste",
  "match", "numeros", "retrospectivas", "revista", "amigos-lendo", "configuracoes",
  "criar-perfil", "bem-vinda", "primeiros-passos", "novidades", "privacidade",
] as const;
type Tela = typeof TELAS[number];
type Evento = "session_start" | "page_view" | "active_time" | "onboarding_start" | "onboarding_complete" | "frontend_error";
export const PREFERENCIA_ANALYTICS = "bookside-analytics-preferencia";
export const MUDANCA_ANALYTICS = "bookside-analytics-mudanca";
export function telaAnalytics(caminho: string): Tela | null {
  const raiz = caminho.split("/")[1];
  return (TELAS as readonly string[]).includes(raiz) ? raiz as Tela : null;
}
export function plataformaAnalytics(ua: string, touch = 0) {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touch > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Mobile/i.test(ua)) return "outro";
  return "desktop";
}
export function analyticsPermitido(id: string) {
  try { return localStorage.getItem(PREFERENCIA_ANALYTICS + ":" + id) !== "off"; }
  catch { return false; }
}
export function mudarAnalytics(id: string, ativo: boolean) {
  try {
    localStorage.setItem(PREFERENCIA_ANALYTICS + ":" + id, ativo ? "on" : "off");
    window.dispatchEvent(new Event(MUDANCA_ANALYTICS));
    return true;
  } catch { return false; }
}
export function registrarAnalytics(id: string, sessao: string, evento: Evento, tela: Tela, segundos = 0) {
  if (!supabase || useNuvem.getState().usuario?.id !== id || !analyticsPermitido(id) || !navigator.onLine) return;
  // Somente categorias fixas: sem URL completa, query string, mensagem de erro, IP ou conteúdo do usuário.
  void supabase.from("analytics_eventos").insert({
    usuario_id: id, sessao_id: sessao, evento, tela,
    plataforma: plataformaAnalytics(navigator.userAgent, navigator.maxTouchPoints),
    segundos,
  }).then(() => {}, () => {});
}
