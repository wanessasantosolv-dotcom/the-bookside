"use client";

import type { CSSProperties, ReactNode } from "react";
import lavado from "@/components/ui/Lavado.module.css";
import { useBloco } from "@/components/ui/TelaCheia";
import { useModoEscuro } from "@/lib/modo-escuro";

/** o destaque dos botões é um tom escuro da própria cor do cartão (no escuro, claro), em vez do bordô */
const TINTAS = { azul: ["#1c2c48", "#f3f6ff"], amarelo: ["#5e3b06", "#fbdb91"], rosa: ["#6d1f47", "#fff1fb"], verde: ["#2c3a16", "#f8ffe9"] } as const;
export type CorDaEscolha = keyof typeof TINTAS;
export function useTintaDaEscolha(cor: CorDaEscolha): CSSProperties {
  const escuro = useModoEscuro();
  const tinta = TINTAS[cor][escuro ? 1 : 0];
  return { ...useBloco(), "--color-bordo": tinta, "--color-texto-post": tinta, "--color-ameixa": tinta, "--color-cinza": `color-mix(in srgb, ${tinta} 78%, transparent)`, color: tinta } as CSSProperties;
}

/** as etapas de escolher o próximo livro, num cartão de cor lavada, com um traço por etapa */
export function MolduraDaEscolha({ cor, etapas, atual, children }: { cor: CorDaEscolha; etapas: string[]; atual: number; children: ReactNode }) {
  return (
    <section style={useTintaDaEscolha(cor)} className={`${lavado[cor]} overflow-hidden rounded-[30px] p-5`}>
      <ol aria-label="etapas da escolha" className="mb-4 flex gap-1.5">
        {etapas.map((nome, n) => <li key={nome} aria-current={n === atual ? "step" : undefined} className="flex-1"><span className="sr-only">{nome}</span><i aria-hidden className={`block h-[3px] rounded-full bg-current ${n <= atual ? "" : "opacity-15"}`} /></li>)}
      </ol>
      {children}
    </section>
  );
}
export function TituloDaEscolha({ antes, destaque, centro = false }: { antes: string; destaque: string; centro?: boolean }) {
  return <h2 className={`!text-[25px] !leading-[1.12] !font-semibold tracking-[-.03em] !text-inherit ${centro ? "text-center" : ""}`}>{antes} <em className="font-accent font-normal">{destaque}</em></h2>;
}
