"use client";

import { TextoComMencoes } from "@/components/comunidade/Mencoes";
import { useState } from "react";
import { lerMarca } from "@/lib/conversa";
import { Cadeado } from "@/components/leituras/ConversaLeitura";

/** a mesma escolha em toda conversa: tem spoiler ou não e, se tiver, a partir de que página aparece */
export function EscolhaDeSpoiler({ ativo, aoAtivar, pagina, aoMudarPagina, compacto = false }: { ativo: boolean; aoAtivar: (v: boolean) => void; pagina: string; aoMudarPagina: (v: string) => void; compacto?: boolean }) {
  if (compacto) return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-cinza">
      <button type="button" aria-pressed={ativo} onClick={() => aoAtivar(!ativo)} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 font-semibold ${ativo ? "bg-rosa-fundo text-bordo" : "text-cinza hover:bg-papel"}`}><Cadeado className="size-3.5" />{ativo ? "Com spoiler" : "Marcar spoiler"}</button>
      {ativo ? <label className="flex items-center gap-1.5">Liberar na pág.<input inputMode="numeric" value={pagina} onChange={(e) => aoMudarPagina(e.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="nº" aria-label="a partir de que página o comentário aparece" className="h-9 w-14 rounded-lg border border-linha bg-creme text-center !text-[16px] text-tinta outline-none focus:border-bordo" /></label> : null}
    </div>
  );
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12px] text-cinza">
      <div role="radiogroup" aria-label="a mensagem tem spoiler?" className="flex rounded-full bg-linha/60 p-0.5">
        {([[false, "sem spoiler"], [true, "com spoiler"]] as const).map(([v, nome]) => (
          <button key={nome} type="button" role="radio" aria-checked={ativo === v} onClick={() => aoAtivar(v)} className={`min-h-8 rounded-full px-3 text-[12px] font-bold ${ativo === v ? "bg-bordo text-creme" : "text-cinza"}`}>{v ? <Cadeado className="mr-1 inline size-3.5" /> : null}{nome}</button>
        ))}
      </div>
      {ativo ? (
        <label className="flex items-center gap-1.5">
          Libera na pág.
          <input inputMode="numeric" value={pagina} onChange={(e) => aoMudarPagina(e.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="?" aria-label="a partir de que página a mensagem aparece" className="h-8 w-14 rounded-full border border-linha bg-transparent text-center !text-[16px] text-ameixa outline-none focus:border-bordo" />
        </label>
      ) : (
        <span>Visível para todos</span>
      )}
    </div>
  );
}

/**
 * O texto de uma resposta ou comentário. Com spoiler, fica coberto: abre sozinho para quem já
 * passou da página (`cheguei`); sem saber onde a pessoa está (null ou nada), abre no toque.
 */
export function TextoComSpoiler({ texto, proprio, cheguei }: { texto: string; proprio?: boolean; cheguei?: number | null }) {
  const [aberto, setAberto] = useState(false);
  const { marca, texto: limpo } = lerMarca(texto);
  const pagina = marca?.tipo === "pagina" ? marca.pagina : null;
  if (!pagina) return <TextoComMencoes texto={limpo} />;
  const passou = typeof cheguei === "number" && cheguei >= pagina;
  if (proprio || passou || aberto) return <><span className="mr-1 text-[11px] font-bold text-bordo">pág. {pagina}</span><TextoComMencoes texto={limpo} /></>;
  const chip = "inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-rosa-fundo/60 px-2.5 align-middle text-[12px] font-bold text-bordo";
  if (typeof cheguei === "number") return <span className={chip}><Cadeado /> Bloqueado até a pág. {pagina}</span>;
  return (
    <span role="button" tabIndex={0} className={`${chip} cursor-pointer`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAberto(true); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); setAberto(true); } }}>
      <Cadeado /> Spoiler da pág. {pagina} · toque para ver
    </span>
  );
}
