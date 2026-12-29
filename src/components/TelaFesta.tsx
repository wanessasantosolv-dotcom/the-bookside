"use client";

import type { ReactNode, RefObject } from "react";
import css from "@/components/termino/TelaViva.module.css";
import { Festa } from "@/components/termino/Festa";
import lavado from "@/components/ui/Lavado.module.css";

/**
 * A comemoração do que não é um livro (selo, meta, desafio, livros em lote): a mesma janela
 * de terminar uma leitura, no amarelo do app, com a cena no meio e as ações embaixo.
 */
export function TelaFesta({ caixa, rotulo, cena, titulo, fechar, children, acoes }: {
  caixa: RefObject<HTMLDivElement | null>;
  rotulo: string;
  cena: ReactNode;
  titulo: string;
  fechar: () => void;
  children?: ReactNode;
  acoes: ReactNode;
}) {
  return (
    <div className={css.fora} data-entra="" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) fechar(); }}>
      <div ref={caixa} role="dialog" aria-modal="true" aria-label={rotulo} className={`${css.tela} ${css.amarela} ${lavado.amarelo}`}>
        <button type="button" onClick={fechar} aria-label="fechar" className={`${css.veu} relative z-10 grid size-11 flex-none place-items-center rounded-full`}>
          <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <Festa />
        <div className="relative my-auto flex flex-col items-center py-4 text-center">
          <div className={css.chega}>{cena}</div>
          <h2 className="mt-6 line-clamp-4 max-w-[340px] text-[28px] leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">{titulo}</h2>
          {children}
        </div>
        <div className="relative grid flex-none gap-3">{acoes}</div>
      </div>
    </div>
  );
}

export const acaoPrincipal = `${css.cheio} flex min-h-13 w-full items-center justify-center rounded-full text-[15px] font-semibold disabled:opacity-60`;
export const acaoTexto = `${css.veu} flex min-h-13 w-full items-center justify-center rounded-full text-[15px] font-semibold disabled:opacity-60`;
