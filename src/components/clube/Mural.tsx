"use client";

import { useState, type ReactNode } from "react";
import { useClube } from "@/components/clube/Contexto";
import { ListaDeMensagens } from "@/components/clube/Mensagem";
import { ResumoDoClube } from "@/components/clube/ResumoDoClube";
import { Avatar } from "@/components/social/Pessoas";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { useColuna } from "@/lib/coluna";
import { ehAviso } from "@/lib/conversa";
import { atividadesDoClube, publicarAtividade, useConsulta } from "@/lib/social";

const opcao = (on: boolean) =>
  `inline-flex min-h-8 items-center gap-1 rounded-pill border px-3 text-[12px] ${on ? "border-bordo bg-[color-mix(in_srgb,var(--color-bordo)_10%,var(--color-creme-quente))] font-semibold text-bordo" : "border-linha bg-creme-quente text-cinza"}`;

/** o campo de escrever: recado para todo mundo, ou spoiler que só abre para quem chegou na página */
function Escrever({ aoPublicar }: { aoPublicar: () => void }) {
  const { clube, lendo, progresso, membros, eu } = useClube();
  const minha = progresso.find((p) => p.usuario_id === eu);
  const eus = membros.find((m) => m.usuario_id === eu)?.pessoa ?? null;
  const [texto, setTexto] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [escolhida, setPagina] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const pagina = escolhida ?? (minha?.numero && (minha.unidade ?? "pagina") === "pagina" ? String(minha.numero) : "");
  const faltaPagina = spoiler && !Number(pagina);
  async function publicar() {
    if (!texto.trim() || ocupado || faltaPagina) return;
    setOcupado(true);
    setErro(false);
    try {
      const livro = lendo?.livro ?? { id: `clube-${clube.id}`, titulo: clube.nome, autor: "" };
      const r = await publicarAtividade({ tipo: "clube", livro, texto: texto.trim(), pagina: lendo && spoiler ? Number(pagina) : null, clube_id: clube.id, explicito: true });
      if (r === null) throw new Error();
      setTexto("");
      setPagina(null);
      setSpoiler(false);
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
      className="rounded-2xl border border-linha bg-creme p-2.5"
    >
      <div className="flex items-start gap-2.5">
        {eus ? <span className="flex-none pt-1"><Avatar pessoa={eus} tamanho={30} /></span> : null}
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={texto.length > 40 || texto.includes("\n") ? 3 : 1} maxLength={2000} placeholder="o que você achou?" aria-label="Recado para o clube" className="min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-[14px] leading-relaxed outline-none placeholder:text-cinza" />
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        {lendo ? (
          <>
            <button type="button" aria-pressed={!spoiler} onClick={() => setSpoiler(false)} className={opcao(!spoiler)}>recado</button>
            {spoiler ? (
              <label className={opcao(true)}>
                spoiler na pág.
                <input autoFocus inputMode="numeric" value={pagina} onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))} placeholder="—" aria-label="Página do spoiler" className="h-6 w-11 rounded-pill bg-creme-quente text-center text-tinta outline-none" />
              </label>
            ) : (
              <button type="button" aria-pressed={false} onClick={() => setSpoiler(true)} className={opcao(false)}>spoiler{pagina ? ` na pág. ${pagina}` : ""}</button>
            )}
          </>
        ) : null}
        <button type="submit" disabled={ocupado || !texto.trim() || faltaPagina} aria-label="Publicar recado" className="ml-auto grid size-9 flex-none place-items-center rounded-full bg-bordo text-creme disabled:opacity-60">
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
          <p className="py-8 text-center text-[14px] text-cinza">o primeiro recado é seu.</p>
        ) : lista.erro ? (
          <p className="py-8 text-center text-[14px] text-cinza">Não deu para carregar os recados.</p>
        ) : null}
        {/* no computador a caixa fica sempre à mão, no pé da coluna */}
        <div className="mt-3 lg:sticky lg:bottom-[var(--altura-menu)] lg:z-10 lg:mt-auto lg:pt-3">
          <Escrever aoPublicar={() => lista.recarregar()} />
        </div>
      </section>
      <div className="mt-3 space-y-3 empty:hidden">{children}</div>
      {coluna === "estreito" ? <ResumoDoClube /> : null}
    </>
  );
}
