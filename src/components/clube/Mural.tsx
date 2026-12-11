"use client";

import { useState, type ReactNode } from "react";
import { BlocoDaFase } from "@/components/clube/BlocoDaFase";
import { useClube } from "@/components/clube/Contexto";
import { EncontroEmDestaque } from "@/components/clube/Fases";
import { ListaDeMensagens } from "@/components/clube/Mensagem";
import { CorridaResumo } from "@/components/clube/RankingDoClube";
import { ResumoDoClube } from "@/components/clube/ResumoDoClube";
import { Avatar } from "@/components/social/Pessoas";
import { Estrela } from "@/components/numeros/jornada/Pecas";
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
  // as opções só aparecem quando a pessoa começa a escrever
  const [focado, setFocado] = useState(false);
  const aberto = focado || !!texto || spoiler;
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
      onFocus={() => setFocado(true)}
      onSubmit={(e) => {
        e.preventDefault();
        void publicar();
      }}
      className="rounded-[26px] border border-linha bg-creme-quente p-2 focus-within:border-bordo"
    >
      <div className="flex items-center gap-2.5">
        {eus ? <span className="flex-none pl-1"><Avatar pessoa={eus} tamanho={30} /></span> : null}
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={texto.length > 40 || texto.includes("\n") ? 3 : 1} maxLength={2000} placeholder="o que você achou?" aria-label="Recado para o clube" className="min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-[14px] leading-relaxed outline-none placeholder:text-cinza focus-visible:outline-none!" />
        <button type="submit" disabled={ocupado || !texto.trim() || faltaPagina} aria-label="Publicar recado" className="grid size-10 flex-none place-items-center self-end rounded-full bg-bordo text-creme disabled:opacity-60">
          <Estrela className="size-4" />
        </button>
      </div>
      {lendo && aberto ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1 pb-0.5">
          <button type="button" aria-pressed={!spoiler} onClick={() => setSpoiler(false)} className={opcao(!spoiler)}>recado</button>
          {spoiler ? (
            <label className={opcao(true)}>
              spoiler na pág.
              <input autoFocus inputMode="numeric" value={pagina} onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))} placeholder="—" aria-label="Página do spoiler" className="h-6 w-11 rounded-pill bg-creme-quente text-center text-tinta outline-none" />
            </label>
          ) : (
            <button type="button" aria-pressed={false} onClick={() => setSpoiler(true)} className={opcao(false)}>spoiler{pagina ? ` na pág. ${pagina}` : ""}</button>
          )}
        </div>
      ) : null}
      {erro ? <p role="alert" className="mt-1 text-[13px] text-erro">Não deu para enviar. Tente de novo.</p> : null}
    </form>
  );
}

/** o início do clube: a leitura e a conversa dela num cartão só; o encontro e o que vem depois em volta */
export function Mural({ children }: { children?: ReactNode }) {
  const { clube, lendo, livros, progresso, eu, fase, encontro } = useClube();
  const destaque = fase === "lendo" || fase === "encontro" ? encontro : null;
  const lista = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  // a conversa de um livro já lido fica guardada na página dele
  const guardadas = new Set(livros.filter((l) => l.estado === "lido" && l.livro.id !== lendo?.livro.id).map((l) => l.livro.id));
  const mensagens = lista.dados?.filter((a) => !ehAviso(a) && !guardadas.has(a.livro.id));
  return (
    <div className="mt-1 grid gap-3 lg:mt-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-5">
      <div className="min-w-0 empty:hidden lg:col-start-2 lg:row-start-1">
        {destaque ? <EncontroEmDestaque e={destaque} /> : null}
      </div>
      <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <div className="mt-2 overflow-hidden rounded-[24px] bg-creme-quente lg:mt-0">
          <BlocoDaFase junto />
          <section aria-label="recados" className="px-3.5 pt-4 pb-3.5">
            <h2 className="text-[15px] font-bold text-ameixa">{lendo ? "a conversa dessa leitura" : "nossa conversa"}</h2>
            {mensagens?.length ? (
              <ListaDeMensagens corrido mensagens={mensagens} meu={progresso.find((p) => p.usuario_id === eu)} />
            ) : mensagens ? (
              <p className="py-6 text-center text-[14px] text-cinza">o primeiro recado é seu.</p>
            ) : lista.erro ? (
              <p className="py-6 text-center text-[14px] text-cinza">Não deu para carregar os recados.</p>
            ) : null}
            <div className="mt-3">
              <Escrever aoPublicar={() => lista.recarregar()} />
            </div>
          </section>
        </div>
      </div>
      <div className="min-w-0 space-y-3 lg:col-start-2 lg:row-start-2">
        {children}
        <ResumoDoClube semEncontro={!!destaque} />
        <div className="hidden lg:block"><CorridaResumo /></div>
      </div>
    </div>
  );
}
