import { FaixaImportacao } from "@/components/importacao/FaixaImportacao";
import { VigiaGeneros } from "@/components/VigiaGeneros";
import Link from "next/link";
import { BotaoMais } from "@/components/BotaoMais";
import { MenuConta } from "@/components/MenuConta";
import type { CSSProperties, ReactNode } from "react";
import { ExigeConta } from "@/components/ExigeConta";
import { NavInferior, type Aba } from "@/components/NavInferior";
import { TourApp } from "@/components/TourApp";
import { SeloNovidades, VigiaNovidades } from "@/components/social/AvisoNovidades";

/** no computador todas as áreas ficam na lateral */
const MENU_LATERAL = [
  { id: "inicio", href: "/inicio", rotulo: "início", icone: <path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /> },
  { id: "comunidade", href: "/comunidade", rotulo: "comunidade", icone: <path d="M21 12a9 8 0 0 1-13 7l-5 1 1.5-4A8 8 0 1 1 21 12z" /> },
  { id: "descobrir", href: "/descobrir", rotulo: "explorar", icone: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></> },
  { id: "listas", href: "/listas", rotulo: "listas", icone: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /> },
  { id: "estantes", href: "/estantes", rotulo: "estantes", icone: <path d="M4 4v16M8 8v12M12 6v14M16 6l4 14" /> },
  { id: "juntos", href: "/juntos", rotulo: "juntos", icone: <path d="M12 6.5C10 5 7 4.5 3 4.5v14c4 0 7 .5 9 2 2-1.5 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.5v14" /> },
  { id: "jornada", href: "/numeros", rotulo: "jornada", icone: <path d="M4 19h16M6 15v-4m6 4V7m6 8V4" /> },
];

/**
 * Casca das telas principais do app.
 * - celular e tablet: altura da viewport com a barra solta embaixo;
 * - computador (lg+): menu fixo na lateral (largura em --lateral) e o conteúdo ocupando o resto da tela.
 */
export function AppShell({
  aba,
  children,
  className = "",
  style,
  menuCelular = true,
}: {
  aba: Aba;
  /** false: telas com botão fixo embaixo não mostram o menu inferior no celular */
  menuCelular?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={style}
      className={`min-h-dvh lg:flex lg:bg-creme lg:[--lateral:194px] ${
        menuCelular ? "[--altura-menu:calc(68px+env(safe-area-inset-bottom))] lg:[--altura-menu:0px]" : ""
      } ${className}`}
    >
      <ExigeConta />
      <TourApp />
      <VigiaNovidades />
      <VigiaGeneros />
      {/* menu do computador, na lateral: busca no topo, telas, novidades e o +; a conta fica no rodapé */}
      <aside className="hidden lg:sticky lg:top-0 lg:z-40 lg:flex lg:h-dvh lg:w-[var(--lateral)] lg:flex-none lg:flex-col lg:border-r lg:border-linha lg:bg-creme lg:px-4 lg:py-7 lg:text-ameixa">
        <Link href="/inicio" aria-label="the bookside · início" className="mb-7 block px-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark-bordo.png" alt="" width={118} height={27} className="h-auto w-[118px]" />
        </Link>
        <Link href="/buscar" data-tour="buscar" aria-label="Buscar livro, autor ou pessoa" className="mb-4 flex h-11 items-center gap-2.5 rounded-full border border-bege bg-creme-quente px-3.5 text-[13px] text-cinza hover:border-bordo">
          <IconeBusca tamanho={17} />
          buscar
        </Link>
        <nav aria-label="Principal" className="flex flex-col gap-0.5">
          {MENU_LATERAL.map((a) => {
            const on = a.id === (aba === "clubes" ? "juntos" : aba);
            return (
              <Link
                key={a.id}
                href={a.href}
                data-tour={`aba-${a.id}`}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-full px-3 font-sans text-[14px] transition-colors ${on ? "bg-creme-quente font-semibold text-bordo" : "text-cinza hover:text-ameixa"}`}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{a.icone}</svg>
                {a.rotulo}
              </Link>
            );
          })}
          <Link href="/novidades" data-tour="novidades" className="relative flex min-h-11 items-center gap-3 rounded-full px-3 font-sans text-[14px] text-cinza hover:text-ameixa">
            <svg aria-hidden width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" /></svg>
            novidades
            <SeloNovidades className="top-2 left-7" />
          </Link>
        </nav>
        <div className="mt-4 px-1"><BotaoMais lugar="lateral" /></div>
        <div className="mt-auto border-t border-linha pt-3"><MenuConta tamanho={32} abre="cima" rotulo="meu perfil" /></div>
      </aside>

      <main className="relative mx-auto flex min-h-dvh w-full max-w-[720px] flex-col bg-creme text-ameixa sm:border-x sm:border-linha lg:mx-0 lg:max-w-none lg:min-w-0 lg:flex-1 lg:border-x-0">
        <FaixaImportacao />
        <div className="flex flex-1 flex-col">{children}</div>
        {menuCelular ? (
          <>
            {/* respiro do tamanho do menu, para o fim da página não ficar escondido atrás dele */}
            <div aria-hidden className="h-[var(--altura-menu)] flex-none lg:hidden" />
            <div className="lg:hidden">
              <NavInferior ativa={aba} />
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}

export function IconeBusca({ tamanho = 21 }: { tamanho?: number }) {
  return <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5" /></svg>;
}

/** o sino: curtidas, comentários, seguidores e avisos dos clubes */
export function BotaoNovidades() {
  return (
    <Link href="/novidades" aria-label="Novidades" data-tour="novidades" className="relative grid size-11 place-items-center rounded-full hover:bg-papel">
      <SeloNovidades className="top-2 right-2" />
      <svg aria-hidden width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" /></svg>
    </Link>
  );
}

/**
 * Telas de formulário do app (avaliar, progresso, editar perfil…): no celular,
 * a coluna de sempre sem o menu inferior; no computador, o menu lateral e uma
 * coluna de até 720px no meio da tela.
 */
export function TelaApp({ aba, children }: { aba: Aba; children: ReactNode }) {
  return (
    <AppShell aba={aba} menuCelular={false}>
      <div className="flex flex-1 flex-col lg:bg-jornal lg:px-12 lg:py-8">
        <div className="flex flex-1 flex-col lg:w-full lg:mx-auto lg:max-w-[720px] lg:flex-none">{children}</div>
      </div>
    </AppShell>
  );
}
