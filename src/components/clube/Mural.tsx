"use client";

import { useState, type ReactNode } from "react";
import { useClube } from "@/components/clube/Contexto";
import { ListaDeMensagens } from "@/components/clube/Mensagem";
import { ResumoDoClube } from "@/components/clube/ResumoDoClube";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { useColuna } from "@/lib/coluna";
import { ehAviso } from "@/lib/conversa";
import { atividadesDoClube, publicarAtividade, useConsulta } from "@/lib/social";

/** o campo do rodapé; a página até onde o recado fala só aparece quando a pessoa começa a escrever */
function Escrever({ aoPublicar }: { aoPublicar: () => void }) {
  const { clube, lendo, progresso, eu } = useClube();
  const minha = progresso.find((p) => p.usuario_id === eu);
  const [texto, setTexto] = useState("");
  const [escolhida, setPagina] = useState<string | null>(null);
  const [focado, setFocado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const pagina = escolhida ?? (minha?.numero ? String(minha.numero) : "");
  async function publicar() {
    if (!texto.trim() || ocupado) return;
    setOcupado(true);
    setErro(false);
    try {
      const livro = lendo?.livro ?? { id: `clube-${clube.id}`, titulo: clube.nome, autor: "" };
      const r = await publicarAtividade({ tipo: "clube", livro, texto: texto.trim(), pagina: lendo ? Number(pagina) || null : null, clube_id: clube.id, explicito: true });
      if (r === null) throw new Error();
      setTexto("");
      setPagina(null);
      aoPublicar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }
  return (
    <form
      data-compositor
      onSubmit={(e) => {
        e.preventDefault();
        void publicar();
      }}
      onFocus={() => setFocado(true)}
      className="sticky bottom-[calc(var(--altura-menu)+8px)] z-10 pt-1 lg:bottom-3 lg:mt-auto"
    >
      {lendo && (focado || texto) ? (
        <label className="mb-1.5 ml-auto flex w-fit items-center gap-2 rounded-pill border border-linha bg-creme-quente py-1 pr-1 pl-3 text-[12px] text-cinza shadow-sm">
          fala até a pág.
          <input inputMode="numeric" value={pagina} onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))} placeholder="—" aria-label="Até que página o recado fala" className="h-8 w-14 rounded-pill bg-creme text-center text-[13px] text-tinta outline-none" />
        </label>
      ) : null}
      <div className="flex items-end gap-2 rounded-[26px] border border-linha bg-creme py-1.5 pr-1.5 pl-4 shadow-[0_10px_24px_-14px_rgba(40,20,28,.4)]">
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={texto.length > 40 || texto.includes("\n") ? 3 : 1} maxLength={2000} placeholder="o que você achou?" aria-label="Recado para o clube" className="min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-[14px] leading-relaxed outline-none lg:text-[16px] placeholder:text-cinza" />
        <button type="submit" disabled={ocupado || !texto.trim()} aria-label="Publicar recado" className="grid size-10 flex-none place-items-center rounded-full bg-bordo text-creme disabled:opacity-70">
          <Estrela className="size-4" />
        </button>
      </div>
      {erro ? <p role="alert" className="mt-1 text-[13px] text-erro">Não deu para enviar. Tente de novo.</p> : null}
    </form>
  );
}

/** a conversa é a continuação do cartão da leitura; o resto (avisos, encontro, fila) vem depois dela */
export function Mural({ children }: { children?: ReactNode }) {
  const coluna = useColuna();
  const { clube, lendo, livros, progresso, eu } = useClube();
  const lista = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  // a conversa de um livro já lido fica guardada na página dele
  const guardadas = new Set(livros.filter((l) => l.estado === "lido" && l.livro.id !== lendo?.livro.id).map((l) => l.livro.id));
  const mensagens = lista.dados?.filter((a) => !ehAviso(a) && !guardadas.has(a.livro.id));
  return (
    <>
      <section aria-label="recados" className="rounded-b-[22px] bg-creme-quente px-3.5 pb-3.5 lg:flex lg:flex-1 lg:flex-col">
        {mensagens?.length ? (
          <ListaDeMensagens corrido mensagens={mensagens} meu={progresso.find((p) => p.usuario_id === eu)} />
        ) : mensagens ? (
          <p className="border-t border-linha py-8 text-center text-[14px] text-cinza">o primeiro recado é seu.</p>
        ) : lista.erro ? (
          <p className="border-t border-linha py-8 text-center text-[14px] text-cinza">Não deu para carregar os recados.</p>
        ) : null}
        <Escrever aoPublicar={() => lista.recarregar()} />
      </section>
      <div className="mt-3 space-y-3 empty:hidden">{children}</div>
      {coluna === "estreito" ? <ResumoDoClube /> : null}
    </>
  );
}
