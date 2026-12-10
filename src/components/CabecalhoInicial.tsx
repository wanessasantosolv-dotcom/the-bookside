"use client";

import Link from "next/link";
import { BotaoNovidades, IconeBusca } from "@/components/AppShell";
import { Estrela } from "@/components/numeros/jornada/Pecas";

const ABAS = [
  { id: "inicio", href: "/inicio", nome: "início" },
  { id: "comunidade", href: "/comunidade", nome: "comunidade" },
  { id: "descobrir", href: "/descobrir", nome: "explorar" },
  { id: "listas", href: "/listas", nome: "listas" },
] as const;

/** o topo do celular nas quatro telas principais: marca, busca, sino e o menu com a estrela */
export function CabecalhoInicial({ ativa }: { ativa: (typeof ABAS)[number]["id"] }) {
  return (
    <header className="pt-[env(safe-area-inset-top)] font-sans lg:hidden">
      <div className="flex h-14 items-center justify-between pr-2 pl-5">
        <Link href="/inicio" aria-label="the bookside · início">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark-bordo.png" alt="" width={114} height={26} className="h-auto w-[114px]" />
        </Link>
        <div className="flex items-center">
          <Link href="/buscar" data-tour="buscar" aria-label="Buscar livro, autor ou pessoa" className="grid size-11 place-items-center rounded-full hover:bg-papel"><IconeBusca /></Link>
          <BotaoNovidades />
        </div>
      </div>
      <nav aria-label="Seções" className="flex justify-center gap-6 px-3 max-[360px]:gap-4">
        {ABAS.map((a) => {
          const on = a.id === ativa;
          return (
            <Link key={a.id} href={a.href} data-tour={`topo-${a.id}`} aria-current={on ? "page" : undefined} className={`flex min-h-11 flex-col items-center justify-center gap-0.5 text-[14px] ${on ? "font-bold text-ameixa" : "text-cinza"}`}>
              {a.nome}
              <Estrela className={`size-2.5 ${on ? "text-bordo" : "invisible"}`} />
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
