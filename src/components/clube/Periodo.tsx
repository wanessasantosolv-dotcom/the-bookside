"use client";

import { useMemo } from "react";
import { anoDe } from "@/components/clube/Conquistas";
import type { LivroDoClube } from "@/lib/clubes";

/** o ano atual e os anos em que o clube terminou algum livro */
export function useAnosDoClube(livros: LivroDoClube[]) {
  return useMemo(() => [...new Set([new Date().getFullYear(), ...livros.filter((l) => l.estado === "lido").map(anoDe)])].sort((a, b) => b - a), [livros]);
}

export function PeriodoDoClube({ anos, ano, onMudar }: { anos: number[]; ano: number | null; onMudar: (ano: number | null) => void }) {
  return (
    <select aria-label="Período" value={ano ?? "sempre"} onChange={(e) => onMudar(e.target.value === "sempre" ? null : Number(e.target.value))} className="h-11 flex-none bg-transparent text-[15px] font-semibold text-bordo">
      {anos.map((a) => (
        <option key={a} value={a}>
          {a}
        </option>
      ))}
      <option value="sempre">desde o início</option>
    </select>
  );
}
