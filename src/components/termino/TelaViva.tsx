"use client";

import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useCapaDoLivro } from "@/lib/catalogo";
import { coresVivas, useCores } from "@/lib/corDaCapa";
import { corDoLivro } from "@/lib/cores";
import { useModoEscuro } from "@/lib/modo-escuro";
import css from "./TelaViva.module.css";
import { useFocoFesta } from "./useFocoFesta";

export type LivroDaTela = { id: string; titulo: string; autor: string; capa?: string };

/** as cores da capa: clarinhas e lavadas no creme de dia, como no início e no Juntos; vivas no escuro */
function usePinturaDaTela(livro: LivroDaTela): CSSProperties {
  const cores = useCores(useCapaDoLivro(livro));
  const suave = !useModoEscuro();
  return useMemo(() => {
    const v = (cores ? coresVivas(cores, suave) : null) ?? coresVivas(corDoLivro(livro.id), suave) ?? coresVivas("#75132c", suave)!;
    return {
      "--fundo": v.fundo,
      "--tinta": suave ? "#4a0d1c" : v.claro ? v.tinta : "#fff8f0",
      "--realce": suave ? "#75132c" : v.claro ? v.tinta : "#fbdb91",
      "--sobre": suave ? "#fffaf0" : v.sobreTinta,
      "--veu": suave ? "rgba(255,255,255,.6)" : v.claro ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.17)",
      "--festa": suave ? "#e0a63a" : v.claro ? "#a8412f" : "#f3a9b4",
      "--papelzinho": suave ? "#ecaabb" : "#fff8f0",
      "--esquema": v.claro ? "light" : "dark",
    } as CSSProperties;
  }, [cores, suave, livro.id]);
}

/** a tela com as cores da capa: terminar o livro e comemorar são a mesma janela */
export function TelaViva({ livro, rotulo, aoFechar, entra = false, children }: { livro: LivroDaTela; rotulo: string; aoFechar?: () => void; entra?: boolean; children?: ReactNode }) {
  const pintura = usePinturaDaTela(livro);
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
