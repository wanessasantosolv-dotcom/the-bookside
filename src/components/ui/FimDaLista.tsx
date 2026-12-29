"use client";

import { useEffect, useRef } from "react";

/**
 * O fim de uma lista que continua sozinha: pede mais um pouco antes de a pessoa chegar aqui.
 * `chave` muda a cada leva, para conferir de novo quando a leva foi curta e o fim continua à vista.
 */
export function FimDaLista({ aoChegar, chave, carregando = false }: { aoChegar: () => void; chave: string | number; carregando?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const pedir = useRef(aoChegar);
  useEffect(() => { pedir.current = aoChegar; });
  useEffect(() => {
    const el = ref.current;
    if (!el || carregando) return;
    const olho = new IntersectionObserver(([e]) => { if (e.isIntersecting) pedir.current(); }, { rootMargin: "0px 0px 900px 0px" });
    olho.observe(el);
    return () => olho.disconnect();
  }, [chave, carregando]);
  return (
    <div ref={ref} role="status" className="flex h-16 items-center justify-center gap-2">
      <span className="sr-only">carregando mais publicações</span>
      {[0, 1, 2].map((i) => <span key={i} aria-hidden className="size-2 animate-pulse rounded-full bg-bordo/40 motion-reduce:animate-none" style={{ animationDelay: `${i * 160}ms` }} />)}
    </div>
  );
}
