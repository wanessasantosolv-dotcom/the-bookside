"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { useMemo, useState } from "react";
import { CampoDeBusca, LinhaDeLivro } from "@/components/busca/Pecas";
import { useBuscaLivros, type LivroBusca } from "@/lib/catalogo";
import type { LivroDoClube } from "@/lib/clubes";
import { usePerfil } from "@/lib/perfil-store";

type Achado = Pick<LivroBusca, "id" | "titulo" | "autor"> & Partial<LivroBusca>;
export const livroDaBusca = (l: Achado): LivroDoClube["livro"] => ({
  id: l.id,
  titulo: l.titulo,
  autor: l.autor,
  capa: l.capa?.startsWith("data:") ? undefined : l.capa,
  paginas: l.paginas,
});

/** Busca simples de livro: digita, toca no resultado. Usada para sugerir e para escolher a leitura. */
export function BuscarLivro({
  rotulo,
  aoEscolher,
  aoFechar,
  emPainel = false,
}: {
  rotulo: string;
  aoEscolher: (l: LivroDoClube["livro"]) => Promise<void> | void;
  aoFechar: () => void;
  emPainel?: boolean;
}) {
  const [termo, setTermo] = useState("");
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const busca = useBuscaLivros(termo, { sugerir: false });
  // antes de digitar, o que a pessoa quer ler: costuma ser o que ela vai sugerir
  const livros = usePerfil((s) => s.livros);
  const daEstante = useMemo(() => livros.filter((l) => l.titulo && !l.oculto && (l.status === "quero" || l.status === "tenho")).slice(-12).reverse(), [livros]);

  async function escolher(l: Achado) {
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
    <div className={emPainel ? "mt-4" : "rounded-3xl bg-creme-quente p-4"}>
      <div className={emPainel ? "sr-only" : "flex items-center justify-between gap-3"}>
        <label htmlFor="buscar-livro" className="text-[13px] font-semibold text-ameixa">
          {rotulo}
        </label>
        {!emPainel ? <button type="button" onClick={aoFechar} className="min-h-10 px-2 text-[13px] font-semibold text-cinza">
          cancelar
        </button> : null}
      </div>
      <CampoDeBusca className="mt-2" id="buscar-livro" autoFocus codigo valor={termo} aoMudar={setTermo} rotulo={rotulo} />
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      <ul className={`mt-3 overflow-y-auto ${emPainel ? "max-h-[46dvh]" : "max-h-[360px]"}`}>
        {busca.estado === "carregando" ? <li><Carregamento texto="buscando livros…"/></li> : null}
        {(termo.trim().length < 2 ? daEstante : busca.resultados.slice(0, 8)).map((l) => (
          <LinhaDeLivro key={l.id} livro={l} acao="mais" ocupado={enviando === l.id} desligado={!!enviando} aoEscolher={() => void escolher(l)} />
        ))}
        {termo.trim().length >= 2 && busca.estado !== "carregando" && !busca.resultados.length ? (
          <li className="px-1 py-3 text-[13px] text-cinza">nenhum livro com esse nome. tente outro título.</li>
        ) : null}
      </ul>
    </div>
  );
}
