"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Carimbo } from "@/components/clube/Carimbo";
import { anoDe } from "@/components/clube/Conquistas";
import { useClube } from "@/components/clube/Contexto";
import { MosaicoDoClube } from "@/components/clube/MosaicoDoClube";
import { PeriodoDoClube, useAnosDoClube } from "@/components/clube/Periodo";
import { QuemFazOClube } from "@/components/clube/QuemFazOClube";
import { RankingDoClube } from "@/components/clube/RankingDoClube";
import { emOrdemDeSelos } from "@/components/clube/selos";
import { useSelosDoClube } from "@/components/clube/useSelosDoClube";
import { lerIdentidade } from "@/lib/identidade";

/** "a gente": quem faz parte, a corrida, os selos e o ano do clube, cada um num bloco curto. */
export function JornadaDoClube() {
  const { clube, livros, encontros } = useClube();
  const { lista, lidos, notas, paises, conversa } = useSelosDoClube();
  const { ganhos, faltam } = emOrdemDeSelos(lista);
  // os dois mais novos e o que vem depois
  const mostra = [...ganhos.slice(0, faltam.length ? 2 : 3), ...faltam].slice(0, 3);
  const semRanking = lerIdentidade(clube.identidade)?.semRanking;

  const anos = useAnosDoClube(livros);
  const [ano, setAno] = useState<number | null>(() => new Date().getFullYear());
  const [aberto, setAberto] = useState(false);
  const doPeriodo = useMemo(() => lidos.filter((l) => ano === null || anoDe(l) === ano).sort((a, b) => (a.encerrado_em ?? a.criado_em).localeCompare(b.encerrado_em ?? b.criado_em)), [lidos, ano]);
  const nEncontros = encontros.filter((e) => Date.parse(e.quando) <= Date.now() && (ano === null || new Date(e.quando).getFullYear() === ano)).length;
  const paginas = doPeriodo.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pb-8 lg:px-0">
      <QuemFazOClube ano={ano} />

      {semRanking ? null : (
        <div className="mt-3">
          <RankingDoClube resumo />
        </div>
      )}

      {lista.length ? (
        <section aria-label="os selos" className="mt-1 rounded-[22px] bg-creme-quente px-4 py-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-revista text-[20px] text-ameixa">os selos</p>
            <Link href={`/clubes/${clube.id}/conquistas`} className="inline-flex min-h-9 items-center text-[13px] font-semibold text-bordo">ver os {lista.length} ›</Link>
          </div>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {mostra.map((s) => (
              <li key={s.id} title={s.como} className="flex flex-col items-center text-center">
                <Carimbo selo={s} clube={clube.nome} tamanho={76} />
                <span className={`mt-1 font-revista text-[14px] leading-tight ${s.ganhou ? "text-ameixa" : "text-cinza"}`}>{s.nome}</span>
                <span className="text-[11px] leading-snug text-cinza">{s.ganhou ? "conquistado" : s.meta > 1 ? `${Math.min(s.valor, s.meta)} de ${s.meta}` : "o próximo"}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="o ano do clube" className="mt-3 rounded-[22px] bg-creme-quente px-4 py-3.5">
        <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className="flex w-full items-center gap-3 text-left">
          <span className="min-w-0 flex-1">
            <span className="block font-revista text-[20px] text-ameixa">{ano === null ? "o clube até aqui" : `o ${ano} do clube`}</span>
            <span className="block text-[13px] text-cinza">{doPeriodo.length} {doPeriodo.length === 1 ? "livro" : "livros"} · {paginas.toLocaleString("pt-BR")} páginas</span>
          </span>
          <span className="inline-flex min-h-9 items-center text-[13px] font-semibold text-bordo">{aberto ? "fechar ⌃" : "ver ›"}</span>
        </button>
        {aberto ? (
          <div className="mt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <PeriodoDoClube anos={anos} ano={ano} onMudar={setAno} />
              {doPeriodo.length ? (
                <Link href={`/clubes/${clube.id}/ano${ano === null ? "" : `?ano=${ano}`}`} className="inline-flex min-h-9 items-center text-[13px] font-semibold text-bordo underline underline-offset-4">ver retrospectiva</Link>
              ) : null}
            </div>
            <MosaicoDoClube lidos={doPeriodo} notas={notas} paises={paises} conversa={conversa} ano={ano} encontros={nEncontros} />
          </div>
        ) : null}
      </section>
    </div>
  );
}
