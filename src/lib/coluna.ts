"use client";

import { useSyncExternalStore } from "react";

/** quantas colunas a tela do clube tem agora: nenhuma ao lado, uma (lg) ou duas (xl) */
export type Coluna = "estreito" | "medio" | "largo";

const medir = (): Coluna => (matchMedia("(min-width: 1280px)").matches ? "largo" : matchMedia("(min-width: 1024px)").matches ? "medio" : "estreito");

function ouvir(avisar: () => void) {
  const faixas = [matchMedia("(min-width: 1024px)"), matchMedia("(min-width: 1280px)")];
  faixas.forEach((f) => f.addEventListener("change", avisar));
  return () => faixas.forEach((f) => f.removeEventListener("change", avisar));
}

export function useColuna() {
  return useSyncExternalStore(ouvir, medir, (): Coluna => "estreito");
}
