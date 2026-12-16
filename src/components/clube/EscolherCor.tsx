"use client";

import { CORES_LEGADAS, type CorEscolhida, type TemaClubeId } from "@/lib/identidade";
import { TEMAS_APP } from "@/lib/temas";
import { useModoEscuro } from "@/lib/modo-escuro";

/** As mesmas oito paletas do editor de perfil, sem mudar as cores antigas já salvas. */
export function EscolherCor({ valor, aoMudar }: { valor: CorEscolhida; aoMudar: (c: CorEscolhida) => void }) {
  const escuro = useModoEscuro();
  const antiga = CORES_LEGADAS.find((c) => c.id === valor);
  return (
    <>
      <div role="radiogroup" aria-label="Cor do clube" className="grid grid-cols-4 gap-2.5">
        {TEMAS_APP.map((t) => {
          const v = escuro ? t.escuro : t.claro;
          const on = t.id === valor;
          return (
            <button key={t.id} type="button" role="radio" aria-checked={on} aria-label={`${t.nome} ${t.descricao}`} onClick={() => aoMudar(t.id as TemaClubeId)} className="min-w-0 text-center">
              <span aria-hidden className={`grid h-11 grid-cols-3 overflow-hidden rounded-xl ${on ? "outline outline-2 outline-offset-2 outline-bordo" : "border border-linha"}`}>
                {[v.fundo, v.acento, v.primaria].map((c, i) => <span key={i} className="block h-full w-full" style={{ background: c }} />)}
              </span>
              <span className={`mt-1.5 line-clamp-2 block text-[13px] leading-tight ${on ? "font-semibold text-ameixa" : "text-cinza"}`}>{t.nome}</span>
            </button>
          );
        })}
      </div>
      {antiga ? <p className="mt-2 text-[12.5px] text-cinza">cor atual: {antiga.nome}, da coleção anterior. ela vale até você escolher outra.</p> : null}
    </>
  );
}
