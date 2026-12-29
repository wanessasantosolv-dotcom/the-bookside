"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ListaDeDesafios } from "@/components/desafios/Lista";
import { ComConta } from "@/components/social/Estados";
import { Topo } from "@/components/ui/Topo";

/* A página dos desafios: para onde levam o card do início, a jornada e os convites (?codigo=). */
export default function DesafiosPage() {
  const [convite, setConvite] = useState(false);
  return (
    <AppShell aba="inicio" faixaDoRelogio>
      <div data-topo-proprio className="largura-app flex flex-1 flex-col px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-10 lg:mx-auto lg:w-full lg:max-w-[1040px] lg:px-8 lg:pt-8">
        <Topo padrao="/inicio" className="mb-3" direita={<button type="button" aria-expanded={convite} onClick={() => setConvite((v) => !v)} className="min-h-11 flex-none text-[13px] font-semibold text-bordo">tenho convite</button>}>desafios</Topo>
        <ComConta>
          <ListaDeDesafios abrirCodigo={convite} setAbrirCodigo={setConvite} />
        </ComConta>
        <Link href="/desafios/ajuda" className="mt-6 flex min-h-11 items-center self-center text-[13px] font-semibold text-cinza">como funcionam os desafios?</Link>
      </div>
    </AppShell>
  );
}
