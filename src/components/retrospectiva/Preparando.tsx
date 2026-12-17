"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Estrela } from "@/components/numeros/jornada/Pecas";

const LIVROS: [string, number, number][] = [["#8a1f3a", 150, 0], ["#d98ca0", 128, 1], ["#6f8a63", 164, 2], ["#f1dfa0", 118, 3], ["#b04a6a", 142, 4]];
const POEIRA = [[12, 16], [84, 10], [22, 62], [90, 48], [8, 86], [70, 82], [46, 6], [60, 30], [32, 36]];

/** a espera da retrospectiva: os livros se levantam um a um e a estrela acende */
export function Preparando({ fechar, feitos = 0, total = 0, abrirAssimMesmo }: { fechar: string; feitos?: number; total?: number; abrirAssimMesmo?: () => void }) {
  // só quem ficou esperando muito tempo (sem internet, por exemplo) vê a saída
  const [demorou, setDemorou] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDemorou(true), 60000); return () => clearTimeout(t); }, []);
  const parte = total > 0 ? Math.min(100, Math.round((feitos / total) * 100)) : 0;
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#232b48] font-sans text-[#f6f0e5]" role="status" aria-live="polite">
      <style>{`
        @keyframes prep-sobe{0%{transform:scaleY(.04);opacity:0}30%{opacity:1}55%,100%{transform:scaleY(1);opacity:1}}
        @keyframes prep-brilha{0%,100%{transform:scale(.9) rotate(0);opacity:.75}50%{transform:scale(1.15) rotate(12deg);opacity:1}}
        @keyframes prep-pisca{0%,100%{opacity:.2}50%{opacity:.9}}
        @keyframes prep-ponto{0%,20%{opacity:.2}50%{opacity:1}100%{opacity:.2}}
        @media (prefers-reduced-motion:reduce){[data-prep]{animation:none!important;transform:none!important;opacity:1!important}}
      `}</style>
      <Link href={fechar} aria-label="Fechar" className="absolute right-4 top-4 grid size-11 place-items-center text-[#f6f0e5]">
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-5"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </Link>
      {POEIRA.map(([x, y], i) => <span key={i} aria-hidden data-prep className="absolute rounded-full bg-[#f6d17f]" style={{ left: `${x}%`, top: `${y}%`, width: i % 3 ? 3 : 4, height: i % 3 ? 3 : 4, animation: `prep-pisca ${2.4 + (i % 4) * 0.5}s ease-in-out ${i * 0.3}s infinite` }} />)}
      <Estrela cor="#f6d17f" className="mb-5 size-9" />
      <div aria-hidden className="flex items-end gap-[6px]" style={{ height: 170 }}>
        {LIVROS.map(([cor, h, i]) => <span key={i} data-prep className="block w-[26px] origin-bottom rounded-t-[3px]" style={{ height: h, background: cor, animation: `prep-sobe 2.6s cubic-bezier(.2,.8,.2,1) ${i * 0.18}s infinite` }} />)}
      </div>
      <div aria-hidden className="h-[3px] w-[190px] rounded-full bg-[#f6d17f]/70" />
      <p className="mt-8 font-revista text-[26px] italic">preparando o seu ano<span aria-hidden>{[0, 1, 2].map((i) => <span key={i} data-prep style={{ animation: `prep-ponto 1.4s ease-in-out ${i * 0.2}s infinite` }}>.</span>)}</span></p>
      <p className="mt-2 text-[13px] text-[#f6f0e5]/70">juntando as capas, os números e as estrelas</p>
      {total > 0 ? (
        <div className="mt-5 w-[220px] text-center">
          <div role="progressbar" aria-label="preparando a retrospectiva" aria-valuemin={0} aria-valuemax={100} aria-valuenow={parte} className="h-1.5 overflow-hidden rounded-full bg-[#f6f0e5]/20"><div className="h-full rounded-full bg-[#f6d17f] transition-[width] duration-500" style={{ width: `${parte}%` }} /></div>
          <p className="mt-2 text-[12px] text-[#f6f0e5]/70">{feitos} de {total} · só abre quando estiver completa</p>
        </div>
      ) : null}
      {demorou && abrirAssimMesmo ? <button type="button" onClick={abrirAssimMesmo} className="mt-5 min-h-11 text-[13px] font-semibold text-[#f6d17f] underline underline-offset-4">está demorando · abrir assim mesmo</button> : null}
    </div>
  );
}
