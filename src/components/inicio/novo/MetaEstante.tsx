"use client";

import Link from "next/link";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";


export function MetaEstante() {
  const livros = usePerfil(s => s.livros);
  const meta = usePerfil(s => s.meta);
  const ano = new Date().getFullYear();
  const n = concluidasNoAno(livros, ano).length;
  const alvo = meta && meta > 0 ? meta : null;
  const pct = alvo ? Math.round(n / alvo * 100) : 0;
  const pos = Math.min(100,pct);
  const faltam = alvo ? Math.max(0, alvo - n) : 0;
  const estrela = Array.from({length:14},(_,i)=>{const a=i*Math.PI/7-Math.PI/2,r=i%2===0?19:7;return `${20+Math.cos(a)*r},${20+Math.sin(a)*r}`}).join(" ");
  // em destaque nos dois modos: o fundo é um tom do acento do tema (bordô no claro, manteiga no escuro)
  return (
    <Link href="/numeros" aria-label={alvo ? `Meta de ${ano}: ${n} de ${alvo} livros. Ver jornada` : "Definir meta na jornada"}
      className="relative block min-w-0 overflow-hidden rounded-[22px] border border-[color-mix(in_srgb,var(--color-bordo)_22%,transparent)] bg-[color-mix(in_srgb,var(--color-bordo)_12%,var(--color-creme-quente))] p-4 text-bordo transition-opacity hover:opacity-90">
      <svg aria-hidden viewBox="0 0 40 40" className="absolute -top-5 -right-5 size-24 opacity-[.12]"><polygon fill="currentColor" points={estrela}/></svg>
      <div className="relative flex items-center justify-between gap-2 text-[12.5px]">
        <span className="font-semibold">meu ano em livros · {ano}</span>
        <span className="font-semibold">minha jornada ↗</span>
      </div>
      {alvo ? (
        <>
          <div className="relative mt-2 flex items-end justify-between gap-3">
            <p className="leading-none"><b className="text-[42px] font-semibold tracking-[-.04em] tabular-nums">{n}</b><span className="ml-1.5 text-[15px] font-medium">de {alvo} livros</span></p>
            <span className="mb-1 rounded-full bg-[var(--color-bordo)] px-2.5 py-1 text-[12px] font-bold tabular-nums [color:var(--color-creme-quente)]">{pct}%</span>
          </div>
          <div role="progressbar" aria-label="Meta anual" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pos} aria-valuetext={pct+"%"} className="relative mt-4 mr-3 h-2.5 rounded-full bg-[color-mix(in_srgb,var(--color-bordo)_16%,transparent)]">
            <div className="absolute inset-y-0 left-0 rounded-full bg-current transition-[width] duration-700" style={{width:pos+"%"}}/>
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-700" style={{left:pos+"%"}}><svg aria-hidden viewBox="0 0 40 40" className={`size-8 drop-shadow-[0_2px_3px_rgba(0,0,0,.25)] ${faltam ? "" : "motion-safe:animate-pulse"}`}><polygon fill="currentColor" stroke="var(--color-creme-quente)" strokeWidth="2" points={estrela}/></svg></span>
          </div>
          <p className="relative mt-3 text-[13px] font-medium">{faltam ? `${faltam} ${faltam === 1 ? "história pela frente" : "histórias pela frente"}.` : "meta alcançada! ✦ cada livro a mais agora é bônus."}</p>
        </>
      ) : (
        <div className="relative mt-2">
          <p className="leading-none"><b className="text-[42px] font-semibold tracking-[-.04em] tabular-nums">{n}</b><span className="ml-1.5 text-[15px] font-medium">{n === 1 ? "livro lido" : "livros lidos"} neste ano</span></p>
          <span className="mt-3 inline-flex rounded-full bg-[var(--color-bordo)] px-3 py-1.5 text-[12.5px] font-bold [color:var(--color-creme-quente)]">definir uma meta</span>
        </div>
      )}
    </Link>
  );
}
