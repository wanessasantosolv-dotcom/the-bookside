"use client";

import { useState } from "react";
import { CampoComMencoes } from "@/components/comunidade/Mencoes";
import { EscolhaDeSpoiler } from "@/components/Spoiler";

/** a caixa de comentar: uma linha em repouso; ao tocar, abre com o spoiler e o enviar na mesma caixa */
export function CaixaDeComentario({ id, texto, aoMudar, respondendo, enviando, spoiler, aoMarcarSpoiler, pagina, aoMudarPagina }: {
  id: string; texto: string; aoMudar: (v: string) => void; respondendo: boolean; enviando: boolean;
  spoiler: boolean; aoMarcarSpoiler: (v: boolean) => void; pagina: string; aoMudarPagina: (v: string) => void;
}) {
  const [tocada, setTocada] = useState(false);
  const aberta = tocada || !!texto || spoiler;
  return (
    <div onFocus={() => setTocada(true)} className={`flex min-w-0 flex-1 flex-wrap items-center border border-linha bg-creme-quente p-1 focus-within:border-bordo ${aberta ? "rounded-[24px]" : "rounded-[28px]"}`}>
      <div className={`flex min-w-0 ${aberta ? "basis-full" : "flex-1"}`}>
        <CampoComMencoes acima id={id} value={texto} onChange={aoMudar} maxLength={spoiler ? 990 : 1000} rows={1}
          placeholder={respondendo ? "escreva sua resposta…" : "escreva um comentário…"}
          className="block max-h-32 min-h-11 resize-none [field-sizing:content] bg-transparent px-4 py-3 text-[16px] leading-5 outline-none! placeholder:text-cinza" />
      </div>
      {aberta ? <div className="min-w-0 flex-1 pl-1"><EscolhaDeSpoiler ativo={spoiler} aoAtivar={aoMarcarSpoiler} pagina={pagina} aoMudarPagina={aoMudarPagina} /></div> : null}
      <button type="submit" disabled={enviando || !texto.trim() || (spoiler && !Number(pagina))} aria-label="enviar comentário" className="grid size-11 flex-none place-items-center rounded-full bg-bordo text-creme disabled:bg-linha/60 disabled:text-cinza">
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
      </button>
    </div>
  );
}
