"use client";

import { useEffect } from "react";

/** liga o service worker, que deixa o app abrir sem internet (só no site publicado) */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js").catch(() => {});
    // ao abrir o app, some o número do ícone e as notificações já vistas
    const limpar = () => {
      if (document.visibilityState !== "visible") return;
      void (navigator as Navigator & { clearAppBadge?: () => Promise<void> }).clearAppBadge?.().catch(() => {});
      void navigator.serviceWorker.getRegistration().then((r) => {
        // no Android o app fica dias aberto em segundo plano: sem isto, os avisos seguem com o desenho antigo
        void r?.update().catch(() => {});
        return r?.getNotifications().then((l) => l.forEach((n) => n.close()));
      }).catch(() => {});
    };
    limpar();
    document.addEventListener("visibilitychange", limpar);
    return () => document.removeEventListener("visibilitychange", limpar);
  }, []);
  return null;
}
