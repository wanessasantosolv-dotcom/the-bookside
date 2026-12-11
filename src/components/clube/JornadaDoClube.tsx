"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Carimbo } from "@/components/clube/Carimbo";
import { anoDe } from "@/components/clube/Conquistas";
import { useClube } from "@/components/clube/Contexto";
import { MosaicoDoClube } from "@/components/clube/MosaicoDoClube";
import { PeriodoDoClube, useAnosDoClube } from "@/components/clube/Periodo";
import { emOrdemDeSelos, type Grupo, type SeloDoClube } from "@/components/clube/selos";
import { useSelosDoClube } from "@/components/clube/useSelosDoClube";
import { Titulo } from "@/components/ui/Titulo";

/** Conquistas do clube, enxutas: o mais novo e o próximo, os selos por tema e o ano recolhido. */

const GRUPOS: Grupo[] = ["leituras", "a gente", "volta ao mundo"];
const num = (n: number) => n.toLocaleString("pt-BR");
const mes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replaceAll(".", "").replace(" de ", " ");
const falta = (s: SeloDoClube) => (s.meta > 1 ? `${num(Math.min(s.valor, s.meta))} de ${num(s.meta)}` : s.como);

export function JornadaDoClube() {
  const { clube, livros, encontros } = useClube();
  const { lista, lidos, notas, paises, conversa } = useSelosDoClube();
  const { ganhos, faltam } = emOrdemDeSelos(lista);
  const novo = ganhos[0];
  const proximo = faltam[0];

  const [grupo, setGrupo] = useState<Grupo>("leituras");
  const [vendoAno, setVendoAno] = useState(false);

  const anos = useAnosDoClube(livros);
  const [ano, setAno] = useState<number | null>(() => new Date().getFullYear());
  const doPeriodo = useMemo(() => lidos.filter((l) => ano === null || anoDe(l) === ano).sort((a, b) => (a.encerrado_em ?? a.criado_em).localeCompare(b.encerrado_em ?? b.criado_em)), [lidos, ano]);
  const nEncontros = encontros.filter((e) => Date.parse(e.quando) <= Date.now() && (ano === null || new Date(e.quando).getFullYear() === ano)).length;
  const paginas = doPeriodo.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pt-4 pb-8 lg:px-0">
      <header className="flex items-baseline justify-between gap-3 px-1">
        <Titulo nivel="tela">conquistas do clube</Titulo>
        {lista.length ? <p className="flex-none text-[13px] text-cinza">{ganhos.length} de {lista.length}</p> : null}
      </header>

      {/* o mais novo e o próximo, lado a lado */}
      {novo || proximo ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {novo ? (
            <section aria-label="a conquista mais nova" className="flex min-w-0 items-center gap-2.5 rounded-[16px] bg-rosa-fundo p-2.5">
              <span className="flex-none"><Carimbo selo={novo} clube={clube.nome} tamanho={48} /></span>
              <div className="min-w-0">
                <p className="text-[11px] text-cinza">o mais novo</p>
                <p className="line-clamp-2 text-[13px] leading-tight font-semibold text-ameixa">{novo.nome}</p>
              </div>
            </section>
          ) : null}
          {proximo ? (
            <section aria-label="o próximo selo" className="flex min-w-0 items-center gap-2.5 rounded-[16px] bg-creme-quente p-2.5">
              <span className="flex-none"><Carimbo selo={proximo} clube={clube.nome} tamanho={48} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-cinza">o próximo</p>
                <p className="line-clamp-2 text-[13px] leading-tight font-semibold text-ameixa">{proximo.nome}</p>
                <p className="truncate text-[11px] text-bordo">{falta(proximo)}</p>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* os selos: um tema por vez */}
      {lista.length ? (
        <section aria-label="os selos do clube" className="mt-2 rounded-[18px] bg-creme-quente px-2.5 pt-2.5 pb-3">
          <div role="group" aria-label="Tema dos selos" className="flex gap-1.5">
            {GRUPOS.map((g) => (
              <button key={g} type="button" aria-pressed={grupo === g} onClick={() => setGrupo(g)} className={`min-h-9 min-w-0 flex-1 truncate rounded-pill px-2 text-[12px] ${grupo === g ? "bg-bordo font-semibold text-creme" : "text-cinza"}`}>
                {g}
              </button>
            ))}
          </div>
          <ul className="mt-3 grid grid-cols-4 gap-x-1.5 gap-y-3 sm:grid-cols-6">
            {lista.filter((s) => s.grupo === grupo).map((s) => (
              <li key={s.id} title={s.como} className="flex flex-col items-center text-center">
                <Carimbo selo={s} clube={clube.nome} tamanho={60} />
                <span className={`mt-1 line-clamp-2 text-[11px] leading-tight ${s.ganhou ? "font-semibold text-ameixa" : "text-cinza"}`}>{s.nome}</span>
                <span className={`text-[10px] leading-snug ${s.ganhou ? "text-bordo" : "text-cinza"}`}>{s.ganhou ? (s.quando ? mes(s.quando) : "conquistado") : falta(s)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : <p className="mt-6 text-center text-[13px] text-cinza">carregando os selos…</p>}

      {/* o resumo do ano fica recolhido */}
      <section aria-label="o resumo do ano" className="mt-2 rounded-[18px] bg-creme-quente px-3.5">
        <button type="button" aria-expanded={vendoAno} onClick={() => setVendoAno((v) => !v)} className="flex min-h-14 w-full items-center gap-3 text-left">
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold text-ameixa">{ano === null ? "o clube até aqui" : "o ano do clube"}</span>
            <span className="block text-[12px] text-cinza">{doPeriodo.length} {doPeriodo.length === 1 ? "livro" : "livros"} · {num(paginas)} páginas</span>
          </span>
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`flex-none text-bordo ${vendoAno ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
        </button>
        {vendoAno ? (
          <div className="border-t border-linha pt-3 pb-3.5">
            <div className="flex items-center justify-between gap-3">
              <PeriodoDoClube anos={anos} ano={ano} onMudar={setAno} />
              {doPeriodo.length ? (
                <Link href={`/clubes/${clube.id}/ano${ano === null ? "" : `?ano=${ano}`}`} className="text-[13px] font-semibold text-bordo underline underline-offset-4">ver retrospectiva</Link>
              ) : null}
            </div>
            <MosaicoDoClube lidos={doPeriodo} notas={notas} paises={paises} conversa={conversa} ano={ano} encontros={nEncontros} />
          </div>
        ) : null}
      </section>
    </div>
  );
}
