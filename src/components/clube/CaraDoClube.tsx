"use client";

import { Emblema } from "@/components/clube/Emblema";
import { emblemaDe, estiloDaIdentidade, paletaDe, TEMAS_CLUBE, type Identidade } from "@/lib/identidade";

/* As peças do visual usadas na criação do clube; para editar depois, EditorIdentidade. */

/** A prévia: um pedacinho do clube com a identidade escolhida, antes de salvar. */
export function Previa({ id, nome, foto, capa }: { id: Identidade; nome: string; foto: string | null; capa?: string | null }) {
  const p = paletaDe(id);
  const e = emblemaDe(id, nome);
  return (
    <div style={estiloDaIdentidade(id)} className="overflow-hidden rounded-2xl border border-linha bg-creme text-ameixa">
      {capa ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={capa} alt="" className="h-16 w-full object-cover" />
      ) : (
        <div className="h-16" style={{ background: "var(--club-banner)" }} />
      )}
      <div className="-mt-7 flex items-end gap-3 px-4">
        {e.noAvatar || !foto ? (
          <Emblema e={e} paleta={p} tamanho={56} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="" className="size-14 rounded-full border-4 border-creme object-cover" />
        )}
        <p className="truncate pb-1 font-revista text-[22px] leading-tight">{nome || "Seu clube"}</p>
      </div>
      <div className="flex items-center gap-2 p-4">
        <span className="flex h-9 flex-1 items-center rounded-xl bg-bordo px-3 text-[13px] font-semibold text-creme">lendo · faltam 12 dias</span>
        <span className="flex h-9 items-center rounded-pill bg-creme-quente px-3 text-[12px] font-semibold text-bordo">Marcar página</span>
      </div>
    </div>
  );
}

/** A fileira de temas, usada nos ajustes e na criação do clube. */
export function EscolherTema({ id, aoMudar }: { id: Identidade; aoMudar: (x: Partial<Identidade>) => void }) {
  return (
    <ul className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
      {TEMAS_CLUBE.map((t) => {
        const on = id.tema === t.id && id.modo === "tema";
        return (
          <li key={t.id} className="flex-none">
            <button
              type="button"
              aria-pressed={on}
              onClick={() => aoMudar({ tema: t.id, modo: "tema", simples: undefined, cores: undefined, tipografia: undefined })}
              className={`flex w-[118px] flex-col overflow-hidden rounded-2xl border-2 text-left ${on ? "border-bordo" : "border-linha"}`}
            >
              <span className="flex h-12" style={{ background: t.paleta.fundo }}>
                {[t.paleta.primaria, t.paleta.complementar, t.paleta.destaque].map((c) => (
                  <span key={c} className="m-2 mr-0 size-6 rounded-full" style={{ background: c }} />
                ))}
              </span>
              <span className="block px-2.5 py-2">
                <span className="block truncate text-[12.5px] font-semibold text-tinta">{t.nome}</span>
                <span className="line-clamp-2 block text-[11px] leading-snug text-cinza">{t.descricao}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
