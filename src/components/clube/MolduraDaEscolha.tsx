"use client";

import type { ReactNode } from "react";
import lavado from "@/components/ui/Lavado.module.css";
import { useBloco } from "@/components/ui/TelaCheia";

/** as etapas de escolher o próximo livro, num cartão de cor lavada, com um traço por etapa */
export function MolduraDaEscolha({ cor, etapas, atual, children }: { cor: "amarelo" | "azul" | "rosa" | "verde"; etapas: string[]; atual: number; children: ReactNode }) {
  return (
    <section style={useBloco()} className={`${lavado[cor]} overflow-hidden rounded-[30px] p-5`}>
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
