"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Número que conta de 0 até o valor quando aparece na tela.
 * Aceita número ou texto com um número inteiro dentro ("≥ 34.745"); o resto fica como está.
 */
export function Conta({ valor }: { valor: number | string }) {
  const texto = typeof valor === "number" ? valor.toLocaleString("pt-BR") : valor;
  const caixa = useRef<HTMLSpanElement>(null);
  const [mostrado, setMostrado] = useState(texto);

  useEffect(() => {
    setMostrado(texto);
    const partes = /^(\D*?)(\d{1,3}(?:\.\d{3})*|\d+)(\D*)$/.exec(texto);
    const el = caixa.current;
    if (!partes || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [, antes, bruto, depois] = partes;
    const alvo = Number(bruto.replace(/\./g, ""));
    if (alvo < 2) return;
    let quadro = 0;
    const olho = new IntersectionObserver(([v]) => {
      if (!v.isIntersecting) return;
      olho.disconnect();
      const inicio = performance.now();
      const passo = (agora: number) => {
        const p = Math.min(1, Math.max(0, (agora - inicio) / 900));
        setMostrado(p === 1 ? texto : `${antes}${Math.round(alvo * (1 - (1 - p) ** 3)).toLocaleString("pt-BR")}${depois}`);
        if (p < 1) quadro = requestAnimationFrame(passo);
      };
      quadro = requestAnimationFrame(passo);
    });
    olho.observe(el);
    return () => {
      olho.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [texto]);

  // o leitor de tela recebe sempre o valor final
  return (
    <span ref={caixa}>
      <span aria-hidden>{mostrado}</span>
      <span className="sr-only">{texto}</span>
    </span>
  );
}
