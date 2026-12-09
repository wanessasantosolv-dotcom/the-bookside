"use client";

import { useState } from "react";
import { usePerfil } from "@/lib/perfil-store";

/** "seu @ é @wane": para mandar aos amigos (copia o link do perfil) */
export function ConvidarAmigos() {
  const usuario = usePerfil((s) => s.usuario);
  const [copiado, setCopiado] = useState(false);
  if (!usuario) return null;
  async function copiar() {
    const link = `${window.location.origin}/u/${usuario}`;
    try {
      if (navigator.share) await navigator.share({ title: "the bookside", url: link });
      else {
        await navigator.clipboard.writeText(link);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      }
    } catch {
      /* a pessoa cancelou */
    }
  }
  return (
    <button type="button" onClick={copiar} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-[#f1dfa0] px-4 py-3.5 text-left text-[#38252c]">
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="flex-none"><path d="M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c1-4 3.8-6 7-6s6 2 7 6M19 8v6M16 11h6" /></svg>
      <span className="min-w-0">
        <b className="block text-[14px] font-semibold">{copiado ? "link copiado ✓" : "convidar alguém"}</b>
        <span className="block truncate text-[12px]">mande o seu perfil, @{usuario}</span>
      </span>
    </button>
  );
}
