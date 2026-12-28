import type { ReactNode } from "react";
import { MarcaEstado } from "@/components/ui/EstadoVisual";

export function TelaAviso({ titulo, texto, arte, children }: { titulo: ReactNode; texto: string; arte?: ReactNode; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-creme px-6 pt-[max(32px,env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))] text-ameixa">
      <section aria-labelledby="titulo-aviso" className="w-full max-w-[390px] text-center">
        {arte ?? <div className="mx-auto grid size-[84px] place-items-center rounded-[26px] bg-papel">
          <MarcaEstado className="!size-12" />
        </div>}
        <h1 id="titulo-aviso" className="mt-6 font-revista !text-[28px] !leading-[1.15] lg:!text-[32px]">{titulo}</h1>
        <p className="mx-auto mt-3 max-w-[34ch] text-[14px] leading-relaxed text-cinza">{texto}</p>
        <div className="mx-auto mt-6 flex max-w-[300px] flex-col gap-2.5">{children}</div>
      </section>
    </main>
  );
}
