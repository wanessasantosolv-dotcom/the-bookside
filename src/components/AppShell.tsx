import { FaixaImportacao } from "@/components/importacao/FaixaImportacao";
import { VigiaGeneros } from "@/components/VigiaGeneros";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { AlternarAparencia } from "@/components/Aparencia";
import { ExigeConta } from "@/components/ExigeConta";
import { NavInferior, type Aba } from "@/components/NavInferior";
import { TourApp } from "@/components/TourApp";
import { SeloNovidades, VigiaNovidades } from "@/components/social/AvisoNovidades";

/**
 * Casca das telas principais do app.
 * - celular e tablet: altura da viewport com a barra solta embaixo;
 * - computador (lg+): a tela inteira, com o mesmo menu de baixo solto no meio e a marca no alto
 *   (nas quatro telas do início, quem desenha o alto é o CabecalhoInicial).
 */
export function AppShell({
  aba,
  children,
  className = "",
  style,
  menuCelular = true,
  imersivo = false,
  faixaDoRelogio = false,
}: {
  aba: Aba;
  /** false: telas com botão fixo embaixo não mostram o menu inferior no celular */
  menuCelular?: boolean;
  /** Experiências em tela cheia têm navegação própria. */
  imersivo?: boolean;
  /** a faixa lisa atrás do relógio, nas telas que rolam texto por ali */
  faixaDoRelogio?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <ExigeConta><div
      style={style}
      className={`min-h-dvh lg:bg-creme lg:[--altura-menu:90px] lg:[--topo:76px] ${
        menuCelular ? "[--altura-menu:calc(72px+var(--menu-baixo))]" : ""
      } ${className}`}
    >
      {/* o conteúdo rola por baixo do relógio do celular: uma faixa lisa segura */}
      {!imersivo && (faixaDoRelogio || ["perfil", "comunidade", "descobrir", "listas"].includes(aba)) ? <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[15] h-[env(safe-area-inset-top)] bg-[var(--papel,var(--color-creme))] lg:hidden" /> : null}
      <TourApp />
      <VigiaNovidades />
      <VigiaGeneros />
      <main className="topo-seguro relative mx-auto flex min-h-dvh w-full max-w-[720px] flex-col bg-creme text-ameixa sm:border-x sm:border-linha lg:max-w-none lg:border-x-0">
        <FaixaImportacao />
        {!imersivo && <div data-marca-computador className="largura-app mx-auto hidden h-[76px] w-full max-w-[1120px] flex-none items-center px-8 lg:flex lg:justify-between">
          <Link href="/inicio" aria-label="the bookside · início">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/wordmark-bordo.png" alt="" width={128} height={29} className="h-auto w-[128px]" />
          </Link>
          <AlternarAparencia className="grid size-11 place-items-center rounded-full hover:bg-papel" />
        </div>}
        <div data-conteudo-app className="flex flex-1 flex-col">{children}</div>
        {/* respiro do tamanho do menu, para o fim da página não ficar escondido atrás dele */}
        {!imersivo && <div aria-hidden data-espaco-menu className={`h-[var(--altura-menu)] flex-none ${menuCelular ? "" : "hidden lg:block"}`} />}
      </main>
      {/* Fora do main (overflow-x: clip): o menu não acompanha o recorte nem a rolagem do conteúdo no Safari. */}
      {!imersivo && <NavInferior ativa={aba} menuCelular={menuCelular} />}
    </div></ExigeConta>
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
 * a coluna de sempre sem o menu inferior; no computador, o menu e uma
 * coluna de até 720px no meio da tela.
 */
export function TelaApp({ aba, children }: { aba: Aba; children: ReactNode }) {
  return (
    <AppShell aba={aba} menuCelular={false}>
      <div className="largura-app flex flex-1 flex-col lg:bg-jornal lg:px-12 lg:py-8">
        <div className="flex flex-1 flex-col lg:w-full lg:mx-0 lg:max-w-[720px] lg:flex-none">{children}</div>
      </div>
    </AppShell>
  );
}

