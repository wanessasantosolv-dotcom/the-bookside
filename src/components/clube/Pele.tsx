"use client";

import { useEffect, type ReactNode } from "react";
import { useClube } from "@/components/clube/Contexto";
import { estiloDaIdentidade, guardarIdentidadeEmCache, lerIdentidade } from "@/lib/identidade";

/**
 * A pele do clube: aplica a identidade (cores, letra, banner) em todas as telas
 * dele, redefinindo os tokens do app só aqui dentro. Fora do clube nada muda.
 */
export function PeleDoClube({ children }: { children: ReactNode }) {
  const { clube } = useClube();
  const ident = lerIdentidade(clube.identidade);
  useEffect(() => guardarIdentidadeEmCache(clube.id, lerIdentidade(clube.identidade)), [clube.id, clube.identidade]);
  if (!ident) return <>{children}</>;
  return (
    <div style={estiloDaIdentidade(ident)} className="flex flex-1 flex-col bg-creme pb-6 text-ameixa lg:mt-4 lg:rounded-3xl lg:px-6">
      {children}
    </div>
  );
}
