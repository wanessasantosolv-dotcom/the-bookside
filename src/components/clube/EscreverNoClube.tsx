"use client";

import { useEffect, useState } from "react";
import { useClube } from "@/components/clube/ClubeContexto";
import { livrosDoClube, progressoDe, type LivroDoClube } from "@/lib/clubes";
import { comPagina } from "@/lib/conversa";
import { publicarAtividade, useMeuId } from "@/lib/social";

/**
 * Escrever na conversa do clube. A mensagem leva a página do livro da vez
 * (preenchida com a sua página), para quem ainda não chegou lá ver como spoiler.
 */
export function EscreverNoClube({ aoPublicar }: { aoPublicar: () => void }) {
  const { clube } = useClube();
  const eu = useMeuId();
  const [lendo, setLendo] = useState<LivroDoClube | null>(null);
  const [texto, setTexto] = useState("");
  const [pagina, setPagina] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    void livrosDoClube(clube.id)
      .then(async (ls) => {
        const l = ls.find((x) => x.estado === "lendo") ?? null;
        if (!vivo) return;
        setLendo(l);
        if (l && eu) {
          const meu = (await progressoDe(l.id).catch(() => [])).find((p) => p.usuario_id === eu);
          if (vivo && meu?.unidade === "pagina" && meu.numero) setPagina(String(meu.numero));
        }
      })
      .catch(() => null);
    return () => {
      vivo = false;
    };
  }, [clube.id, eu]);

  async function enviar() {
    if (!texto.trim() || enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      const livro = lendo?.livro ?? { id: `conversa-${clube.id}`, titulo: clube.nome, autor: "" };
      const r = await publicarAtividade({ tipo: "clube", livro, texto: comPagina(texto, lendo ? Number(pagina) || null : null), clube_id: clube.id, explicito: true });
      if (r === null) throw new Error("sem conta");
      setTexto("");
      aoPublicar();
    } catch {
      setErro("Não foi possível publicar. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      className="rounded-[16px] bg-creme-quente p-3 shadow-[0_0_0_1px_var(--color-linha)]"
      onSubmit={(e) => {
        e.preventDefault();
        void enviar();
      }}
    >
      <label htmlFor="msg-clube" className="sr-only">
        Mensagem para o clube
      </label>
      <textarea
        id="msg-clube"
        value={texto}
        onChange={(e) => setTexto(e.target.value.slice(0, 1000))}
        rows={2}
        placeholder={lendo ? `Escreva sobre ${lendo.livro.titulo}…` : "Escreva para o clube…"}
        className="w-full resize-none bg-transparent px-1 py-1 text-[15px] text-ameixa outline-none placeholder:text-cinza"
      />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        {lendo ? (
          <label className="flex items-center gap-2 text-[13px] text-tinta-suave">
            Até a página
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={pagina}
              onChange={(e) => setPagina(e.target.value.replace(/\D/g, "").slice(0, 5))}
              className="h-10 w-20 rounded-[10px] border border-bege bg-creme px-2 text-[14px] text-ameixa outline-none focus:border-bordo"
              aria-describedby="dica-pagina"
            />
          </label>
        ) : (
          <span />
        )}
        <button type="submit" disabled={!texto.trim() || enviando} className="min-h-10 rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-40">
          {enviando ? "Publicando…" : "Publicar"}
        </button>
      </div>
      {lendo ? (
        <p id="dica-pagina" className="mt-1 px-1 text-[12px] text-cinza">
          Quem ainda não chegou nessa página vê a mensagem escondida.
        </p>
      ) : null}
      {erro ? (
        <p role="alert" className="mt-1 px-1 text-[13px] font-semibold text-erro">
          {erro}
        </p>
      ) : null}
    </form>
  );
}
