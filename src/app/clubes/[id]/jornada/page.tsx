"use client";

import { useClube } from "@/components/clube/Contexto";
import { CartaoEncontro } from "@/components/clube/Fases";
import { JornadaDoClube } from "@/components/clube/JornadaDoClube";

export default function JornadaPage() {
  const { fase, encontro } = useClube();
  return (
    <>
      <div className="mx-auto w-full max-w-[720px] space-y-3 px-4 pt-4 empty:hidden lg:max-w-none lg:px-0">
        {fase === "lendo" || fase === "encontro" || (fase === "fechar" && !encontro) ? <CartaoEncontro /> : null}
      </div>
      <JornadaDoClube />
    </>
  );
}
