"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import estilos from "./inicio/EditorialContemporaneo.module.css";

export function PainelContextual({ titulo, children, aoFechar }: { titulo: string; children: ReactNode; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby={id} className={estilos.painel} onCancel={(e) => { e.preventDefault(); aoFechar(); }}>
      <header>
        <h2 id={id}>{titulo}</h2>
        <button type="button" onClick={aoFechar} aria-label="Fechar painel">✕</button>
      </header>
      {children}
    </dialog>
  );
}
