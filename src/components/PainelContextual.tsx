"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import estilos from "./inicio/EditorialContemporaneo.module.css";

/** a folha acompanha o teclado do celular: encolhe e sobe junto, para o que está embaixo não sumir */
export function acompanharTeclado(dialogo: HTMLDialogElement | null) {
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
  };
}

export function PainelContextual({ titulo, children, aoFechar, fecharFora }: { titulo: string; children: ReactNode; aoFechar: () => void; /** tocar fora da folha também fecha */ fecharFora?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    const soltar = acompanharTeclado(dialogo);
    return () => {
      soltar();
      dialogo?.close();
    };
  }, []);

  // desce antes de sair; sem movimento, fecha na hora
  function sair() {
    const d = ref.current;
    if (!d || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return aoFechar();
    d.dataset.saindo = "";
    setTimeout(aoFechar, 190);
  }

  return (
    <dialog ref={ref} aria-labelledby={id} className={estilos.painel} onCancel={(e) => { e.preventDefault(); sair(); }} onClick={fecharFora ? (e) => { if (e.target === e.currentTarget) sair(); } : undefined}>
      <header>
        <h2 id={id}>{titulo}</h2>
        <button type="button" onClick={sair} aria-label="Fechar painel">✕</button>
      </header>
      {children}
    </dialog>
  );
}
