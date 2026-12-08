"use client";

import { Lidos, SelosDaEstante } from "@/components/clube/Estante";
import { useClube } from "@/components/clube/Contexto";

/** Aba Estante: o que o clube já leu, o ano em livros e os selos. */
export default function EstantePage() {
  const { lidos, organizo } = useClube();
  return (
    <div className="px-6 pt-1 lg:px-0">
      {!lidos.length && !organizo ? <p className="mt-6 rounded-2xl bg-creme-quente px-5 py-6 text-center text-[14px] text-cinza">Quando o clube terminar a primeira leitura, ela aparece aqui.</p> : null}
      <Lidos />
      <SelosDaEstante />
    </div>
  );
}
