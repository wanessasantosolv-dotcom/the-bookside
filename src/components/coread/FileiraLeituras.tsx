"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Uma única fileira de cards. O gesto nativo funciona no celular e as setas no desktop. */
export function FileiraLeituras({ children, quantidade, label, className = "" }: {
  children: ReactNode;
  quantidade: number;
  label: string;
  className?: string;
}) {
  const trilho = useRef<HTMLUListElement>(null);
  const [limites, setLimites] = useState({ anterior: false, proxima: false });
  useEffect(() => {
    const el = trilho.current;
    if (!el) return;
    const medir = () => setLimites({ anterior: el.scrollLeft > 2, proxima: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    medir();
    el.addEventListener("scroll", medir, { passive: true });
    const observer = new ResizeObserver(medir);
    observer.observe(el);
    return () => { observer.disconnect(); el.removeEventListener("scroll", medir); };
  }, [quantidade]);
  function mover(direcao: number) {
    const el = trilho.current;
    if (!el) return;
    const passo = (el.firstElementChild?.getBoundingClientRect().width ?? el.clientWidth) + 12;
    el.scrollBy({ left: direcao * passo, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  return (
    <div className={`min-w-0 ${className}`}>
      {(limites.anterior || limites.proxima) && (
        <div className="mb-1 hidden justify-end gap-1 lg:flex">
          <button type="button" aria-label={`Anteriores: ${label}`} disabled={!limites.anterior} onClick={() => mover(-1)} className="grid size-8 place-items-center rounded-full border border-linha text-lg text-bordo disabled:opacity-30">‹</button>
          <button type="button" aria-label={`Próximas: ${label}`} disabled={!limites.proxima} onClick={() => mover(1)} className="grid size-8 place-items-center rounded-full border border-linha text-lg text-bordo disabled:opacity-30">›</button>
        </div>
      )}
      <ul ref={trilho} aria-label={label} tabIndex={limites.anterior || limites.proxima ? 0 : undefined}
        className={`flex w-full min-w-0 snap-x snap-proximity items-stretch gap-3 overflow-x-auto overscroll-x-contain px-0.5 pt-0.5 pb-2 [scrollbar-width:thin] [&>li]:min-w-0 [&>li]:flex-none [&>li]:snap-start ${quantidade === 1 ? "[&>li]:w-full [&>li]:max-w-[360px]" : "[&>li]:w-[88%] [&>li]:max-w-[360px] sm:[&>li]:w-[calc(50%-6px)] sm:[&>li]:min-w-[min(100%,260px)]"}`}>
        {children}
      </ul>
    </div>
  );
}
