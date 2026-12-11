"use client";

import { SeloDoTema } from "@/components/clube/SeloDoTema";
import { estampaDo, OPCOES } from "@/lib/clube-artes";
import type { Opcao } from "@/lib/identidade";

const cartao = (on: boolean) => `min-w-0 rounded-2xl border bg-creme-quente p-1.5 ${on ? "border-bordo ring-1 ring-bordo" : "border-linha"}`;

/** as três estampas do tema */
export function EscolherEstampa({ tema, valor = 1, aoMudar }: { tema?: string; valor?: Opcao; aoMudar: (n: Opcao) => void }) {
  return (
    <div role="group" aria-label="Estampa do clube" className="grid grid-cols-3 gap-2">
      {OPCOES.map((n) => (
        <button key={n} type="button" aria-label={`Estampa ${n}`} aria-pressed={valor === n} onClick={() => aoMudar(n)} className={cartao(valor === n)}>
          <span aria-hidden className="block h-16 rounded-xl bg-[length:130px] bg-center" style={{ backgroundImage: `url(${estampaDo(tema, n)})` }} />
        </button>
      ))}
    </div>
  );
}

/** os três selos do tema, já com o nome do clube; `valor` vazio quando o clube usa foto */
export function EscolherSelo({ tema, nome, sigla, valor, aoMudar }: { tema?: string; nome: string; sigla?: string; valor?: Opcao; aoMudar: (n: Opcao) => void }) {
  return (
    <div role="group" aria-label="Selo do clube" className="grid grid-cols-3 gap-2">
      {OPCOES.map((n) => (
        <button key={n} type="button" aria-label={`Selo ${n}`} aria-pressed={valor === n} onClick={() => aoMudar(n)} className={cartao(valor === n)}>
          <SeloDoTema tema={tema} n={n} nome={nome} sigla={sigla} tamanho={88} className="mx-auto block h-auto max-w-full" />
        </button>
      ))}
    </div>
  );
}
