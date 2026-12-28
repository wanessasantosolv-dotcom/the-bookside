"use client";

import { useState } from "react";
import type { Perfil } from "@/lib/perfil-store";

export function CitacaoManual({ atual, onSalvar }: { atual?: Perfil["citacaoPerfil"]; onSalvar: (c: NonNullable<Perfil["citacaoPerfil"]>) => void }) {
  const [texto, setTexto] = useState(atual?.texto ?? "");
  const [autor, setAutor] = useState(atual?.autor ?? "");
  const [livro, setLivro] = useState(atual?.livro ?? "");
  return <details open={!!atual} className="mt-3 rounded-2xl border border-linha bg-creme-quente p-3 text-ameixa">
    <summary className="cursor-pointer text-[15px] font-semibold text-bordo">{atual ? "editar a citação escolhida" : "+ escrever uma citação"}</summary>
    <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); if (texto.trim()) onSalvar({ texto: texto.trim(), autor: autor.trim() || undefined, livro: livro.trim() || undefined }); }}>
      <label className="grid gap-1 text-xs font-semibold">Citação<textarea required maxLength={300} rows={3} value={texto} onChange={e => setTexto(e.target.value)} className="rounded-xl border border-campo bg-creme p-3 text-base" placeholder="Escreva seu trecho favorito" /></label>
      <label className="grid gap-1 text-xs font-semibold">Autor (opcional)<input maxLength={100} value={autor} onChange={e => setAutor(e.target.value)} className="h-11 rounded-xl border border-campo bg-creme px-3 text-base" /></label>
      <label className="grid gap-1 text-xs font-semibold">Livro (opcional)<input maxLength={150} value={livro} onChange={e => setLivro(e.target.value)} className="h-11 rounded-xl border border-campo bg-creme px-3 text-base" /></label>
      <button type="submit" disabled={!texto.trim()} className="min-h-11 rounded-full bg-bordo px-4 text-sm font-semibold text-creme disabled:opacity-40">{atual ? "salvar alterações" : "usar esta citação"}</button>
    </form>
  </details>;
}
