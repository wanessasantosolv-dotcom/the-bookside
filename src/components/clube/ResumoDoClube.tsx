"use client";

import { useClube } from "@/components/clube/Contexto";
import { CartaoEncontro } from "@/components/clube/Fases";

/* O encontro da leitura, quando não está em destaque lá em cima (marcar, ou já na hora das notas). */

export function ResumoDoClube() {
  const { fase, encontro, organizo, modoEncontro } = useClube();
  const temEncontro = (fase === "lendo" || fase === "encontro" || (fase === "fechar" && !encontro)) && (!!encontro || (modoEncontro !== "nunca" && (organizo || modoEncontro === "sempre")));
  return temEncontro ? <CartaoEncontro /> : null;
}
