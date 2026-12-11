"use client";

import { Lidos } from "@/components/clube/Estante";
import { LidosSemMim } from "@/components/clube/LidosSemMim";
import { OQueAmamos } from "@/components/clube/OQueAmamos";
import { ProximoLivro } from "@/components/clube/ProximoLivro";
import { useClube } from "@/components/clube/Contexto";

/** Aba Estante: o que o clube já leu, o ano em livros e os selos. */
export default function EstantePage() {
  const { lidos, organizo } = useClube();
  return (
    <div className="space-y-4 px-4 pt-4 lg:mx-auto lg:w-full lg:max-w-none lg:px-0">
      <ProximoLivro />
      <div className="empty:hidden"><OQueAmamos /></div>
      <LidosSemMim />
      {!lidos.length && !organizo ? <p className="mt-6 rounded-2xl bg-creme-quente px-5 py-6 text-center text-[14px] text-cinza">Quando o clube terminar a primeira leitura, ela aparece aqui.</p> : null}
      <Lidos />
    </div>
  );
}
