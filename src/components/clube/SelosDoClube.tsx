"use client";

import Link from "next/link";
import { Carimbo } from "@/components/clube/Carimbo";
import { useClube } from "@/components/clube/Contexto";
import { emOrdemDeSelos, type Grupo, type SeloDoClube } from "@/components/clube/selos";
import { useSelosDoClube } from "@/components/clube/useSelosDoClube";
import { Titulo } from "@/components/ui/Titulo";

/** Os selos do clube: o mais novo, o próximo e o passaporte, uma página por tema. */

const GRUPOS: Grupo[] = ["leituras", "a gente", "volta ao mundo"];
const GIRO = ["-rotate-6", "rotate-3", "-rotate-2", "rotate-6", "-rotate-3", "rotate-2"];
const num = (n: number) => n.toLocaleString("pt-BR");
const mes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replaceAll(".", "").replace(" de ", " ");
const falta = (s: SeloDoClube) => (s.meta > 1 ? `${num(Math.min(s.valor, s.meta))} de ${num(s.meta)}` : s.como);

export function SelosDoClube() {
  const { clube } = useClube();
  const { lista } = useSelosDoClube();
  const { ganhos, faltam } = emOrdemDeSelos(lista);
  const novo = ganhos[0];
  const proximo = faltam[0];
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pt-3 pb-8 lg:px-0">
      <header className="px-1">
        <Link href={`/clubes/${clube.id}/jornada`} className="inline-flex min-h-9 items-center text-[13px] font-semibold text-bordo">← a gente</Link>
        <div className="flex items-baseline justify-between gap-3">
          <Titulo nivel="tela">os selos do clube</Titulo>
          {lista.length ? <p className="flex-none text-[13px] text-cinza">{ganhos.length} de {lista.length}</p> : null}
        </div>
      </header>

      {novo ? (
        <section aria-label="a conquista mais nova" className="mt-3 flex items-center gap-4 rounded-[22px] bg-bordo p-4 text-creme">
          <Carimbo selo={novo} clube={clube.nome} tamanho={104} />
          <div className="min-w-0">
            <p className="text-[11px] tracking-[.14em] uppercase opacity-80">o mais novo</p>
            <p className="font-revista text-[24px] leading-tight">{novo.nome}</p>
            <p className="mt-0.5 text-[12.5px] opacity-85">{[novo.como, novo.quando ? mes(novo.quando) : null].filter(Boolean).join(" · ")}</p>
          </div>
        </section>
      ) : null}
      {proximo ? (
        <section aria-label="o próximo selo" className="mt-2.5 flex items-center gap-3.5 rounded-[18px] bg-creme-quente p-3.5">
          <Carimbo selo={proximo} clube={clube.nome} tamanho={60} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-cinza">o próximo</p>
            <p className="font-revista text-[19px] leading-tight text-ameixa">{proximo.nome}</p>
            {proximo.meta > 1 ? <span aria-hidden className="mt-1.5 block h-[7px] rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${Math.min(100, (proximo.valor / proximo.meta) * 100)}%` }} /></span> : null}
            <p className="mt-1 text-[12px] text-bordo">{falta(proximo)}</p>
          </div>
        </section>
      ) : null}

      {/* o passaporte: uma página por tema */}
      {lista.length
        ? GRUPOS.map((g) => {
            const dele = lista.filter((s) => s.grupo === g);
            return (
              <section key={g} aria-label={g} className="mt-2.5 rounded-l-md rounded-r-[22px] bg-creme-quente px-3 pt-3.5 pb-4 shadow-[inset_14px_0_18px_-16px_rgba(0,0,0,.35)]">
                <p className="flex justify-between gap-2 border-b border-dashed border-linha px-1 pb-2.5">
                  <span className="font-revista text-[19px] text-ameixa">{g}</span>
                  <span className="text-[12px] text-cinza">{dele.filter((s) => s.ganhou).length} de {dele.length}</span>
                </p>
                <ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4">
                  {dele.map((s, i) => (
                    <li key={s.id} title={s.como} className={`flex flex-col items-center text-center ${s.ganhou ? GIRO[i % GIRO.length] : ""}`}>
                      <Carimbo selo={s} clube={clube.nome} tamanho={88} />
                      <span className={`mt-1 font-revista text-[14px] leading-tight ${s.ganhou ? "text-ameixa" : "text-cinza"}`}>{s.nome}</span>
                      <span className={`text-[11px] leading-snug ${s.ganhou ? "font-semibold text-bordo" : "text-cinza"}`}>{s.ganhou ? (s.quando ? mes(s.quando) : "conquistado") : falta(s)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        : <p className="mt-6 text-center text-[13px] text-cinza">carregando os selos…</p>}
    </div>
  );
}
