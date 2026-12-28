"use client";

import { useMemo } from "react";
import { create } from "zustand";
import { visiveis } from "@/lib/ocultos";

/** A resposta vale até o app ser fechado; depois ele pergunta de novo. */
const useEscolha = create<{ contar: boolean | null }>(() => ({ contar: null }));
const responder = (contar: boolean | null) => useEscolha.setState({ contar });

/**
 * Para retrospectiva, jornada e story: quem tem livro oculto escolhe se ele entra nos números.
 * Capas e nomes de oculto continuam de fora em qualquer resposta.
 */
export function useContarOcultos<T extends { oculto?: boolean }>(todos: T[], ativo = true) {
  const contar = useEscolha((s) => s.contar);
  const temOcultos = ativo && todos.some((l) => l.oculto);
  const livros = useMemo(() => (temOcultos && contar === false ? visiveis(todos) : todos), [todos, temOcultos, contar]);
  return { livros, temOcultos, contar, perguntar: temOcultos && contar === null };
}

export function PerguntaOcultos({ className = "" }: { className?: string }) {
  return (
    <section aria-label="contar os livros ocultos" className={`rounded-[20px] border border-linha bg-papel p-5 text-ameixa ${className}`}>
      <h2 className="font-display text-[22px] leading-tight">contar os livros ocultos?</h2>
      <p className="mt-1 text-[14px] text-tinta-suave">se contar, eles entram só nos números: capa e título não aparecem.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => responder(true)} className="h-11 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">contar</button>
        <button type="button" onClick={() => responder(false)} className="h-11 rounded-full border border-linha px-5 text-[15px] font-semibold text-ameixa">não contar</button>
      </div>
    </section>
  );
}

/** A escolha feita, com um toque para mudar. */
export function EscolhaOcultos({ contar, className = "" }: { contar: boolean; className?: string }) {
  return (
    <p className={`text-[13px] text-cinza ${className}`}>
      {contar ? "contando os livros ocultos" : "sem os livros ocultos"} ·{" "}
      <button type="button" onClick={() => responder(!contar)} className="min-h-11 font-semibold text-bordo underline">{contar ? "não contar" : "contar"}</button>
    </p>
  );
}
