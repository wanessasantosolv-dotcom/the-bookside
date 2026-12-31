"use client";

import Link from "next/link";
import { DesenhoDoTipo, useIdentidade, type IdTipo } from "./Identidade";

/** o cartão que apresenta um tipo de desafio: o desenho, o nome e uma linha */
export function CartaoDoTipo({ id, nome, texto, href, aoTocar }: { id: IdTipo; nome: string; texto: string; href?: string; aoTocar?: () => void }) {
  const { classe, estilo } = useIdentidade(id);
  const visual = `${classe} flex h-full min-h-[172px] w-full flex-col items-start rounded-[26px] p-4 text-left transition-transform duration-150 active:scale-[.98] motion-reduce:transition-none`;
  const dentro = (
    <>
      <DesenhoDoTipo id={id} className="h-[68px] w-auto" />
      <b className="mt-auto pt-4 text-[17px] leading-tight font-semibold tracking-tight">{nome}</b>
      <span className="mt-1 text-[13px] leading-snug">{texto}</span>
    </>
  );
  return href ? <Link href={href} className={visual} style={estilo}>{dentro}</Link> : <button type="button" onClick={aoTocar} className={visual} style={estilo}>{dentro}</button>;
}
