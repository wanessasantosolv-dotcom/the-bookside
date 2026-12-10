"use client";

import { useClube } from "@/components/clube/Contexto";
import { CartaoEncontro, ProximasDoRodizio } from "@/components/clube/Fases";

/* O próximo encontro e a fila das próximas leituras: no celular depois dos recados, no computador na lateral. */

const cartao = "flex min-w-0 flex-col gap-1 rounded-[20px] bg-creme-quente p-3.5";

export function ResumoDoClube({ lateral, semEncontro }: { lateral?: boolean; semEncontro?: boolean }) {
  const { fase, encontro, jeito, sugeridos, organizo, modoEncontro } = useClube();
  const rodizio_ = jeito === "rodizio";
  // o encontro é um cartão só, e mora aqui no início
  const temEncontro = !semEncontro && (fase === "lendo" || fase === "encontro" || (fase === "fechar" && !encontro)) && (!!encontro || (modoEncontro !== "nunca" && (organizo || modoEncontro === "sempre")));

  // no rodízio, a fila inteira aparece embaixo; nos outros jeitos, um cartão com as sugestões
  const proxima = !rodizio_ && sugeridos.length ? (
    <div className={cartao}>
      <p className={lateral ? "font-revista text-[18px] text-ameixa italic" : "text-[12px] text-cinza"}>próxima leitura</p>
      <p className="font-revista text-[18px] leading-tight text-ameixa">{sugeridos.length} {sugeridos.length === 1 ? "sugestão" : "sugestões"}</p>
      <p className="line-clamp-2 text-[12px] text-cinza">{sugeridos[0].livro.titulo}</p>
    </div>
  ) : null;

  if (!temEncontro && !proxima && !rodizio_) return null;
  return (
    <div className={`space-y-3 ${lateral ? "" : "mt-3"}`}>
      {temEncontro ? <CartaoEncontro lateral={lateral} /> : null}
      {proxima}
      <ProximasDoRodizio compacto={lateral} />
    </div>
  );
}
