"use client";

import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useCapaDoLivro } from "@/lib/catalogo";
import { coresVivas, useCores } from "@/lib/corDaCapa";
import { corDoLivro } from "@/lib/cores";
import css from "./TelaViva.module.css";
import { useFocoFesta } from "./useFocoFesta";

export type LivroDaTela = { id: string; titulo: string; autor: string; capa?: string };

/** as cores vivas da capa, iguais de dia e no escuro (como no alto da página do livro) */
function usePinturaViva(livro: LivroDaTela): CSSProperties {
  const cores = useCores(useCapaDoLivro(livro));
  return useMemo(() => {
    const v = (cores ? coresVivas(cores) : null) ?? coresVivas(corDoLivro(livro.id)) ?? coresVivas("#75132c")!;
    return {
      "--fundo": v.fundo,
      "--tinta": v.claro ? v.tinta : "#fff8f0",
      "--realce": v.claro ? v.tinta : "#fbdb91",
      "--sobre": v.sobreTinta,
      "--veu": v.claro ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.17)",
      "--festa": v.claro ? "#a8412f" : "#f3a9b4",
      "--esquema": v.claro ? "light" : "dark",
    } as CSSProperties;
  }, [cores, livro.id]);
}

/** a tela com as cores da capa: terminar o livro e comemorar são a mesma janela */
export function TelaViva({ livro, rotulo, aoFechar, entra = false, children }: { livro: LivroDaTela; rotulo: string; aoFechar?: () => void; entra?: boolean; children?: ReactNode }) {
  const pintura = usePinturaViva(livro);
  const caixa = useRef<HTMLDivElement>(null);
  // quem abre costuma passar uma função nova a cada desenho; o foco não pode pular por isso
  const fechar = useRef(aoFechar);
  useEffect(() => { fechar.current = aoFechar; });
  const sair = useRef(() => fechar.current?.()).current;
  useFocoFesta(!!aoFechar, sair, caixa);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className={css.fora} data-entra={entra ? "" : undefined} onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) sair(); }}>
      <div ref={caixa} role="dialog" aria-modal="true" aria-label={rotulo} className={css.tela} style={pintura}>
        {aoFechar ? (
          <button type="button" onClick={sair} aria-label="fechar" className={`${css.veu} relative z-10 grid size-11 flex-none place-items-center rounded-full`}>
            <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        ) : null}
        {children}
      </div>
    </div>,
    document.body,
  );
}
