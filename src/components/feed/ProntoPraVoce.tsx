"use client";

import Link from "next/link";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { anoDaRetrospectiva, mesDoReview } from "@/lib/numeros";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** Uma única chamada editorial, sem competir com a leitura em andamento. */
export function ProntoPraVoce() {
  const livros = usePerfil((s) => s.livros);
  const agora = new Date();
  const ano = anoDaRetrospectiva(agora) ?? (agora.getMonth() === 11 ? agora.getFullYear() : null);
  const review = mesDoReview(agora);

  // Na temporada do ano, prioriza a retrospectiva anual; as mensais
  // continuam disponíveis na Jornada e no Journal.
  const anual = ano !== null && concluidasNoAno(livros, ano).length > 0;
  if (!anual && !review) return null;
  const href = anual ? `/retrospectivas/${ano}` : `/retrospectivas/${review!.ano}-${String(review!.mes + 1).padStart(2, "0")}`;
  const titulo = anual ? `seu ${ano} em livros` : `seu ${MESES[review!.mes]} em livros`;

  return (
    <Link href={href} aria-label={`Ver retrospectiva: ${titulo}`}
      className="group flex min-h-11 w-full min-w-0 items-center gap-2.5 rounded-xl bg-[#f1dfa0] px-3.5 py-2 text-[#75132c] transition-colors hover:bg-[#ead58c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo">
      <Estrela className="size-[19px] shrink-0" />
      <span className="min-w-0 flex-1 truncate font-revista text-[17px] leading-tight italic">{titulo}</span>
      <span className="shrink-0 whitespace-nowrap text-[12px] font-semibold">retrospectiva</span>
      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>
    </Link>
  );
}
