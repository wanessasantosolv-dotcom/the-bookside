"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import { useClube } from "@/components/clube/Contexto";
import { estiloDaIdentidade, guardarIdentidadeEmCache, lerIdentidade } from "@/lib/identidade";
import { useModoEscuro } from "@/lib/modo-escuro";

/**
 * A pele do clube: aplica a cor dele em todas as telas
 * dele, redefinindo os tokens do app só aqui dentro. Fora do clube nada muda.
 *
 * O menu de baixo fica fora disso: é o mesmo, com as cores do app, em toda tela.
 */
export function PeleDoClube({ children }: { children: ReactNode }) {
  const { clube } = useClube();
  const ident = useMemo(() => lerIdentidade(clube.identidade), [clube.identidade]);
  const escuro = useModoEscuro();
  const estilo = useMemo(() => estiloDaIdentidade(ident, escuro), [ident, escuro]);
  useEffect(() => guardarIdentidadeEmCache(clube.id, ident), [clube.id, ident]);
  return (
    <div style={estilo} className="clube-interface flex min-w-0 flex-1 flex-col bg-transparent text-ameixa">
      {children}
    </div>
  );
}
