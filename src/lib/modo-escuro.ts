"use client";

import { useSyncExternalStore } from "react";

/* o modo noturno mora no <html data-modo>. quem calcula cor em javascript precisa
   saber quando ele muda, senão fica com as cores do modo anterior. */
const ouvir = (avisar: () => void) => {
  const o = new MutationObserver(avisar);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-modo"] });
  return () => o.disconnect();
};

export const useModoEscuro = () => useSyncExternalStore(ouvir, () => document.documentElement.dataset.modo === "escuro", () => false);
