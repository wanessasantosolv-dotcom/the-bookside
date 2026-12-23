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

/** Cada tipo cai num dos três carregamentos: estantezinha (entradas), contorno (telas) ou estrela (buscas). */
export type TipoAnimacao = "livro" | "pilha" | "carimbo" | "marcador" | "fita" | "escrevendo" | "estrelas";

export function Animacao({ tipo, titulo, sub, tela = false }: {
  tipo: TipoAnimacao;
  titulo: string;
  sub?: string;
  frase?: string;
  pontos?: boolean;
  tela?: boolean;
}) {
  const visivel = useDepoisDe(350, !tela);
  if (!visivel) return <div aria-hidden className="min-h-[40dvh]" />;
  if (tipo === "livro") return <Carregamento tela texto={titulo} sub={sub} className={tela ? "fixed inset-0 z-50" : ""} />;
  if (tipo === "escrevendo") return <Carregamento painel forma="conversa" texto={titulo} />;
  return <Carregamento texto={titulo} sub={sub} className="min-h-[40dvh]" />;
}
