"use client";

import Link from "next/link";
import { useClube } from "@/components/clube/Contexto";
import { FaseEscolher, OrdemDoRodizio } from "@/components/clube/Fases";
import { EstanteQueremos } from "@/components/clube/Escolhas";
import { SugerirLivro, SugestoesPorPessoa } from "@/components/clube/Sugestoes";

export default function EscolhasPage() {
  const { clube, fase, jeito, votacao, souMembro } = useClube();
  const votando = jeito === "votacao" && votacao.aberta;
  const metodo = { rodizio: "rodízio", votacao: "votação", sorteio: "sorteio", moderacao: "curadoria" }[jeito];
  return (
    <div className="mx-auto w-full min-w-0 max-w-[720px] space-y-4 px-4 pt-4 pb-6 lg:max-w-none lg:px-0">
      <header>
        <p className="text-[12px] font-semibold text-bordo">{metodo}</p>
        <h2 className="mt-1 text-[25px] font-medium tracking-tight text-ameixa">qual vai ser o próximo?</h2>
      </header>
      {fase === "escolher" ? (
        <div id={jeito !== "rodizio" ? "sugerir" : undefined} className="scroll-mt-24"><FaseEscolher /></div>
      ) : (
        <section className="space-y-3 rounded-[22px] border border-linha bg-creme-quente p-4">
          <p className="text-[14px] text-tinta">A leitura atual ainda está em andamento. Guardem ideias para a próxima.</p>
          {jeito === "rodizio" ? <OrdemDoRodizio titulo="a ordem do clube" /> : null}
          <Link href={`/clubes/${clube.id}`} className="inline-flex min-h-10 items-center text-[13px] font-semibold text-bordo">acompanhar leitura atual ›</Link>
          {souMembro && !votando && jeito !== "rodizio" ? <div id="sugerir" className="scroll-mt-24"><SugerirLivro cheio /></div> : null}
        </section>
      )}
      {jeito === "rodizio" ? (
        <section id="minhas-sugestoes" className="scroll-mt-24 space-y-3 rounded-[22px] border border-linha bg-creme-quente p-4">
          <h3 className="text-[18px] font-semibold text-ameixa">sugestões por pessoa</h3>
          <p className="text-[13px] text-cinza">A primeira sugestão de cada pessoa tem prioridade na sua vez. As outras continuam na estante.</p>
          <SugestoesPorPessoa />
          <div id="sugerir" className="scroll-mt-24"><SugerirLivro cheio /></div>
        </section>
      ) : null}
      {fase !== "escolher" ? <EstanteQueremos naAbaEscolhas /> : null}
      <Link href={`/clubes/${clube.id}/estante/queremos-ler`} className="flex min-h-11 items-center justify-center rounded-pill border border-bordo/40 text-[13px] font-semibold text-bordo">abrir estante queremos ler ›</Link>
    </div>
  );
}
