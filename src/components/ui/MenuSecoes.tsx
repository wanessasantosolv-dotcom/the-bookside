"use client";

import Link from "next/link";
import { useEffect, useRef, type Ref } from "react";

type Item = { id: string; nome: string; tour?: string } & ({ href: string; onClick?: never } | { href?: never; onClick: () => void });

/** O menu de seções do app: palavras leves no centro; a aberta fica escura, com um traço amarelo embaixo. */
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
      <div ref={fila} className="flex gap-x-6 overflow-x-auto px-5 [scrollbar-width:none] *:first:ml-auto *:last:mr-auto lg:gap-x-8 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {itens.map((a) => {
          const on = a.id === ativa;
          const classe = `relative flex min-h-11 flex-none items-center whitespace-nowrap text-[15px] tracking-[-.01em] focus-visible:-outline-offset-2 lg:text-[16px] ${on ? "font-semibold after:absolute after:bottom-1 after:left-1/2 after:h-[3px] after:w-4 after:-translate-x-1/2 after:rounded-full after:bg-[#e9b44c] text-[var(--menu-secao-texto,var(--color-texto-post))]" : "font-medium text-[var(--menu-secao-suave,color-mix(in_srgb,var(--color-texto-post)_62%,transparent))]"}`;
          const semantica = { "aria-current": on ? "page" as const : undefined, "data-tour": a.tour, className: classe };
          return a.href !== undefined
            ? <Link key={a.id} href={a.href} {...semantica}>{a.nome}</Link>
            : <button key={a.id} type="button" onClick={a.onClick} {...semantica}>{a.nome}</button>;
        })}
      </div>
    </nav>
  );
}
