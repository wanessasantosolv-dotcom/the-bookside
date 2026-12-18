"use client";

import { TEMAS_APP } from "@/lib/temas";

/** A mesma coleção e a mesma apresentação nos perfis e nos clubes. */
export function SeletorDeTema({ valor, escuro, aoMudar, rotulo }: { valor?: string; escuro: boolean; aoMudar: (id: string) => void; rotulo: string }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="grid grid-cols-4 items-start gap-x-2.5 gap-y-3">
      {TEMAS_APP.map(t => {
        const v = escuro ? t.escuro : t.claro;
        const on = valor === t.id;
        return (
          <button key={t.id} type="button" role="radio" aria-checked={on} aria-label={`${t.nome} ${t.descricao}`} onClick={() => aoMudar(t.id)} className="flex min-w-0 flex-col items-stretch self-start text-center">
            <span aria-hidden className={`grid h-11 grid-cols-3 overflow-hidden rounded-xl ${on ? "outline outline-2 outline-offset-2 outline-bordo" : "border border-linha"}`}>
              {[v.fundo, v.acento, v.primaria].map((c, i) => <span key={i} className="block h-full w-full" style={{ background: c }} />)}
            </span>
            <span className={`mt-1.5 line-clamp-2 block text-[13px] leading-tight ${on ? "font-semibold text-ameixa" : "text-cinza"}`}>{t.nome}</span>
          </button>
        );
      })}
    </div>
  );
}
