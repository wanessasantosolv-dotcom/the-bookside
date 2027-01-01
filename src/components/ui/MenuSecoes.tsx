"use client";

import Link from "next/link";
import { useEffect, useRef, type Ref } from "react";

type Item = { id: string; nome: string; tour?: string } & ({ href: string; onClick?: never } | { href?: never; onClick: () => void });

/** O menu de seções do app: palavras grandes, sempre da esquerda; a aberta fica escura e as outras apagadas. */
export function MenuSecoes({ itens, ativa, rotulo = "Seções", className = "", navRef }: {
  itens: readonly Item[];
  ativa: string;
  rotulo?: string;
  className?: string;
  navRef?: Ref<HTMLElement>;
}) {
  const fila = useRef<HTMLDivElement>(null);
  // quando não cabe tudo, a fila rola só o bastante para mostrar a aberta
  useEffect(() => {
    const caixa = fila.current, no = caixa?.querySelector<HTMLElement>("[aria-current]");
    if (!caixa || !no) return;
    const a = caixa.getBoundingClientRect(), b = no.getBoundingClientRect();
    if (b.left < a.left + 20 || b.right > a.right - 20) caixa.scrollTo({ left: caixa.scrollLeft + b.left - a.left - (a.width - b.width) / 2, behavior: "smooth" });
  }, [ativa]);
  return (
    <nav ref={navRef} aria-label={rotulo} data-menu-secoes className={`min-w-0 font-sans ${className}`}>
      <div ref={fila} className="flex gap-x-[22px] overflow-x-auto px-5 [scrollbar-width:none] lg:gap-x-8 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {itens.map((a) => {
          const on = a.id === ativa;
          const classe = `flex min-h-12 flex-none items-center whitespace-nowrap font-semibold tracking-[-.02em] focus-visible:-outline-offset-2 ${itens.length > 4 ? "text-[17px]" : "text-[18px] min-[360px]:text-[20px]"} lg:text-[20px] ${on ? "text-[var(--menu-secao-texto,var(--color-texto-post))]" : "text-[var(--menu-secao-suave,color-mix(in_srgb,var(--color-texto-post)_56%,transparent))]"}`;
          const semantica = { "aria-current": on ? "page" as const : undefined, "data-tour": a.tour, className: classe };
          return a.href !== undefined
            ? <Link key={a.id} href={a.href} {...semantica}>{a.nome}</Link>
            : <button key={a.id} type="button" onClick={a.onClick} {...semantica}>{a.nome}</button>;
        })}
      </div>
    </nav>
  );
}
