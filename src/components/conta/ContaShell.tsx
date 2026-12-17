import Image from "next/image";
import { comDestaque } from "@/components/cadastro/titulo";
import { Voltar } from "@/components/Voltar";
import type { ReactNode } from "react";

/**
 * Moldura das telas de conta (criar conta, confirmar e-mail, esqueci a senha, nova senha):
 * folha creme, voltar no topo, título com uma palavra em destaque (*assim*) e o conteúdo.
 */
export function ContaShell({
  voltar,
  titulo,
  descricao,
  children,
  arte,
  arteDesktop,
  arteSrc,
  arteTamanho = 132,
}: {
  voltar: { href: string; rotulo: string };
  /** mantido por compatibilidade; o novo visual não usa o texto do painel lateral */
  eyebrow?: string;
  titulo: string;
  descricao: ReactNode;
  children: ReactNode;
  arte?: ReactNode;
  arteDesktop?: ReactNode;
  /** Uma única imagem para celular e desktop, com tamanhos próprios por layout. */
  arteSrc?: string;
  arteTamanho?: number;
}) {
  return (
    <div className="min-h-dvh bg-mesa lg:bg-creme">
      <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-creme px-6 pb-[max(28px,env(safe-area-inset-bottom))] lg:max-w-[1080px] lg:px-14 lg:pb-12">
        <header className="pt-[max(12px,env(safe-area-inset-top))] lg:pt-8">
          <Voltar padrao={voltar.href} rotulo={voltar.rotulo} className="-ml-2 flex size-11 items-center justify-center text-ameixa">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M15 5l-7 7 7 7" />
            </svg>
            <span className="sr-only">voltar para {voltar.rotulo}</span>
          </Voltar>
        </header>
        <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-center lg:gap-16">
        <div className="hidden lg:flex lg:flex-col lg:items-center lg:gap-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark-bordo.png" alt="bookside" className="h-auto w-52" />
          {arteSrc ? <Image src={arteSrc} alt="" width={300} height={300} unoptimized className="h-auto w-full max-w-[300px] object-contain" /> : arteDesktop ?? <Image src="/brand/gato-livros-coloridos.webp" alt="" width={768} height={702} unoptimized className="h-auto w-full max-w-[300px] object-contain" />}
        </div>
        <div>
        {arteSrc || arte ? <div className="flex justify-center pt-1 lg:hidden">{arteSrc ? <Image src={arteSrc} alt="" width={arteTamanho} height={arteTamanho} unoptimized className="h-auto object-contain" style={{ width: arteTamanho }} /> : arte}</div> : null}
        <section className="flex-1 pt-5">
          <h1 className="font-revista animate-subir !text-[32px] !leading-[1.15] text-ameixa lg:!text-[42px]">{comDestaque(titulo)}</h1>
          <p className="mt-2.5 animate-subir text-[14.5px] leading-[1.55] text-cinza [animation-delay:.12s]">{descricao}</p>
          <div className="animate-subir [animation-delay:.2s]">{children}</div>
        </section>
        </div>
        </div>
      </main>
    </div>
  );
}

export const campoConta =
  "h-[54px] w-full rounded-[14px] border border-linha bg-creme-quente px-4 text-[15px] text-ameixa outline-none placeholder:text-cinza/70 focus:border-bordo focus:ring-1 focus:ring-bordo";
export const rotuloConta = "mb-1.5 block text-[12px] font-bold text-ameixa";
