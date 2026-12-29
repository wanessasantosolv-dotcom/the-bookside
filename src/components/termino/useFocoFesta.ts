"use client";

import { useEffect, type RefObject } from "react";

/** Mantém Tab e Escape dentro da recompensa, sem perder o foco de volta à página. */
export function useFocoFesta(ativo: boolean | number, fechar: () => void, caixa: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!ativo) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const foco = document.activeElement as HTMLElement | null;
    const list = () => Array.from(caixa.current?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],[tabindex="0"]') ?? []);
    (caixa.current?.querySelector<HTMLElement>("[data-foco]") ?? list()[0])?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); fechar(); }
      if (e.key !== "Tab") return;
      const itens = list();
      if (!itens.length) return;
      const i = itens.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); itens.at(-1)?.focus(); }
      else if (!e.shiftKey && (i < 0 || i === itens.length - 1)) { e.preventDefault(); itens[0].focus(); }
    };
    document.addEventListener("keydown", tecla);
    return () => { document.body.style.overflow = antes; document.removeEventListener("keydown", tecla); if (foco?.isConnected) foco.focus(); };
  }, [ativo, fechar, caixa]);
}
