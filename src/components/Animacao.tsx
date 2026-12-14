"use client";

import { useEffect, useState } from "react";
import { Carregamento } from "@/components/ui/EstadoVisual";

/** Esperas curtas não mostram animação nenhuma (evita o "pisca" de carregamento). */
export function useDepoisDe(ms: number, ativo = true) {
  const [passou, setPassou] = useState(!ativo);
  useEffect(() => {
    if (!ativo) return;
    const t = setTimeout(() => setPassou(true), ms);
    return () => clearTimeout(t);
  }, [ms, ativo]);
  return passou;
}

/** Mantém as variantes de chamada antigas, com uma única linguagem de carregamento. */
export type TipoAnimacao = "livro" | "pilha" | "carimbo" | "marcador" | "fita" | "escrevendo" | "estrelas";

export function Animacao({ titulo, sub, tela = false }: {
  tipo: TipoAnimacao;
  titulo: string;
  sub?: string;
  frase?: string;
  pontos?: boolean;
  tela?: boolean;
}) {
  const visivel = useDepoisDe(350, !tela);
  if (!visivel) return <div aria-hidden className="min-h-[40dvh]" />;
  return <div className={`flex flex-col items-center justify-center bg-creme px-5 ${tela ? "fixed inset-0 z-50 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]" : "min-h-[40dvh]"}`}>
    <Carregamento texto={titulo} className="flex-col gap-3 !min-h-0" />
    {sub ? <p className="mt-1 max-w-[32ch] text-center text-[13px] text-cinza">{sub}</p> : null}
  </div>;
}
