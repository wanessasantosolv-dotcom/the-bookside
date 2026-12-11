"use client";

import { createContext, useContext } from "react";
import { chaveTitulo } from "@/lib/catalogo";

/** dentro de uma lista: os títulos que a pessoa já leu. fora dela, nada é marcado. */
export const Lidos = createContext<Set<string> | null>(null);

/** o ✓ no canto da capa */
export function MarcaLido({ titulo }: { titulo: string }) {
  const lidos = useContext(Lidos);
  if (!lidos?.has(chaveTitulo(titulo))) return null;
  return <span role="img" aria-label="você já leu" className="pointer-events-none absolute -top-1.5 -right-1.5 z-10 grid size-5 place-items-center rounded-full border border-creme bg-bordo text-[11px] font-bold text-creme">✓</span>;
}
