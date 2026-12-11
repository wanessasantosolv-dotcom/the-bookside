"use client";

import { CORES_ESCOLHA, type CorEscolhida } from "@/lib/identidade";

/** as cinco cores do clube, em bolinhas */
export function EscolherCor({ valor, aoMudar }: { valor: CorEscolhida; aoMudar: (c: CorEscolhida) => void }) {
  return (
    <div role="radiogroup" aria-label="Cor do clube" className="flex justify-between gap-2">
      {CORES_ESCOLHA.map((c) => {
        const on = c.id === valor;
        return (
          <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => aoMudar(c.id)} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span aria-hidden className="grid size-12 place-items-center rounded-full border-2" style={{ background: c.clara, borderColor: on ? c.forte : "transparent" }}>
              <span className="size-5 rounded-full" style={{ background: c.forte }} />
            </span>
            <span className={`text-[12px] ${on ? "font-semibold text-ameixa" : "text-cinza"}`}>{c.nome}</span>
          </button>
        );
      })}
    </div>
  );
}
