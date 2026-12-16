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
  return (
    <Link href="/numeros" className="block min-w-0 border-t border-linha pt-3 pb-1" aria-label={alvo ? `Meta de ${ano}: ${n} de ${alvo} livros. Ver jornada` : "Definir meta na jornada"}>
      <div className="flex items-baseline justify-between gap-2 text-[13px]">
        <span className="font-semibold text-ameixa">meu ano em livros</span>
        <span className="font-semibold tabular-nums text-bordo">{alvo ? `${n} de ${alvo}` : "definir meta"}</span>
      </div>
      {alvo ? <div role="progressbar" aria-label="Meta anual" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pos} aria-valuetext={pct+"%"} className="relative mx-2 mt-3 h-[76px] text-bordo">
        <div className="absolute inset-x-0 top-9 h-[2px] bg-linha"/>
        <div className="absolute left-0 top-9 h-[2px] bg-current" style={{width:pos+"%"}}/>
        <span className="absolute left-0 top-9 size-2 -translate-x-1/2 -translate-y-[3px] rounded-full bg-current"/>
        <span className="absolute right-0 top-9 size-3 translate-x-1/2 -translate-y-[5px] rounded-full border border-current bg-creme"/>
        <span className="absolute top-9 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-500" style={{left:pos+"%"}}><svg aria-hidden viewBox="0 0 40 40" className="size-7"><polygon fill="currentColor" points={Array.from({length:14},(_,i)=>{const a=i*Math.PI/7-Math.PI/2,r=i%2===0?19:7;return `${20+Math.cos(a)*r},${20+Math.sin(a)*r}`}).join(" ")}/></svg></span>
        <span className="absolute top-0 -translate-x-1/2 text-sm font-semibold tabular-nums" style={{left:`clamp(16px, ${pos}%, calc(100% - 16px))`}}>{pct}%</span>
        <span className="absolute left-0 top-[54px] text-xs text-cinza">início</span><span className="absolute right-0 top-[54px] text-xs text-cinza">meta</span>
      </div> : null}
      <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
        <span className="text-cinza">{alvo ? faltam ? `${faltam} ${faltam === 1 ? "história pela frente" : "histórias pela frente"}.` : "meta alcançada!" : `${n} livros lidos neste ano`}</span>
        <span className="text-bordo">minha jornada ↗</span>
      </div>
    </Link>
  );
}
