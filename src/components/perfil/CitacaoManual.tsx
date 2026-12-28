"use client";

import { useState } from "react";
import type { Perfil } from "@/lib/perfil-store";

const campo = "w-full rounded-[14px] border border-campo bg-creme px-3 text-[15px] text-ameixa placeholder:text-cinza/70";

/** escrever uma citação sua, ou ajustar a que já está escolhida */
export function CitacaoManual({ atual, onSalvar }: { atual?: Perfil["citacaoPerfil"]; onSalvar: (c: NonNullable<Perfil["citacaoPerfil"]>) => void }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState(atual?.texto ?? "");
  const [autor, setAutor] = useState(atual?.autor ?? "");
  const [livro, setLivro] = useState(atual?.livro ?? "");
  if (!aberto) {
    return <button type="button" onClick={() => setAberto(true)} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-bordo text-[15px] font-semibold text-bordo">{atual ? "editar o texto" : "+ escrever uma citação"}</button>;
  }
  return (
    <form className="mt-3 grid gap-3 rounded-[20px] border border-linha bg-creme p-4" onSubmit={(e) => { e.preventDefault(); if (texto.trim()) onSalvar({ texto: texto.trim(), autor: autor.trim() || undefined, livro: livro.trim() || undefined }); }}>
      <label className="grid gap-1.5 text-[13px] font-semibold text-ameixa">
        citação
        <textarea required autoFocus maxLength={300} rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} className={`${campo} py-3 font-revista text-[17px] leading-snug italic`} placeholder="a frase que você quer guardar" />
        <span className="text-right text-[11px] font-normal text-cinza tabular-nums">{texto.length}/300</span>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-[13px] font-semibold text-ameixa">autor<input maxLength={100} value={autor} onChange={(e) => setAutor(e.target.value)} className={`${campo} h-11`} placeholder="opcional" /></label>
        <label className="grid gap-1.5 text-[13px] font-semibold text-ameixa">livro<input maxLength={150} value={livro} onChange={(e) => setLivro(e.target.value)} className={`${campo} h-11`} placeholder="opcional" /></label>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setAberto(false)} className="min-h-11 rounded-full px-4 text-[14px] font-semibold text-cinza">cancelar</button>
        <button type="submit" disabled={!texto.trim()} className="min-h-11 flex-1 rounded-full bg-bordo px-4 text-[14px] font-semibold text-creme disabled:opacity-40">{atual ? "salvar alterações" : "usar esta citação"}</button>
      </div>
    </form>
  );
}
