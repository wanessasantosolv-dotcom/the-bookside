"use client";

import type { Jeito } from "@/components/clube/Contexto";

const opcoes: { id: Jeito; nome: string; texto: string }[] = [
  { id: "votacao", nome: "Votação", texto: "Todo mundo sugere e vota. Quem organiza fecha a votação." },
  { id: "moderacao", nome: "Quem organiza escolhe", texto: "Todo mundo sugere. Quem organiza decide a próxima leitura." },
  { id: "sorteio", nome: "Sorteio", texto: "Todo mundo sugere. A roleta escolhe entre as sugestões." },
];

export function EscolherJeito({ valor, aoMudar }: { valor: Jeito; aoMudar: (j: Jeito) => void }) {
  return (
    <div role="radiogroup" aria-label="Como o clube escolhe o próximo livro" className="space-y-2">
      {opcoes.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={valor === o.id}
          onClick={() => aoMudar(o.id)}
          className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left ${valor === o.id ? "border-bordo bg-rosa-fundo/50" : "border-linha bg-creme-quente"}`}
        >
          <span aria-hidden className={`mt-0.5 grid size-5 flex-none place-items-center rounded-full border-2 ${valor === o.id ? "border-bordo" : "border-cinza/50"}`}>
            {valor === o.id ? <span className="size-2.5 rounded-full bg-bordo" /> : null}
          </span>
          <span>
            <span className="block text-[15px] font-semibold text-tinta">{o.nome}</span>
            <span className="mt-0.5 block text-[13px] leading-relaxed text-cinza">{o.texto}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
