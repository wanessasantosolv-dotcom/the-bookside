"use client";

import { TONS_DE_LISTA } from "@/lib/cores-de-lista";

/** bolinhas de cor para escolher o tom da lista */
export function EscolhaDeCor({ valor, onMudar }: { valor?: string; onMudar: (tom: string) => void }) {
  return (
    <div role="radiogroup" aria-label="cor da lista" className="flex flex-wrap gap-2.5">
      {TONS_DE_LISTA.map((t) => {
        const ativo = valor === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={ativo}
            aria-label={t.nome}
            onClick={() => onMudar(t.id)}
            className={`grid size-11 place-items-center rounded-full border-2 transition-transform active:scale-90 ${ativo ? "border-bordo" : "border-transparent"}`}
          >
            <span className="grid size-8 place-items-center rounded-full text-[15px] font-bold text-white" style={{ background: t.cor }}>{ativo ? "✓" : ""}</span>
          </button>
        );
      })}
    </div>
  );
}
