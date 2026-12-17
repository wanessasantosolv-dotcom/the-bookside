"use client";

import Link from "next/link";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";


const LOMBADAS = ["#75132c", "#3f5179", "#5d6b3a", "#b0526b", "#c0952f", "#6a4c93", "#2f5d62", "#c0773a"];

export function MetaEstante() {
  const livros = usePerfil(s => s.livros);
  const meta = usePerfil(s => s.meta);
  const ano = new Date().getFullYear();
  const n = concluidasNoAno(livros, ano).length;
  const alvo = meta && meta > 0 ? meta : null;
  const pct = alvo ? Math.round(n / alvo * 100) : 0;
  const pos = Math.min(100,pct);
  const faltam = alvo ? Math.max(0, alvo - n) : 0;
  // uma lombada por livro da meta (até 60; acima disso cada lombada vale alguns livros)
  const vagas = alvo ? Math.min(alvo, 60) : 0;
  const cheias = alvo ? Math.min(vagas, Math.round((n / alvo) * vagas)) : 0;
  // em destaque nos dois modos: o fundo é um tom do acento do tema (bordô no claro, manteiga no escuro)
  return (
    <Link href="/numeros" aria-label={alvo ? `Meta de ${ano}: ${n} de ${alvo} livros. Ver jornada` : "Definir meta na jornada"}
      className="block min-w-0 rounded-[22px] border border-[color-mix(in_srgb,var(--color-bordo)_30%,transparent)] bg-[color-mix(in_srgb,var(--color-bordo)_10%,var(--color-creme-quente))] p-4 text-ameixa transition-opacity hover:opacity-90">
      <div className="flex items-center justify-between gap-2 text-[12.5px] font-bold text-bordo">
        <span>meu ano em livros</span>
        <span>minha jornada ↗</span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <b className="text-[40px] leading-none font-semibold tracking-[-.04em] tabular-nums">{n}</b>
        <span className="text-[14px]">{alvo ? `de ${alvo} livros` : n === 1 ? "livro lido neste ano" : "livros lidos neste ano"}</span>
        {alvo ? <span className="ml-auto text-[12px] text-cinza">{faltam ? `faltam ${faltam}` : "meta alcançada ✦"}</span> : null}
      </div>
      {alvo ? (
        <>
          <div role="progressbar" aria-label="Meta anual" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pos} aria-valuetext={pct + "%"}
            className="mt-3 flex h-[54px] items-end gap-[2px] border-b-[5px] border-[#8a6a2f] px-1">
            {Array.from({ length: vagas }, (_, i) => (
              <i key={i} className="min-w-0 flex-1 rounded-t-[2px]"
                style={{ height: `${[86, 96, 78, 100, 90, 82, 94][i % 7]}%`, ...(i < cheias ? { background: LOMBADAS[(i * 3) % LOMBADAS.length] } : { border: "1.5px dashed var(--color-linha)", borderBottom: 0 }) }} />
            ))}
          </div>
          <p className="mt-2.5 text-[12.5px] text-cinza">{faltam ? "cada livro lido entra na prateleira" : "prateleira cheia! cada livro a mais agora é bônus"} · <b className="text-bordo">{pct}%</b></p>
        </>
      ) : (
        <span className="mt-3 inline-flex rounded-full bg-bordo px-3 py-1.5 text-[12.5px] font-bold [color:var(--color-creme-quente)]">definir uma meta</span>
      )}
    </Link>
  );
}
