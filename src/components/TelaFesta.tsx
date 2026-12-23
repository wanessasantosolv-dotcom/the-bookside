"use client";

import type { ReactNode, RefObject } from "react";
import css from "@/components/conquistas/mural.module.css";

/**
 * A comemoração em tela cheia (selo novo, livro terminado, meta e desafio):
 * clarão manteiga atrás da cena, o título em duas linhas e as ações embaixo.
 */
export function TelaFesta({ caixa, rotulo, cena, antes, destaque, children, acoes }: {
  caixa: RefObject<HTMLDivElement | null>;
  rotulo: string;
  cena: ReactNode;
  /** a primeira linha do título */
  antes: string;
  /** a segunda, em itálico */
  destaque: string;
  children?: ReactNode;
  acoes: ReactNode;
}) {
  return (
    <div ref={caixa} role="dialog" aria-modal="true" aria-label={rotulo} className={`${css.festa} fixed inset-0 z-[95] flex flex-col overflow-x-hidden overflow-y-auto bg-creme text-center text-ameixa`}>
      <span aria-hidden className={`${css.clarao} pointer-events-none absolute top-[4%] left-1/2 -ml-[280px] size-[560px] rounded-full`} />
      <div className="relative m-auto w-full max-w-[420px] px-6 pt-10 pb-6">
        {cena}
        <div className={css.texto}>
          <h2 className="mt-7">
            <span className={`font-revista block leading-[1.06] text-ameixa [overflow-wrap:anywhere] ${destaque.length > 34 ? "text-[30px]" : "text-[40px]"}`}>{antes}<em className="line-clamp-3 block text-bordo">{destaque}</em></span>
          </h2>
          {children}
        </div>
      </div>
      <div className="sticky bottom-0 mx-auto w-full max-w-[420px] bg-gradient-to-t from-creme from-85% to-transparent px-6 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">{acoes}</div>
    </div>
  );
}

export const acaoPrincipal = "flex min-h-[52px] w-full items-center justify-center rounded-full bg-bordo text-[15px] font-semibold text-creme";
export const acaoTexto = "inline-flex min-h-12 items-center px-3 text-[14px] font-semibold text-bordo disabled:opacity-60";
