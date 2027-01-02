"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { LeitorDeCodigo } from "@/components/busca/LeitorDeCodigo";
import { Titulo } from "@/components/ui/Titulo";
import { nomeDePessoa } from "@/components/numeros/jornada/Pecas";
import { tituloLimpo } from "@/lib/titulo-limpo";

/*
 * As peças de procurar livro, iguais no app todo: o campo, os atalhos, as capas com + e a
 * linha do resultado. Quem usa decide só o que acontece ao escolher.
 */

export type LivroDaPeca = { id: string; titulo: string; autor: string; capa?: string; cor?: string };

const papel = "bg-papel [[data-modo=escuro]_&]:bg-white/10";
const Icone = ({ d, className = "size-5" }: { d: string; className?: string }) => <svg aria-hidden viewBox="0 0 24 24" className={`${className} flex-none`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const LUPA = "M11 17.500a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM16 16l4.500 4.500";
const CODIGO = "M4 8V5.500A1.500 1.500 0 0 1 5.500 4H8M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16M8 9v6M12 9v6M16 9v6";
const CAMERA = "M4 8.500h3.500L9 6h6l1.500 2.500H20V19H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z";
const LAPIS = "M4 20h4L19 9l-4-4L4 16zM13 7l4 4";

export function CampoDeBusca({ valor, aoMudar, rotulo, placeholder = "título ou autoria", autoFocus = false, codigo = false, id, className = "" }: {
  valor: string;
  aoMudar: (v: string) => void;
  rotulo: string;
  placeholder?: string;
  autoFocus?: boolean;
  /** o leitor de código de barras dentro do campo, para as telas sem os atalhos */
  codigo?: boolean;
  id?: string;
  className?: string;
}) {
  return (
    <div className={`flex h-[52px] items-center gap-3 rounded-full pr-1.5 pl-[18px] text-texto-post focus-within:outline-2 focus-within:outline-current/40 ${papel} ${className}`}>
      <span className="text-cinza"><Icone d={LUPA} className="size-[18px]" /></span>
      <input id={id} type="search" autoFocus={autoFocus} autoComplete="off" enterKeyHint="search" value={valor} onChange={(e) => aoMudar(e.target.value)} placeholder={placeholder} aria-label={rotulo} className="h-full min-w-0 flex-1 bg-transparent !text-[16px] !outline-none placeholder:text-cinza [&::-webkit-search-cancel-button]:hidden" />
      {valor ? <button type="button" aria-label="limpar a busca" onClick={() => aoMudar("")} className="grid size-10 flex-none place-items-center rounded-full text-cinza"><Icone d="M7 7l10 10M17 7L7 17" className="size-[18px]" /></button>
        : codigo ? <LeitorDeCodigo aoLer={aoMudar} className="grid size-10 flex-none place-items-center rounded-full bg-[#fbe3a6] text-[#4a0d1c]"><Icone d={CODIGO} /></LeitorDeCodigo> : null}
    </div>
  );
}

/** as outras formas de achar um livro, sem digitar */
export function AtalhosDeLivro({ aoLer, volta, className = "" }: { aoLer: (isbn: string) => void; volta: string; className?: string }) {
  const peca = `grid content-between gap-3 rounded-[20px] p-3 text-left text-[13px] leading-tight font-semibold text-texto-post transition-transform active:scale-[.98] motion-reduce:transition-none ${papel}`;
  const icone = "text-[#8a5a12] [[data-modo=escuro]_&]:text-[#f8dc94]";
  return (
    <div className={`grid grid-cols-3 gap-2 ${className}`}>
      <LeitorDeCodigo aoLer={aoLer} className={peca}><span className={icone}><Icone d={CODIGO} /></span>código de barras</LeitorDeCodigo>
      <Link href="/estantes/importar?foto=1" className={peca}><span className={icone}><Icone d={CAMERA} /></span>foto da estante</Link>
      <Link href={`/livro/novo?volta=${encodeURIComponent(volta)}`} className={peca}><span className={icone}><Icone d={LAPIS} /></span>cadastrar na mão</Link>
    </div>
  );
}

/** o + que vira ✓ */
export function Marca({ on, sobreCapa = false, ocupado = false }: { on: boolean; sobreCapa?: boolean; ocupado?: boolean }) {
  return (
    <span aria-hidden className={`grid flex-none place-items-center rounded-full transition-colors ${sobreCapa ? "size-8 shadow-[0_4px_10px_-3px_rgba(0,0,0,.5)]" : "size-10"} ${on ? "bg-[#fbe3a6] text-[#4a0d1c]" : sobreCapa ? "bg-[#fffaf2] text-[#2a1f22]" : `${papel} text-texto-post`} ${ocupado ? "animate-pulse" : ""}`}>
      <Icone d={on ? "M6 12.500l4 4 8-9" : "M12 5.500v13M5.500 12h13"} className={sobreCapa ? "size-4" : "size-[18px]"} />
    </span>
  );
}

/** uma fileira de capas para escolher com um toque */
export function FaixaDeCapas<T extends LivroDaPeca>({ titulo, detalhe, livros, aoEscolher, marcado, href, className = "mt-7" }: {
  titulo: ReactNode;
  detalhe?: ReactNode;
  livros: T[];
  aoEscolher?: (l: T) => void;
  marcado?: (l: T) => boolean;
  /** sem ação de escolher, a capa abre o livro */
  href?: (l: T) => string;
  className?: string;
}) {
  if (!livros.length) return null;
  return (
    <section className={`min-w-0 ${className}`}>
      <div className="mb-3 flex items-baseline justify-between gap-3"><Titulo>{titulo}</Titulo>{detalhe ? <span className="text-[13px] text-cinza">{detalhe}</span> : null}</div>
      <ul className="-mx-6 flex gap-3 overflow-x-auto px-6 pb-2 [scrollbar-width:none] lg:mx-0 lg:px-0">
        {livros.map((l) => {
          const on = marcado?.(l) ?? false;
          const capa = <CapaAuto livro={l} cor={l.cor} className="w-full !rounded-lg [&>span:last-child]:text-[11px]" />;
          return (
            <li key={l.id} className="w-[96px] flex-none lg:w-[112px]">
              {aoEscolher
                ? <button type="button" aria-pressed={on} aria-label={`${on ? "já escolhido: " : "escolher "}${tituloLimpo(l.titulo)}`} disabled={on} onClick={() => aoEscolher(l)} className="relative block w-full rounded-lg transition-transform active:scale-[.97] motion-reduce:transition-none">{capa}<span className="absolute right-1.5 bottom-1.5"><Marca on={on} sobreCapa /></span></button>
                : <Link href={href!(l)} aria-label={tituloLimpo(l.titulo)} className="block rounded-lg transition-transform active:scale-[.97] motion-reduce:transition-none">{capa}</Link>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** um resultado: a capa, o que identifica a edição e, no canto, a ação */
export function LinhaDeLivro({ livro, detalhe, destaque, href, aoEscolher, marcado = false, ocupado = false, desligado = false, acao = "seta", children }: {
  livro: LivroDaPeca;
  detalhe?: ReactNode;
  /** uma segunda informação que pede atenção */
  destaque?: ReactNode;
  /** com endereço, o livro abre e o + fica separado; sem ele, a linha toda escolhe */
  href?: string;
  aoEscolher?: () => void;
  marcado?: boolean;
  ocupado?: boolean;
  desligado?: boolean;
  acao?: "seta" | "mais";
  children?: ReactNode;
}) {
  const miolo = (
    <>
      <CapaAuto livro={livro} cor={livro.cor} className="w-[58px] flex-none !rounded-md [&>span:last-child]:hidden" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 block text-[15.5px] leading-[1.22] font-semibold tracking-[-.015em] text-texto-post">{tituloLimpo(livro.titulo)}</span>
        {livro.autor ? <span className="mt-1 block truncate text-[13px] text-cinza">{nomeDePessoa(livro.autor)}</span> : null}
        {detalhe ? <span className="mt-0.5 block text-[12px] text-cinza">{detalhe}</span> : null}
        {destaque ? <span className="mt-1 block text-[12px] font-semibold text-texto-post">{destaque}</span> : null}
      </span>
    </>
  );
  const ponta = acao === "mais" ? <Marca on={marcado} ocupado={ocupado} /> : <span className="text-cinza"><Icone d="M9.500 6l6 6-6 6" /></span>;
  const linha = "flex min-w-0 flex-1 items-center gap-4 py-2.5 text-left disabled:opacity-60";
  return (
    <li>
      <div className="flex items-center gap-3">
        {href ? <Link href={href} className={linha}>{miolo}{aoEscolher ? null : ponta}</Link> : <button type="button" disabled={desligado} aria-pressed={acao === "mais" ? marcado : undefined} onClick={aoEscolher} className={linha}>{miolo}{ponta}</button>}
        {href && aoEscolher ? <button type="button" disabled={marcado || desligado} aria-label={`${marcado ? "já guardado: " : "guardar "}${tituloLimpo(livro.titulo)}`} onClick={aoEscolher} className="-mr-0.5 flex-none rounded-full p-0.5">{ponta}</button> : null}
      </div>
      {children}
    </li>
  );
}
