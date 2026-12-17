"use client";

import { supabase } from "@/lib/supabase";
import { analyticsConfigurado, identificadorAnalytics, lerConsentimento, type EventoAnalytics } from "@/lib/analytics-consent";

export async function registrarEventoAnalytics(evento: EventoAnalytics) {
  if (!analyticsConfigurado || !supabase || lerConsentimento() !== "aceito") return;
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session || lerConsentimento() !== "aceito") return;
    const cliente = identificadorAnalytics();
    if (!cliente) return;
    await fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + data.session.access_token },
      body: JSON.stringify({ evento, cliente }),
      keepalive: true,
    });
  } catch { /* Medição opcional nunca impede o uso do aplicativo. */ }
}
