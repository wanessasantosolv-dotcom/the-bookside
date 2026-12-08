"use client";

import { useEffect, useMemo, type CSSProperties, type ReactNode } from "react";
import { useClube } from "@/components/clube/Contexto";
import { estiloDaIdentidade, guardarIdentidadeEmCache, lerIdentidade } from "@/lib/identidade";

/** Leva as cores do clube para o <main>: o menu, o degradê atrás dele e o fim da página acompanham. */
export function useVestirPagina(estilo: CSSProperties | null) {
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main || !estilo) return;
    const vars = Object.entries(estilo).filter(([k]) => k.startsWith("--"));
    vars.forEach(([k, v]) => main.style.setProperty(k, String(v)));
    main.style.color = String(estilo.color ?? "");
    return () => {
      vars.forEach(([k]) => main.style.removeProperty(k));
      main.style.color = "";
    };
  }, [estilo]);
}

/**
 * A pele do clube: aplica a identidade (cores, letra, banner) em todas as telas
 * dele, redefinindo os tokens do app só aqui dentro. Fora do clube nada muda.
 *
 * As cores também vão para o <main> enquanto o clube está aberto: assim o menu
 * de baixo, o degradê atrás dele e o fim da página usam a cor do clube, sem uma
 * faixa da cor do app aparecendo quando a tela rola.
 */
export function PeleDoClube({ children }: { children: ReactNode }) {
  const { clube } = useClube();
  const ident = useMemo(() => lerIdentidade(clube.identidade), [clube.identidade]);
  const estilo = useMemo(() => (ident ? estiloDaIdentidade(ident) : null), [ident]);
  useEffect(() => guardarIdentidadeEmCache(clube.id, ident), [clube.id, ident]);
  useVestirPagina(estilo);
  if (!estilo) return <>{children}</>;
  return (
    <div style={estilo} className="flex flex-1 flex-col bg-creme text-ameixa">
      {children}
    </div>
  );
}
