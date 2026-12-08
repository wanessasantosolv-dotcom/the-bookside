"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ABERTURAS } from "@/lib/livreiro";

/** O convite em Descobrir: a conversa já começa aqui; tocar numa resposta entra na biblioteca com ela dada. */
export function ConviteLivreiro() {
  const [i, setI] = useState<number | null>(null);
  useEffect(() => setI(Math.floor(Math.random() * ABERTURAS.length)), []);
  const p = ABERTURAS[i ?? 0];
  return (
    <section aria-label="Converse com o livreiro" className="relative mt-4 overflow-hidden rounded-xl border border-[#d9c4ae] bg-[#f7ead8] p-4 text-[#4d1526] sm:p-6 lg:min-h-[210px] lg:pr-[240px]">
      <div className="flex items-end gap-3 lg:block">
        <div className={`relative min-w-0 flex-1 rounded-[14px] bg-[#fffaf0] px-4 py-3 shadow-[0_3px_14px_#4d15261f] transition-opacity lg:w-fit lg:max-w-full lg:px-6 lg:py-4 ${i === null ? "opacity-0" : ""}`}>
          <p className="text-[12px] text-[#7a4a4e] lg:text-[13px]">Converse com o livreiro</p>
          <p className="mt-0.5 font-revista text-[19px] leading-[1.15] text-balance sm:text-[24px] lg:text-[28px]">{p.texto}</p>
          <span aria-hidden className="absolute top-1/2 -right-[5px] size-3 -translate-y-1/2 rotate-45 bg-[#fffaf0]" />
        </div>
        <Link href="/descobrir/biblioteca" aria-label="Entrar na biblioteca" className="w-[112px] flex-none sm:w-[150px] lg:absolute lg:right-6 lg:bottom-3 lg:w-[196px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/biblioteca/gato-poltrona.webp" alt="" width={760} height={713} className="h-auto w-full" />
        </Link>
      </div>
      <div className={`mt-3 grid grid-cols-2 gap-2 transition-opacity lg:mt-4 lg:flex lg:flex-wrap lg:gap-2.5 ${i === null ? "opacity-0" : ""}`}>
        {p.opcoes.map((o, n) => (
          <Link
            key={o.texto}
            href={`/descobrir/biblioteca?p=${p.id}&o=${n}`}
            className="flex min-h-11 items-center rounded-[10px] border border-[#cfb092] px-3 py-1.5 text-[13px] leading-tight font-medium text-balance transition-colors hover:border-[#75132c] hover:bg-[#75132c] hover:text-[#fff6e6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#752638] lg:px-4 lg:text-[14px]"
          >
            {o.texto}
          </Link>
        ))}
      </div>
    </section>
  );
}
