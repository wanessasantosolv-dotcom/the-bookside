"use client";

import { useClube } from "@/components/clube/Contexto";
import { CartaoEncontro, FaseLendo, ProximasDoRodizio } from "@/components/clube/Fases";
import { JornadaDoClube } from "@/components/clube/JornadaDoClube";

export default function JornadaPage() {
  const { fase, encontro } = useClube();
  return (
    <>
      <div className="mx-auto w-full max-w-[720px] space-y-3 px-4 pt-4 empty:hidden lg:px-0">
        {fase === "lendo" || fase === "encontro" || (fase === "fechar" && !encontro) ? <CartaoEncontro /> : null}
        {fase !== "escolher" ? <ProximasDoRodizio /> : null}
        {fase === "lendo" ? <FaseLendo /> : null}
      </div>
      <JornadaDoClube />
    </>
  );
}
