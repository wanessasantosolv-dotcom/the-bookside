"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { useBuscaLivros, type LivroBusca } from "@/lib/catalogo";
import type { LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

export const livroDaBusca = (l: LivroBusca): LivroDoClube["livro"] => ({
  id: l.id,
  titulo: l.titulo,
  autor: l.autor,
  capa: l.capa?.startsWith("data:") ? undefined : l.capa,
  paginas: l.paginas,
});

/** Busca simples de livro: digita, toca no resultado. Usada para sugerir e para escolher a leitura. */
export function BuscarLivro({
  rotulo,
  acao,
  aoEscolher,
  aoFechar,
  emPainel = false,
}: {
  rotulo: string;
  acao: string;
  aoEscolher: (l: LivroDoClube["livro"]) => Promise<void> | void;
  aoFechar: () => void;
  emPainel?: boolean;
}) {
  const [termo, setTermo] = useState("");
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const busca = useBuscaLivros(termo, { sugerir: false });

  async function escolher(l: LivroBusca) {
    setEnviando(l.id);
    setErro(null);
    try {
      await aoEscolher(livroDaBusca(l));
    } catch (e) {
      setErro(e instanceof Error && e.message ? e.message : "Não deu certo agora. Tente de novo.");
      setEnviando(null);
    }
  }

  return (
    <div className={emPainel ? "mt-4" : "rounded-2xl border border-linha bg-creme-quente p-4"}>
      <div className={emPainel ? "sr-only" : "flex items-center justify-between gap-3"}>
        <label htmlFor="buscar-livro" className="text-[13px] font-semibold text-ameixa">
          {rotulo}
        </label>
        {!emPainel ? <button type="button" onClick={aoFechar} className="min-h-10 px-2 text-[13px] font-semibold text-cinza">
          Cancelar
        </button> : null}
      </div>
      <input
        id="buscar-livro"
        autoFocus
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        placeholder="Título ou autor"
        className={`mt-2 min-h-12 w-full rounded-xl border px-4 py-3 text-[16px] outline-none placeholder:text-cinza/70 focus:border-bordo focus:ring-2 focus:ring-bordo/20 ${emPainel ? "border-bordo/45 bg-papel" : "border-linha bg-creme"}`}
      />
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      <ul className="mt-3 max-h-[360px] space-y-1 overflow-y-auto">
        {busca.estado === "carregando" ? <li><Carregamento texto="buscando livros…"/></li> : null}
        {busca.resultados.slice(0, 8).map((l) => (
          <li key={l.id}>
            <button
              type="button"
              disabled={!!enviando}
              onClick={() => escolher(l)}
              className={`flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-creme disabled:opacity-60 ${emPainel ? "border border-linha bg-papel" : ""}`}
            >
              <CapaAuto livro={l} className="h-14 w-10 flex-none rounded-[3px]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-tinta">{tituloLimpo(l.titulo)}</span>
                <span className="block truncate text-[12px] text-cinza">{l.autor}</span>
              </span>
              <span className={`flex-none text-[12px] font-semibold ${emPainel ? "rounded-full bg-bordo px-3 py-2 text-creme" : "text-bordo"}`}>{enviando === l.id ? "…" : acao}</span>
            </button>
          </li>
        ))}
        {termo.trim().length >= 2 && busca.estado !== "carregando" && !busca.resultados.length ? (
          <li className="px-1 py-3 text-[13px] text-cinza">Nada encontrado. Tente outro título.</li>
        ) : null}
      </ul>
    </div>
  );
}
