"use client";

import { TEMAS_APP } from "@/lib/temas";
import { letraDoNome, temaDoId, type Identidade, type TemaClubeId } from "@/lib/identidade";

/* Os temas do clube são os do perfil: cada um traz o conjunto de cores. */

export function Temas({ id, aoMudar }: { id: Identidade | null; aoMudar: (t: TemaClubeId) => void }) {
  return (
    <div role="group" aria-label="Tema do clube" className="grid grid-cols-4 gap-2.5">
      {TEMAS_APP.map((t) => {
        const on = id?.tema === t.id;
        const letra = letraDoNome(temaDoId(t.id).tipografia);
        const v = t.claro;
        return (
          <button key={t.id} type="button" aria-pressed={on} onClick={() => aoMudar(t.id as TemaClubeId)} className="min-w-0 text-center">
            <span aria-hidden className={`flex h-11 overflow-hidden rounded-xl border border-linha ${on ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`}>
              {[v.fundo, v.acento, v.primaria].map((c) => (
                <span key={c} className="flex-1" style={{ background: c }} />
              ))}
            </span>
            <span className={`mt-1.5 line-clamp-2 block text-[13px] leading-tight ${on ? "text-ameixa" : "text-cinza"}`} style={{ fontFamily: letra.familia }}>
              {t.nome}
            </span>
          </button>
        );
      })}
    </div>
  );
}
