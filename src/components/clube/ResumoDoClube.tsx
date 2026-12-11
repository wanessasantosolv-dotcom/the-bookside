"use client";

import Link from "next/link";
import { useClube } from "@/components/clube/Contexto";
import { CartaoEncontro, ProximasDoRodizio } from "@/components/clube/Fases";

/* O próximo encontro e o que o clube lê depois: no celular abaixo da conversa, no computador ao lado. */

export function ResumoDoClube({ semEncontro, semProxima }: { semEncontro?: boolean; semProxima?: boolean }) {
  const { clube, fase, encontro, jeito, sugeridos, organizo, modoEncontro, votacao } = useClube();
  const rodizio_ = jeito === "rodizio";
  // o encontro é um cartão só, e mora aqui no início
  const temEncontro = !semEncontro && (fase === "lendo" || fase === "encontro" || (fase === "fechar" && !encontro)) && (!!encontro || (modoEncontro !== "nunca" && (organizo || modoEncontro === "sempre")));

  // no rodízio, a fila inteira aparece embaixo; nos outros jeitos, um atalho para as sugestões da estante
  const proxima = !semProxima && !rodizio_ && fase !== "escolher" ? (
    <Link href={`/clubes/${clube.id}/estante#proximo`} className="flex min-h-14 items-center gap-3 rounded-[20px] bg-creme-quente px-3.5 py-3">
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold text-bordo">{jeito === "votacao" && votacao.aberta ? "votação do próximo livro" : "o próximo livro"}</span>
        <span className="block truncate text-[14px] text-tinta">{sugeridos.length ? `${sugeridos.length} ${sugeridos.length === 1 ? "sugestão" : "sugestões"}` : "nenhuma sugestão ainda"}</span>
      </span>
      <span aria-hidden className="text-[18px] text-bordo">›</span>
    </Link>
  ) : null;

  if (!temEncontro && !proxima && !rodizio_) return null;
  return (
    <div className="space-y-3">
      {temEncontro ? <CartaoEncontro /> : null}
      {proxima}
      <ProximasDoRodizio />
    </div>
  );
}
