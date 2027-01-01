"use client";

import { useEffect } from "react";
import { aquecerCapas } from "@/lib/capas-prontas";
import { usePerfil } from "@/lib/perfil-store";

const ORDEM: Record<string, number> = { lendo: 0, lido: 1, quero: 2 };

/** logo depois de o app abrir, deixa as capas da estante prontas: as da leitura atual primeiro */
export function AquecerCapas() {
  const livros = usePerfil((s) => s.livros);
  useEffect(() => {
    if (!livros.length) return;
    let parou = false;
    const espera = setTimeout(async () => {
      // na primeira visita, espera quem guarda as capas no aparelho começar a valer (no máximo 5 s)
      const sw = navigator.serviceWorker;
      if (process.env.NODE_ENV === "production" && sw && !sw.controller)
        await Promise.race([new Promise((ok) => sw.addEventListener("controllerchange", ok, { once: true })), new Promise((ok) => setTimeout(ok, 5000))]);
      if (!parou) aquecerCapas([...livros].sort((a, b) => (ORDEM[a.status ?? ""] ?? 3) - (ORDEM[b.status ?? ""] ?? 3)).map((l) => l.capa));
    }, 1200);
    return () => { parou = true; clearTimeout(espera); };
  }, [livros]);
  return null;
}
