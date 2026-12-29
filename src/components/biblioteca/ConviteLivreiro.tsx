"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const ATALHOS = [
  { nome: "chorar", pedido: "um livro para chorar" },
  { nome: "rir", pedido: "um livro para rir" },
  { nome: "romance", pedido: "um romance" },
  { nome: "suspense", pedido: "um suspense" },
  { nome: "fantasia", pedido: "uma fantasia" },
  { nome: "terror", pedido: "um livro de terror" },
  { nome: "curtinho", pedido: "um livro curtinho" },
];

/** O livreiro no explorar: escrever o pedido, ou tocar num atalho. */
export function ConviteLivreiro() {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const pedir = (p: string) => router.push(p ? `/descobrir/biblioteca?pedido=${encodeURIComponent(p)}` : "/descobrir/biblioteca");
  return (
    <section aria-label="Pergunte ao livreiro" className="min-w-0 rounded-[22px] bg-papel p-3.5 lg:mb-11 lg:flex lg:flex-col lg:justify-center lg:rounded-3xl lg:p-8">
      <div className="flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/biblioteca/v2/rostinho.webp" alt="" className="size-9 flex-none rounded-full lg:size-12" />
        <h2 className="text-[16px] font-bold text-ameixa lg:text-[20px]">o que vai ser hoje?</h2>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); pedir(texto.trim()); }} className="mt-3 flex items-center gap-2 rounded-full bg-creme lg:mt-5 p-1.5 pl-4">
        <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={300} placeholder="escreva aqui…" aria-label="Seu pedido ao livreiro" className="min-w-0 flex-1 bg-transparent text-[16px] text-ameixa outline-none placeholder:text-cinza" />
        <button type="submit" aria-label="Perguntar ao livreiro" className="grid size-10 flex-none place-items-center rounded-full bg-[#711427] text-[18px] font-bold text-[#fbf8f2]">→</button>
      </form>
      <div className="mt-2.5 flex flex-wrap gap-2 lg:mt-4">
        {ATALHOS.map((a) => (
          <button key={a.nome} type="button" onClick={() => pedir(a.pedido)} className="min-h-9 rounded-full border border-linha bg-creme px-3.5 text-[13px] font-semibold text-bordo transition-transform active:scale-95">{a.nome}</button>
        ))}
      </div>
    </section>
  );
}
