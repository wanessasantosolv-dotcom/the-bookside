"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import { useClube } from "@/components/clube/Contexto";
import { estiloDaIdentidade, guardarIdentidadeEmCache, lerIdentidade } from "@/lib/identidade";

/**
 * A pele do clube: aplica a identidade (cores, letra, banner) em todas as telas
 * dele, redefinindo os tokens do app só aqui dentro. Fora do clube nada muda.
 *
 * O menu de baixo fica fora disso: é o mesmo, com as cores do app, em toda tela.
 */
export function PeleDoClube({ children }: { children: ReactNode }) {
  const { clube } = useClube();
  const ident = useMemo(() => lerIdentidade(clube.identidade), [clube.identidade]);
  const estilo = useMemo(() => (ident ? estiloDaIdentidade(ident) : null), [ident]);
  useEffect(() => guardarIdentidadeEmCache(clube.id, ident), [clube.id, ident]);
  return (
    <div style={estilo ?? undefined} className="flex flex-1 flex-col bg-creme text-ameixa">
      {children}
    </div>
  );
}
