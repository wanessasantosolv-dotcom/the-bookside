"use client";

import Link from "next/link";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";

const CORES = ["#FBDB91", "#F5A5C6", "#96BFE4", "#DFDC51", "#C17F41", "#C77D7C"];

export function MetaEstante() {
  const livros = usePerfil(s => s.livros);
  const meta = usePerfil(s => s.meta);
  const ano = new Date().getFullYear();
  const n = concluidasNoAno(livros, ano).length;
  const alvo = meta && meta > 0 ? meta : null;
  const vagas = Math.min(36, alvo ?? 12);
  const cheias = alvo ? Math.min(vagas, Math.floor(n / alvo * vagas)) : Math.min(n, vagas);
  const faltam = alvo ? Math.max(0, alvo - n) : 0;
  return (
    <Link href="/numeros" className="block min-w-0 border-t border-linha pt-3 pb-1" aria-label={alvo ? `Meta de ${ano}: ${n} de ${alvo} livros. Ver jornada` : "Definir meta na jornada"}>
      <div className="flex items-baseline justify-between gap-2 text-[13px]">
        <span className="font-semibold text-ameixa">minha meta de {ano}</span>
        <span className="font-semibold tabular-nums text-bordo">{alvo ? `${n}/${alvo} livros` : "definir meta"}</span>
      </div>
      <div aria-hidden className="mt-2 flex h-[52px] items-end gap-[3px] border-b border-bege pb-[2px]">
        {Array.from({length:vagas}, (_,i) => (
          <span key={i} className="relative min-w-0 max-w-[22px] flex-1 overflow-hidden rounded-[2px]" style={{height: 34 + (i*7 % 15), background: i < cheias ? CORES[i % CORES.length] : "transparent", border: i < cheias ? "1px solid #71142740" : "1px solid var(--color-bege)"}}>
            {i < cheias && <span className="absolute inset-x-[2px] top-[6px] h-px bg-[#711427]/35" />}
          </span>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
        <span className="text-cinza">{alvo ? faltam ? `${faltam} ${faltam === 1 ? "história pela frente" : "histórias pela frente"}.` : "meta alcançada!" : `${n} livros lidos neste ano`}</span>
        <span className="text-bordo">minha jornada ↗</span>
      </div>
    </Link>
  );
}
