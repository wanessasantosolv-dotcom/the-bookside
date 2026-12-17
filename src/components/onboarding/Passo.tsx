import { comDestaque } from "@/components/cadastro/titulo";
import { ArteDoPasso, type TipoArte } from "./ArteDoPasso";
import { Voltar } from "@/components/Voltar";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

type Props = {
  voltar: { href: string; rotulo: string };
  /** número do passo. Sem número, a barra some. */
  passo?: number;
  totalPassos?: number;
  /** mantidos por compatibilidade com as telas antigas (o novo visual não mostra) */
  rotuloTopo?: string;
  eyebrow?: string;
  frase?: string;
  /** texto simples aceita *destaque*; ou qualquer elemento */
  titulo: ReactNode;
  descricao?: ReactNode;
  children?: ReactNode;
  rodape?: ReactNode;
  /** cor de fundo da tela (o passo do tema pinta a tela com o tema escolhido) */
  fundo?: string;
  faixa?: string;
  escuro?: boolean;
  /** "pular" no canto de cima: para onde ir */
  pular?: string;
  /** arte opcional entre o topo e o título */
  arte?: ReactNode;
  /** faixa colorida e animada no topo do passo */
  tipoArte?: TipoArte;
};

/** Estrutura comum das telas do cadastro: voltar, barra de passos, título, conteúdo e botão fixo embaixo. */
export function Passo({ voltar, passo, totalPassos = 6, titulo, descricao, children, rodape, fundo, faixa, escuro, pular, arte, tipoArte }: Props) {
  const estilo = { "--fundo": fundo ?? "var(--color-creme)" } as CSSProperties;
  const texto = escuro ? "text-[#E8DCCB]" : "text-ameixa";
  const suave = escuro ? "text-[#C9B8A8]" : "text-cinza";
  return (
    <div style={estilo} className="min-h-dvh bg-mesa lg:bg-[var(--fundo)]">
      <main style={estilo} className={`relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[var(--fundo)] transition-colors duration-300 lg:max-w-[650px] lg:px-8 lg:py-5 ${texto}`}>
        {faixa ? <div aria-hidden className="absolute inset-x-0 top-0 z-10 h-[5px]" style={{ background: faixa }} /> : null}
        <header className="sticky top-0 z-20 flex items-center gap-3 bg-[var(--fundo)] px-5 pt-[max(12px,env(safe-area-inset-top))] pb-2 lg:pt-2">
          <Voltar padrao={voltar.href} rotulo={voltar.rotulo} className="-ml-2.5 flex size-11 flex-none items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M15 5l-7 7 7 7" />
            </svg>
            <span className="sr-only">voltar para {voltar.rotulo}</span>
          </Voltar>
          {passo ? (
            <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={totalPassos} aria-valuenow={passo} aria-label={`passo ${passo} de ${totalPassos}`}>
              {Array.from({ length: totalPassos }, (_, i) => (
                <i key={i} className={`h-1 flex-1 rounded-full ${i < passo ? "bg-bordo" : "bg-linha"}`} />
              ))}
            </div>
          ) : (
            <span className="flex-1" />
          )}
          {pular ? (
            <Link href={pular} className={`flex h-11 flex-none items-center text-[13px] font-bold ${suave}`}>
              pular
            </Link>
          ) : (
            <span className="w-11 flex-none" />
          )}
        </header>

        <div className="animate-subir px-5 pt-4 lg:px-6 lg:pt-5">
          {tipoArte ? <ArteDoPasso tipo={tipoArte} /> : null}
          {arte ? <div className="mb-4 flex justify-center">{arte}</div> : null}
          <h1 className={`font-revista !text-[28px] !leading-[1.15] lg:!text-[36px] ${escuro ? "text-[#F6E7D8]" : "text-ameixa"}`}>{comDestaque(titulo)}</h1>
          {descricao ? <p className={`mt-2 text-[14px] leading-[1.5] ${suave}`}>{descricao}</p> : null}
        </div>

        <div className="flex-1 animate-subir px-5 pt-5 pb-5 lg:px-6 [animation-delay:.1s]">{children}</div>

        {rodape ? (
          <footer className="sticky bottom-0 z-10 lg:mx-auto lg:w-full bg-[var(--fundo)] border-t border-linha/60 px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] lg:px-6">{rodape}</footer>
        ) : null}
      </main>
    </div>
  );
}
