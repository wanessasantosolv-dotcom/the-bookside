"use client";

import Link from "next/link";
import { MenuSecoes } from "@/components/ui/MenuSecoes";
import { AlternarAparencia } from "@/components/Aparencia";
import { BotaoNovidades, IconeBusca } from "@/components/AppShell";

const ABAS = [
  { id: "inicio", href: "/inicio", nome: "início" },
  { id: "descobrir", href: "/descobrir", nome: "explorar" },
  { id: "listas", href: "/listas", nome: "listas" },
] as const;

/** o topo das três telas do início: marca, claro/escuro, busca, sino e o menu, dentro da própria tela */
export function CabecalhoInicial({ ativa, visivel }: { ativa: (typeof ABAS)[number]["id"]; /** no feed: o topo acompanha a rolagem, some ao descer e volta ao subir */ visivel?: boolean }) {
  const topo = (
    <header data-topo-inicial inert={visivel === false} className="largura-app mx-auto w-full max-w-[1120px] pt-[env(safe-area-inset-top)] font-sans lg:px-8 lg:pt-3">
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
      <MenuSecoes itens={ABAS.map(a => ({ ...a, tour: `topo-${a.id}` }))} ativa={ativa} />
    </header>
  );
  if (visivel === undefined) return topo;
  return (
    <>
      {/* o que rola não passa por baixo do relógio do celular */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[21] h-[env(safe-area-inset-top)] bg-creme lg:hidden" />
      <div className="sticky top-0 z-20 bg-creme transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ transform: visivel ? undefined : "translateY(-101%)" }}>{topo}</div>
    </>
  );
}
