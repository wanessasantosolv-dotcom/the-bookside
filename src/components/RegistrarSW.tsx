"use client";

import { useEffect } from "react";

/** liga o service worker, que deixa o app abrir sem internet (só no site publicado) */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
