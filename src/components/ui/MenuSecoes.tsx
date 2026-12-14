import Link from "next/link";
import type { Ref } from "react";

type Item = { id: string; nome: string; tour?: string } & ({ href: string; onClick?: never } | { href?: never; onClick: () => void });

/** O mesmo menu de seções do início, com links ou botões para abas locais. */
export function MenuSecoes({ itens, ativa, rotulo = "Seções", className = "", navRef }: {
  itens: readonly Item[];
  ativa: string;
  rotulo?: string;
  className?: string;
  navRef?: Ref<HTMLElement>;
}) {
  return (
    <nav ref={navRef} aria-label={rotulo} data-menu-secoes className={`flex px-3 font-sans lg:justify-center lg:gap-11 ${className}`}>
      {itens.map((a) => {
        const on = a.id === ativa;
        const classe = `flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[12px] min-[360px]:text-[14px] max-lg:flex-1 focus-visible:outline-offset-2 ${on ? "font-bold text-[var(--menu-secao-texto,var(--color-ameixa))]" : "text-[var(--menu-secao-suave,var(--color-cinza))]"}`;
        const conteudo = <>
          {a.nome}
          <span aria-hidden className={`h-[3px] w-4 rounded-full ${on ? "bg-[var(--menu-secao-acento,var(--color-bordo))]" : "invisible"}`} />
        </>;
        const semantica = { "aria-current": on ? "page" as const : undefined, "data-tour": a.tour, className: classe };
        return a.href !== undefined
          ? <Link key={a.id} href={a.href} {...semantica}>{conteudo}</Link>
          : <button key={a.id} type="button" onClick={a.onClick} {...semantica}>{conteudo}</button>;
      })}
    </nav>
  );
}
