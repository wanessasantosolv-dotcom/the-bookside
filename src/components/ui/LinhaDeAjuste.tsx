"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import lavado from "@/components/ui/Lavado.module.css";

export type CorDoAjuste = "rosa" | "amarelo" | "azul" | "verde" | "laranja";

/** o desenho do ajuste num quadradinho de cor lavada */
export function IconeDoAjuste({ d, cor }: { d: string; cor: CorDoAjuste }) {
  return <span aria-hidden className={`${lavado[cor]} grid size-10 flex-none place-items-center rounded-xl`}><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg></span>;
}

/** uma linha de ajuste, igual na conta e no clube: o desenho, o nome, como está agora e a seta */
export function LinhaDeAjuste({ d, cor, nome, href, aoTocar, painel = false, ativo = false, children }: { d: string; cor: CorDoAjuste; nome: string; href?: string; aoTocar?: () => void; /** abre um painel na mesma tela */ painel?: boolean; ativo?: boolean; children?: ReactNode }) {
  const dentro = <>
    <IconeDoAjuste d={d} cor={cor} />
    <span className="min-w-0 text-[15px] font-semibold text-texto-post">{nome}</span>
    <span className="ml-auto flex min-w-0 flex-none items-center gap-2 text-[13px] text-cinza">{children}<svg aria-hidden className="size-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg></span>
  </>;
  const classe = `flex min-h-16 w-full items-center gap-4 text-left ${ativo ? "lg:rounded-2xl lg:bg-papel" : ""} lg:-mx-3 lg:w-[calc(100%+24px)] lg:px-3`;
  return href ? <Link href={href} aria-current={ativo ? "page" : undefined} className={classe}>{dentro}</Link> : <button type="button" aria-haspopup={painel ? "dialog" : undefined} onClick={aoTocar} className={classe}>{dentro}</button>;
}

/** liga e desliga, com o mesmo desenho das linhas de ajuste */
export function Chavinha({ ligado, aoMudar, nome, dica, d, cor, desabilitado }: { ligado: boolean; aoMudar: (v: boolean) => void; nome: string; dica?: string; d?: string; cor?: CorDoAjuste; desabilitado?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} disabled={desabilitado} onClick={() => aoMudar(!ligado)} className="flex min-h-16 w-full items-center gap-4 py-2 text-left disabled:opacity-60">
      {d && cor ? <IconeDoAjuste d={d} cor={cor} /> : null}
      <span className="min-w-0 flex-1"><span className="block text-[15px] leading-tight font-semibold text-texto-post">{nome}</span>{dica ? <span className="mt-0.5 block text-[13px] leading-snug text-cinza">{dica}</span> : null}</span>
      <span aria-hidden className={`relative h-7 w-12 flex-none rounded-full transition-colors ${ligado ? "bg-bordo" : "bg-ameixa/15"}`}><span className={`absolute top-1 size-5 rounded-full bg-creme-quente transition-[left] ${ligado ? "left-6" : "left-1"}`} /></span>
    </button>
  );
}
