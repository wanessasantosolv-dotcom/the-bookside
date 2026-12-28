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
  // cada item tem a largura da sua palavra: o que fica igual é o vão entre elas
  return (
    <nav ref={navRef} aria-label={rotulo} data-menu-secoes className={`flex font-sans lg:justify-center lg:gap-12 ${itens.length > 4 ? "" : itens.length > 3 ? "px-5" : "justify-evenly px-3"} ${itens.length > 3 ? "max-lg:justify-between" : ""} ${className}`}>
      {itens.map((a) => {
        const on = a.id === ativa;
        const classe = `flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 whitespace-nowrap ${itens.length > 4 ? "text-[12px] min-[375px]:text-[13px] lg:text-[15px]" : "text-[12px] min-[360px]:text-[15px]"} focus-visible:outline-offset-2 ${on ? "font-bold text-[var(--menu-secao-texto,var(--color-ameixa))]" : "text-[var(--menu-secao-suave,var(--color-cinza))]"}`;
        const conteudo = <>
          {/* a cópia em negrito guarda a largura, para as abas não andarem quando a marcada muda */}
          <span className="grid justify-items-center [&>*]:col-start-1 [&>*]:row-start-1">
            <span aria-hidden className="invisible font-bold">{a.nome}</span>
            <span>{a.nome}</span>
          </span>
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
