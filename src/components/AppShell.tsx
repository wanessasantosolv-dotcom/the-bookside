import { FaixaImportacao } from "@/components/importacao/FaixaImportacao";
import { AvisoReviewDoClube } from "@/components/livro/AvisoReviewDoClube";
import { AvisoFichaDoClube } from "@/components/clube/AvisoFicha";
import { VigiaGeneros } from "@/components/VigiaGeneros";
import Link from "next/link";
import { BotaoMais } from "@/components/BotaoMais";
import type { CSSProperties, ReactNode } from "react";
import { ExigeConta } from "@/components/ExigeConta";
import { abas, NavInferior, type Aba } from "@/components/NavInferior";
import { TourApp } from "@/components/TourApp";
import { PontoNovidades, VigiaNovidades } from "@/components/social/AvisoNovidades";

/**
 * Casca das telas principais do app.
 * - celular e tablet: altura da viewport com menu inferior;
 * - computador (lg+): menu fixo na lateral e o conteúdo ocupando o resto da tela.
 */
export function AppShell({
  aba,
  children,
  className = "",
  style,
  menuCelular = true,
  mostrarMais = true,
}: {
  aba: Aba;
  /** false: telas com botão fixo embaixo não mostram o menu inferior no celular */
  menuCelular?: boolean;
  mostrarMais?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={style}
      className={`min-h-dvh lg:flex lg:bg-jornal ${
        menuCelular ? "[--altura-menu:calc(52px+max(10px,env(safe-area-inset-bottom)))] lg:[--altura-menu:0px]" : ""
      } ${className}`}
    >
      <ExigeConta />
      <TourApp />
      <VigiaNovidades />
      <VigiaGeneros />
      {/* menu lateral institucional integrado, independente dos temas pessoais */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:w-[194px] lg:flex-none lg:border-r lg:border-linha lg:bg-creme lg:px-4 lg:py-8">
        <Link href="/inicio" aria-label="the bookside · início" className="mb-8 block px-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark-bordo.png" alt="" width={150} height={34} className="h-auto w-[150px]" />
        </Link>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          {abas.map((a) => {
            const on = a.id === aba;
            return (
              <Link
                key={a.id}
                href={a.href}
                data-tour={`aba-${a.id}`}
                aria-current={on ? "page" : undefined}
                className={`relative flex min-h-11 items-center gap-3 rounded-md px-3 font-texto text-[14px] capitalize transition-colors ${on ? "bg-creme-quente font-semibold text-bordo" : "text-cinza hover:bg-papel hover:text-ameixa"}`}
              >
                {/* indicador discreto da página ativa */}
                <span aria-hidden className={`absolute left-0 h-[18px] w-[2px] rounded-full ${on ? "bg-bordo" : "bg-transparent"}`} />
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{a.icone}</svg>
                <span className="relative">
                  {a.rotulo}
                  {a.id === "inicio" ? <PontoNovidades className="-top-0.5 -right-3" /> : null}
                </span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="relative mx-auto flex min-h-dvh w-full max-w-[720px] flex-col bg-creme text-ameixa sm:border-x sm:border-linha lg:mx-0 lg:max-w-none lg:min-w-0 lg:flex-1 lg:border-x-0">
        <FaixaImportacao />
        <AvisoFichaDoClube />
        <AvisoReviewDoClube />
        <div className="flex flex-1 flex-col">{children}</div>
        {menuCelular ? (
          <>
            {/* respiro do tamanho do menu, para o fim da página não ficar escondido atrás dele */}
            <div aria-hidden className="h-[var(--altura-menu)] flex-none lg:hidden" />
            <div className="lg:hidden">
              <NavInferior ativa={aba} />
            </div>
            {mostrarMais ? <BotaoMais /> : null}
          </>
        ) : null}
      </main>
    </div>
  );
}

/**
 * Telas de formulário do app (avaliar, progresso, editar perfil…): no celular,
 * a coluna de sempre sem o menu inferior; no computador, menu lateral e uma
 * coluna de até 720px alinhada à esquerda, como as outras telas do app.
 */
export function TelaApp({ aba, children }: { aba: Aba; children: ReactNode }) {
  return (
    <AppShell aba={aba} menuCelular={false}>
      <div className="flex flex-1 flex-col lg:bg-jornal lg:px-12 lg:py-8">
        <div className="flex flex-1 flex-col lg:w-full lg:max-w-[720px] lg:flex-none">{children}</div>
      </div>
    </AppShell>
  );
}
