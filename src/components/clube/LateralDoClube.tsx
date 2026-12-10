"use client";

import Link from "next/link";
import { Carimbo } from "@/components/clube/Carimbo";
import { useClube } from "@/components/clube/Contexto";
import { ResumoDoClube } from "@/components/clube/ResumoDoClube";
import { emOrdemDeSelos } from "@/components/clube/selos";
import { useSelosDoClube } from "@/components/clube/useSelosDoClube";

/* Os cartões pequenos da lateral, junto do calendário: encontro, próximas leituras e selos. Cabem na tela, sem rolagem. */

// em tela baixa os selos saem, para nada precisar rolar
const cartao = "rounded-[18px] bg-creme-quente px-3.5 py-3 [@media(max-height:739px)]:hidden";
const titulo = "font-revista text-[16px] text-ameixa italic";

function Selos() {
  const { clube } = useClube();
  const { lista } = useSelosDoClube();
  if (!lista.length) return null;
  const { ganhos, faltam } = emOrdemDeSelos(lista);
  // os mais novos primeiro; o resto completa a fileira com o que está mais perto
  const mostra = [...ganhos, ...faltam].slice(0, 4);
  return (
    <section aria-label="selos do clube" className={`${cartao} flex flex-col`}>
      <div className="flex items-baseline justify-between gap-2">
        <p className={titulo}>selos do clube</p>
        <Link href={`/clubes/${clube.id}/conquistas`} className="text-[12px] font-semibold text-bordo">{ganhos.length} de {lista.length} ›</Link>
      </div>
      <ul className="mt-1.5 grid flex-1 grid-cols-4 content-center gap-1.5">
        {mostra.map((s) => (
          <li key={s.id} title={`${s.nome}${s.ganhou ? "" : ` · ${s.como}`}`} className="flex justify-center">
            <Carimbo selo={s} clube={clube.nome} tamanho={52} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LateralDoClube() {
  return (
    <>
      <ResumoDoClube lateral />
      <Selos />
    </>
  );
}
