"use client";

import type { Jeito, ModoEncontro } from "@/components/clube/Contexto";

type Opcao<T> = { id: T; nome: string; texto: string };

const JEITOS: Opcao<Jeito>[] = [
  { id: "votacao", nome: "Votação", texto: "Todo mundo sugere e vota. Quem organiza fecha a votação." },
  { id: "moderacao", nome: "Quem organiza escolhe", texto: "Todo mundo sugere. Quem organiza decide a próxima leitura." },
  { id: "sorteio", nome: "Sorteio", texto: "Todo mundo sugere. A roleta escolhe entre as sugestões." },
  { id: "rodizio", nome: "Uma pessoa por vez", texto: "Cada um escolhe o livro na sua vez, numa ordem que vocês combinam. Dá para ver os próximos." },
];

const ENCONTROS: Opcao<ModoEncontro>[] = [
  { id: "as_vezes", nome: "Às vezes", texto: "Dá para marcar um encontro quando quiserem, sem cobrança." },
  { id: "sempre", nome: "Sempre", texto: "O encontro é uma fase de cada leitura." },
  { id: "nunca", nome: "Não, só lemos juntos", texto: "Nada de encontro no clube; a conversa acontece aqui." },
];

function Opcoes<T extends string>({ rotulo, opcoes, valor, aoMudar }: { rotulo: string; opcoes: Opcao<T>[]; valor: T; aoMudar: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="space-y-2">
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

type Props<T> = { valor: T; aoMudar: (v: T) => void };
export const EscolherJeito = (p: Props<Jeito>) => <Opcoes rotulo="Como o clube escolhe o próximo livro" opcoes={JEITOS} {...p} />;
export const EscolherEncontros = (p: Props<ModoEncontro>) => <Opcoes rotulo="O clube se encontra?" opcoes={ENCONTROS} {...p} />;
