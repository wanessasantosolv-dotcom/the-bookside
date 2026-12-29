"use client";

import { TextoComMencoes } from "@/components/comunidade/Mencoes";
import { useState } from "react";
import { lerMarca } from "@/lib/conversa";
import { Cadeado } from "@/components/leituras/ConversaLeitura";

/** a mesma escolha em toda conversa: tem spoiler ou não e, se tiver, a partir de que página aparece */
export function EscolhaDeSpoiler({ ativo, aoAtivar, pagina, aoMudarPagina }: { ativo: boolean; aoAtivar: (v: boolean) => void; pagina: string; aoMudarPagina: (v: string) => void }) {
  if (!ativo) return (
    <button type="button" aria-label="marcar como spoiler" onClick={() => aoAtivar(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-cinza hover:text-bordo"><Cadeado className="size-4" />tem spoiler</button>
  );
  // uma frase só: o cadeado, a página que se escreve ali mesmo e o x para desistir
  return (
    <div className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-full bg-rosa-fundo pl-3 text-[13px] font-semibold text-bordo">
      <Cadeado className="size-4 flex-none" />
      <label className="flex min-w-0 items-center gap-1 whitespace-nowrap">spoiler da pág.
        <input autoFocus={!pagina} inputMode="numeric" value={pagina} onChange={(e) => aoMudarPagina(e.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="nº" aria-label="a partir de que página a mensagem aparece" className="h-7 w-12 border-b border-bordo/40 bg-transparent text-center !text-[16px] text-bordo outline-none! placeholder:text-bordo/50 focus:border-bordo" />
      </label>
      <button type="button" aria-label="tirar a marca de spoiler" onClick={() => aoAtivar(false)} className="grid h-9 w-10 flex-none place-items-center rounded-full text-[17px] leading-none">×</button>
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
  const chip = "inline-flex min-h-8 items-center gap-2 rounded-lg bg-rosa-fundo/60 px-3 align-middle text-[12px] font-bold text-bordo";
  if (typeof cheguei === "number") return <span className={chip}><Cadeado /> Bloqueado até a pág. {pagina}</span>;
  return (
    <span role="button" tabIndex={0} className={`${chip} cursor-pointer`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAberto(true); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); setAberto(true); } }}>
      <Cadeado /> Spoiler da pág. {pagina} · toque para ver
    </span>
  );
}
