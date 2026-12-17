"use client";
import { useEffect } from "react";

/**
 * Telas de cor cheia (bordô): pinta o fundo da página toda enquanto estão abertas.
 * No iPhone a altura da tela passa da altura do conteúdo, e a faixa que sobrava aparecia em creme.
 */
export function FundoDaTela({ cor = "var(--color-bordo)" }: { cor?: string }) {
  useEffect(() => {
    const html = document.documentElement, body = document.body;
    const antes = [html.style.background, body.style.background];
    html.style.background = cor;
    body.style.background = cor;
    return () => {
      html.style.background = antes[0];
      body.style.background = antes[1];
    };
  }, [cor]);
  return null;
}
