"use client";

import { TextoComMencoes } from "@/components/comunidade/Mencoes";
import { useState } from "react";
import { lerMarca } from "@/lib/conversa";
import { Cadeado } from "@/components/leituras/ConversaLeitura";

/** a mesma escolha em toda conversa: tem spoiler ou não e, se tiver, a partir de que página aparece */
export function EscolhaDeSpoiler({ ativo, aoAtivar, pagina, aoMudarPagina }: { ativo: boolean; aoAtivar: (v: boolean) => void; pagina: string; aoMudarPagina: (v: string) => void; compacto?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-[12px] text-cinza">
      <button type="button" aria-pressed={ativo} aria-label={ativo ? "tirar a marca de spoiler" : "marcar como spoiler"} onClick={() => aoAtivar(!ativo)} className={`inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 font-semibold ${ativo ? "bg-rosa-fundo text-bordo" : "hover:bg-papel"}`}><Cadeado className="size-3.5" />spoiler</button>
      {ativo ? <label className="flex items-center gap-1.5">pág.<input inputMode="numeric" value={pagina} onChange={(e) => aoMudarPagina(e.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="nº" aria-label="a partir de que página a mensagem aparece" className="h-8 w-14 rounded-full border border-linha bg-transparent text-center !text-[16px] text-ameixa outline-none focus:border-bordo" /></label> : null}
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
