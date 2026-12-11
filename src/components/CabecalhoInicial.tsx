"use client";

import Link from "next/link";
import { AlternarAparencia } from "@/components/Aparencia";
import { BotaoNovidades, IconeBusca } from "@/components/AppShell";

const ABAS = [
  { id: "inicio", href: "/inicio", nome: "início" },
  { id: "comunidade", href: "/comunidade", nome: "comunidade" },
  { id: "descobrir", href: "/descobrir", nome: "explorar" },
  { id: "listas", href: "/listas", nome: "listas" },
] as const;

/** o topo das quatro telas do início: marca, claro/escuro, busca, sino e o menu, dentro da própria tela */
export function CabecalhoInicial({ ativa }: { ativa: (typeof ABAS)[number]["id"] }) {
  return (
    <header data-topo-inicial className="mx-auto w-full max-w-[1120px] pt-[env(safe-area-inset-top)] font-sans lg:px-8 lg:pt-3">
      <div className="flex h-14 items-center justify-between pr-2 pl-5 lg:pr-0 lg:pl-0">
        <Link href="/inicio" aria-label="the bookside · início">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark-bordo.png" alt="" width={114} height={26} className="h-auto w-[114px] lg:w-[128px]" />
        </Link>
        <div className="flex items-center">
          <AlternarAparencia className="grid size-11 place-items-center rounded-full hover:bg-papel" />
          <Link href="/buscar" data-tour="buscar" aria-label="Buscar livro, autor ou pessoa" className="grid size-11 place-items-center rounded-full hover:bg-papel"><IconeBusca /></Link>
          <BotaoNovidades />
        </div>
      </div>
      <nav aria-label="Seções" className="flex px-3 lg:justify-center lg:gap-11">
        {ABAS.map((a) => {
          const on = a.id === ativa;
          return (
            <Link key={a.id} href={a.href} data-tour={`topo-${a.id}`} aria-current={on ? "page" : undefined} className={`flex min-h-11 flex-col items-center justify-center gap-0.5 text-[14px] max-lg:flex-1 ${on ? "font-bold text-ameixa" : "text-cinza"}`}>
              {a.nome}
              <span aria-hidden className={`h-[3px] w-4 rounded-full ${on ? "bg-bordo" : "invisible"}`} />
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
