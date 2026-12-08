"use client";

import { CapaLivro } from "@/components/CapaLivro";
import type { IdCor, Paleta } from "@/components/compartilhar/paletas";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { corDoLivro } from "@/lib/cores";
import { casasDoBingo, type Desafio, type TipoDesafio } from "@/lib/desafios";
import type { LivroSalvo } from "@/lib/perfil-store";

export const COR_DO_DESAFIO: Record<TipoDesafio, IdCor> = { livros: "azul", bingo: "rosa", pilha: "oliva", paginas: "areia", dias: "verde", minutos: "azul" };

/** até 12 estrelas, uma por livro */
export function Estrelas({ feitas, meta, pal, tamanho = 22, colunas = 4 }: { feitas: number; meta: number; pal: Paleta; tamanho?: number; colunas?: number }) {
  return (
    <span aria-hidden className="grid flex-none gap-1.5" style={{ gridTemplateColumns: `repeat(${colunas}, ${tamanho}px)`, color: pal.acento }}>
      {Array.from({ length: meta }, (_, i) => <span key={i} style={{ opacity: i < feitas ? 1 : 0.22 }}><Estrela /></span>)}
    </span>
  );
}

/** o progresso desenhado do jeito de cada desafio, para caber numa faixa */
export function DesenhoDesafio({ d, progresso, casas, contaram, pal }: { d: Desafio; progresso: number; casas?: Record<string, LivroSalvo>; contaram: LivroSalvo[]; pal: Paleta }) {
  if (d.tipo === "bingo")
    return (
      <span aria-hidden className="grid flex-none grid-cols-3 gap-1">
        {casasDoBingo.map((c) => {
          const l = casas?.[c.id];
          return l ? <CapaLivro key={c.id} titulo="" capa={l.capa} cor={corDoLivro(l.id)} className="!aspect-square w-[30px] !rounded-[2px] !shadow-none" /> : <span key={c.id} className="size-[30px] rounded-[2px] border-[1.5px]" style={{ borderColor: pal.acento }} />;
        })}
      </span>
    );
  // os livros terminados e o lugar dos que faltam
  if ((d.tipo === "livros" || d.tipo === "pilha") && d.meta <= 4 && !d.config?.juntos)
    return (
      <span aria-hidden className="flex flex-none gap-1.5">
        {Array.from({ length: d.meta }, (_, i) => {
          const l = contaram[i];
          return l && i < progresso ? <CapaLivro key={i} titulo="" capa={l.capa} cor={corDoLivro(l.id)} className="w-[34px] !shadow-none" /> : <span key={i} className="h-[51px] w-[34px] rounded-[2px] border-[1.5px]" style={{ borderColor: pal.acento }} />;
        })}
      </span>
    );
  if (d.meta <= 16) return <Estrelas feitas={progresso} meta={d.meta} pal={pal} />;
  const parte = Math.min(1, progresso / d.meta);
  return (
    <svg aria-hidden viewBox="0 0 80 80" className="size-20 flex-none -rotate-90" fill="none" stroke={pal.acento} strokeWidth="10">
      <circle cx="40" cy="40" r="34" opacity=".2" />
      {parte ? <circle cx="40" cy="40" r="34" pathLength="1" strokeDasharray={`${parte} 1`} /> : null}
    </svg>
  );
}
