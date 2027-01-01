"use client";

import { useEffect, useState } from "react";

/**
 * Diz se sobrou texto escondido por um line-clamp, para o "ver mais" aparecer sempre que precisa.
 * A caixa fica no estado: quando o aviso de spoiler entra ou sai, o parágrafo é outro e a medida recomeça.
 */
export function useCortado(aberto: boolean, texto?: string | null) {
  const [caixa, setCaixa] = useState<HTMLElement | null>(null);
  const [cortado, setCortado] = useState(false);
  useEffect(() => {
    if (!caixa || aberto) return;
    // fora da tela a altura é zero: não diz nada sobre o texto
    const medir = () => { if (caixa.clientHeight) setCortado(caixa.scrollHeight > caixa.clientHeight + 4); };
    medir();
    const olho = new ResizeObserver(medir);
    olho.observe(caixa);
    // a letra do app chega depois e muda onde o texto quebra
    let vivo = true;
    void document.fonts?.ready.then(() => { if (vivo) medir(); });
    return () => { vivo = false; olho.disconnect(); };
  }, [caixa, aberto, texto]);
  return { medir: setCaixa, cortado };
}
