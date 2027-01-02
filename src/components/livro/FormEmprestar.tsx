"use client";

import { useState } from "react";

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** para quem foi o livro; o dia é o de hoje */
export function FormEmprestar({ aoEmprestar, aoCancelar }: { aoEmprestar: (e: { para: string; em: string }) => void; aoCancelar: () => void }) {
  const [nome, setNome] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); const para = nome.trim(); if (para) aoEmprestar({ para, em: hoje() }); }}>
      <input autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="para quem?" maxLength={60} aria-label="para quem você emprestou" className="h-12 w-full min-w-0 rounded-full bg-papel px-5 text-[16px] text-ameixa outline-none" />
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={!nome.trim()} className="min-h-12 flex-1 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50">emprestei</button>
        <button type="button" onClick={aoCancelar} className="min-h-12 rounded-full px-5 text-[15px] font-semibold text-cinza">cancelar</button>
      </div>
    </form>
  );
}
