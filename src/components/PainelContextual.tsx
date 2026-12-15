"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import estilos from "./inicio/EditorialContemporaneo.module.css";

export function PainelContextual({ titulo, children, aoFechar }: { titulo: string; children: ReactNode; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    const viewport = window.visualViewport;
    const ajustar = () => {
      if (!dialogo) return;
      if (!viewport || window.innerWidth >= 760 || viewport.scale !== 1) {
        dialogo.style.removeProperty("--painel-altura");
        dialogo.style.removeProperty("--painel-base");
        return;
      }
      dialogo.style.setProperty("--painel-altura", Math.floor(viewport.height * .92) + "px");
      dialogo.style.setProperty("--painel-base", Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) + "px");
    };
    ajustar();
    viewport?.addEventListener("resize", ajustar);
    viewport?.addEventListener("scroll", ajustar);
    window.addEventListener("resize", ajustar);
    return () => {
      viewport?.removeEventListener("resize", ajustar);
      viewport?.removeEventListener("scroll", ajustar);
      window.removeEventListener("resize", ajustar);
      dialogo?.close();
    };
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
