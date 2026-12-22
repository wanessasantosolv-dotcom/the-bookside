"use client";

import { CampoComMencoes } from "@/components/comunidade/Mencoes";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { BlocoDaFase } from "@/components/clube/BlocoDaFase";
import { AtalhoEscolhas } from "@/components/clube/Escolhas";
import { useClube } from "@/components/clube/Contexto";
import { EncontroEmDestaque } from "@/components/clube/Fases";
import { ListaDeMensagens } from "@/components/clube/Mensagem";
import { ResumoDoClube } from "@/components/clube/ResumoDoClube";
import { EscolhaDeSpoiler } from "@/components/Spoiler";
import { useAtualizarConversa } from "@/components/leituras/ConversaLeitura";
import { Avatar } from "@/components/social/Pessoas";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { ehAviso, type MarcoSpoiler, type AlvoSpoiler } from "@/lib/conversa";
import { atividadesDoClube, publicarAtividade, useConsulta } from "@/lib/social";

/** o campo de escrever: recado para todo mundo, ou spoiler que só abre para quem chegou na página */
function Escrever({ aoPublicar }: { aoPublicar: () => void }) {
  const { clube, lendo, progresso, membros, eu } = useClube();
  const minha = progresso.find((p) => p.usuario_id === eu);
  const eus = membros.find((m) => m.usuario_id === eu)?.pessoa ?? null;
  const [texto, setTexto] = useState("");
  const participantes = useMemo(() => membros.map(m => m.pessoa).filter(p => !!p?.usuario), [membros]);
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
      className="rounded-[26px] border border-linha bg-creme-quente p-2 focus-within:border-bordo"
    >
      <div className="flex items-center gap-2.5">
        {eus ? <span className="flex-none pl-1"><Avatar pessoa={eus} tamanho={30} /></span> : null}
        <CampoComMencoes participantes={participantes} value={texto} onChange={setTexto} rows={texto.length > 40 || texto.includes("\n") ? 3 : 1} maxLength={2000} placeholder="o que você achou?" className="min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-[16px] sm:text-[14px] leading-relaxed outline-none placeholder:text-cinza focus-visible:outline-none!" />
        <button type="submit" disabled={ocupado || !texto.trim() || faltaPagina} aria-label="Publicar recado" className="grid size-11 flex-none place-items-center self-end rounded-full bg-bordo text-creme disabled:opacity-60">
          <Estrela className="size-4" />
        </button>
      </div>
      {lendo ? <div className="px-1 pb-0.5"><EscolhaDeSpoiler ativo={spoiler} aoAtivar={setSpoiler} pagina={pagina} aoMudarPagina={setPagina} /></div> : null}
      {erro ? <p role="alert" className="mt-1 text-[13px] text-erro">Não deu para enviar. Tente de novo.</p> : null}
    </form>
  );
}

/** o início do clube é só sobre a leitura: o encontro dela, e o livro com a conversa num cartão só */
export function Mural({ children }: { children?: ReactNode }) {
  const { clube, lendo, livros, progresso, eu, fase, encontro } = useClube();
  const destaque = fase === "lendo" || fase === "encontro" ? encontro : null;
  const lista = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  const [marcos, setMarcos] = useState<{ livro: string; itens: MarcoSpoiler[] } | null>(null);
  const [alvo, setAlvo] = useState<AlvoSpoiler | null>(null);
  const livroAtual = lendo?.livro.id;
  useEffect(() => setAlvo(null), [livroAtual]);
  const atualizarMarcos = useCallback((itens: MarcoSpoiler[]) => {
    if (livroAtual) setMarcos(v => v?.livro === livroAtual && JSON.stringify(v.itens) === JSON.stringify(itens) ? v : { livro: livroAtual, itens });
  }, [livroAtual]);
  function escolherMarco(m: MarcoSpoiler) {
    setAlvo(v => ({ pagina: m.pagina, bloqueado: m.bloqueado, vez: (v?.vez ?? 0) + 1 }));
    requestAnimationFrame(() => document.getElementById("conversa-leitura")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }
  useAtualizarConversa(lista.recarregar);
  // a conversa de um livro já lido fica guardada na página dele
  const guardadas = new Set(livros.filter((l) => l.estado === "lido" && l.livro.id !== lendo?.livro.id).map((l) => l.livro.id));
  const mensagens = lista.dados?.filter((a) => !ehAviso(a) && !guardadas.has(a.livro.id));
  return (
    // um cartão só: no computador o livro fica de um lado e a conversa do outro; no celular, um embaixo do outro
    <div className="mx-auto mt-3 w-full min-w-0 space-y-3 lg:mt-5">
      {destaque ? <EncontroEmDestaque e={destaque} /> : null}
      <div className="overflow-hidden rounded-[24px] border border-linha bg-creme-quente lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 lg:flex lg:flex-col lg:border-r lg:border-linha lg:[&>section]:flex-1 lg:[&>section]:border-b-0">
          <BlocoDaFase junto marcos={mensagens?.length && marcos && marcos.livro === livroAtual ? marcos.itens : []} aoMarco={escolherMarco} />
          {fase !== "escolher" ? <AtalhoEscolhas /> : null}
        </div>
        <section id="conversa-leitura" aria-label="recados" className="scroll-mt-24 min-w-0 px-3.5 pt-4 pb-3.5 lg:flex lg:flex-col lg:px-5">
          <h2 className="font-revista text-ameixa">{lendo ? "a conversa dessa leitura" : "nossa conversa"}</h2>
          {mensagens?.length ? (
            <ListaDeMensagens corrido mensagens={mensagens} meu={progresso.find((p) => p.usuario_id === eu)} livroAtual={livroAtual} aoMarcos={atualizarMarcos} alvo={alvo} limparAlvo={() => setAlvo(null)} />
          ) : mensagens ? (
            <p className="py-6 text-center text-[14px] text-cinza lg:py-16">o primeiro recado é seu.</p>
          ) : lista.erro ? (
            <p className="py-6 text-center text-[14px] text-cinza">Não deu para carregar os recados.</p>
          ) : null}
          <div className="mt-3 lg:mt-auto lg:pt-3">
            <Escrever aoPublicar={() => lista.recarregar()} />
          </div>
        </section>
      </div>
      {children}
      {destaque ? null : <ResumoDoClube />}
    </div>
  );
}
