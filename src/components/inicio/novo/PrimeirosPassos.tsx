"use client";

import Link from "next/link";
import { usePerfil } from "@/lib/perfil-store";
import { usePassos } from "@/lib/primeiros-passos";

/** Um lembrete pequeno: complete o perfil. Some quando os quatro passos estiverem feitos. */
export function PrimeirosPassos({ className = "" }: { className?: string }) {
  const { passos, feitos, pronto } = usePassos();
  const atualizar = usePerfil(s => s.atualizar);
  if (!pronto) return null;
  return (
    <div className={`flex items-center rounded-[18px] bg-[#FBE7B0] text-[#711427] ${className}`}>
    <Link href="/primeiros-passos" className="flex min-w-0 flex-1 items-center gap-3 px-3.5 py-3">
      <span aria-hidden className="grid size-[38px] flex-none place-items-center rounded-full bg-bordo">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#f1dfa0"><polygon points="12,.5 14.73,6.32 20.99,4.83 18.14,10.6 23.21,14.56 16.93,15.93 16.99,22.36 12,18.3 7.01,22.36 7.07,15.93 .79,14.56 5.86,10.6 3.01,4.83 9.27,6.32" /></svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold">complete seu perfil</span>
        <span className="block text-[12.5px] text-tinta">{feitos} de {passos.length} passos</span>
        <span aria-hidden className="mt-1.5 flex gap-1">{passos.map((p, k) => <i key={p.id} className={`h-1 w-6 rounded-full ${k < feitos ? "bg-bordo" : "bg-bordo/20"}`} />)}</span>
      </span>
      <span aria-hidden className="text-[20px]">›</span>
    </Link>
    <button type="button" aria-label="Dispensar lembrete de completar perfil" className="grid size-11 flex-none place-items-center text-lg" onClick={() => atualizar({ primeirosPassosDispensados: true })}>×</button>
    </div>
  );
}
