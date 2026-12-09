"use client";

import { ListaDeDesafios } from "@/components/desafios/Lista";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { BotaoNovidades } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { ConteudoDescobrir } from "@/components/descobrir/ConteudoDescobrir";
import { Lombada } from "@/components/estantes/Biblioteca";
import { FeedDoInicio } from "@/components/feed/FeedCompleto";
import { EntrePalavras } from "@/components/inicio/Edicao";
import { MenuConta } from "@/components/MenuConta";
import { ComConta } from "@/components/social/Estados";
import { corDoLivro } from "@/lib/cores";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";
import { AmigosLendo } from "./AmigosLendo";
import { Aniversario } from "./Aniversario";
import { Lendo } from "./Lendo";
import { SeusDias } from "./SeusDias";

/*
 * O início. No celular: lendo, amigos, dias e o feed, nessa ordem; descobrir fica ao lado, no topo.
 * No computador, a coluna da direita leva o mês, a meta, a citação do dia e a lista de desejos.
 */

/** null até saber a largura da tela, para não montar as duas versões */
function useDesktop() {
  const [desktop, setDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const ler = () => setDesktop(media.matches);
    ler();
    media.addEventListener("change", ler);
    return () => media.removeEventListener("change", ler);
  }, []);
  return desktop;
}

type Aba = "inicio" | "descobrir" | "desafios";
const ABAS_DO_INICIO: [Aba, string][] = [["inicio", "para você"], ["descobrir", "explorar"], ["desafios", "desafios"]];
function useAba() {
  const [aba, setAba] = useState<Aba>("inicio");
  useEffect(() => {
    const ler = () => {
      const a = new URLSearchParams(window.location.search).get("aba");
      if (a === "descobrir" || a === "desafios") { const url = new URL(window.location.href); url.pathname = a === "descobrir" ? "/descobrir" : "/desafios"; url.searchParams.delete("aba"); window.location.replace(url.toString()); return; } setAba("inicio");
    };
    ler();
    window.addEventListener("popstate", ler);
    return () => window.removeEventListener("popstate", ler);
  }, []);
  const abrir = (nova: Aba) => {
    if (nova === aba) return;
    window.history.pushState(null, "", nova === "inicio" ? "/inicio" : `/inicio?aba=${nova}`);
    setAba(nova);
    window.scrollTo(0, 0);
  };
  return [aba, abrir] as const;
}

/** a meta: o número e os últimos livros do ano em pé na prateleira */
function SeuAno() {
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const ano = new Date().getFullYear();
  const lidos = useMemo(() => concluidasNoAno(livros, ano).sort((a, b) => (b.lidoEm ?? "").localeCompare(a.lidoEm ?? "")), [livros, ano]);
  const [ultimo, ...resto] = lidos;
  return (
    <section aria-label="seu ano">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[26px] leading-none font-medium tracking-[-.05em] text-bordo">
          {lidos.length}
          <span className="ml-1.5 text-[14px] font-semibold tracking-[-.01em] text-ameixa">{meta ? `de ${meta} livros` : lidos.length === 1 ? "livro no ano" : "livros no ano"}</span>
        </p>
        <Link href={meta ? "/numeros" : "/perfil/editar"} className="flex min-h-11 items-center text-[14px] font-semibold text-bordo">{meta ? "jornada" : "definir meta"}</Link>
      </div>
      {ultimo ? (
        <Link href="/numeros" aria-label="ver os livros do ano" className="mt-2 flex h-[90px] items-end gap-[2px] overflow-hidden border-b-[5px] border-[#75132c]">
          <CapaLivro titulo={ultimo.titulo} capa={ultimo.capa} cor={corDoLivro(ultimo.id)} className="mr-1.5 h-full !rounded-b-none !shadow-none [&>span:last-child]:hidden" />
          {resto.slice(0, 12).map((l, i) => <Lombada key={`${l.id}-${i}`} livro={l} altura={85} />)}
        </Link>
      ) : null}
      <Link href="/desafios" data-tour="desafios" className="flex min-h-11 items-center justify-between text-[14px] font-semibold hover:text-bordo">
        desafios
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-bordo"><path d="m9 5 7 7-7 7" /></svg>
      </Link>
    </section>
  );
}

function ParaLerDepois() {
  const livros = usePerfil((s) => s.livros);
  const lista = useMemo(() => livros.filter((l) => l.status === "quero").sort((a, b) => (b.adicionadoEm ?? "").localeCompare(a.adicionadoEm ?? "")).slice(0, 3), [livros]);
  if (!lista.length) return null;
  return (
    <section aria-labelledby="para-ler-depois">
      <div className="flex min-h-11 items-center justify-between">
        <h2 id="para-ler-depois" className="text-[16px] font-semibold lg:text-[15px]">para ler depois</h2>
        <Link href="/estantes/quero-ler" className="text-[14px] font-semibold text-bordo">ver a lista</Link>
      </div>
      <ul className="mt-1 grid grid-cols-3 gap-2.5">
        {lista.map((l) => (
          <li key={l.id}><Link href={`/livro/${l.id}`} aria-label={l.titulo}><CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></Link></li>
        ))}
      </ul>
    </section>
  );
}

/** abas editoriais da página; a estrela marca a seção atual sem competir com o menu principal */
function SecoesDoInicio({ aba, abrir }: { aba: Aba; abrir: (a: Aba) => void }) {
  return (
    <nav aria-label="seções do início" className="flex min-w-0 flex-none items-center justify-between gap-1 border-b border-linha pr-1 lg:justify-start lg:gap-6 lg:pr-0">
      {ABAS_DO_INICIO.map(([a, nome]) => {
        const ativa = a === aba;
        return (
          <button
            key={a}
            type="button"
            data-tour={a === "descobrir" ? "aba-descobrir" : undefined}
            aria-current={ativa ? "page" : undefined}
            onClick={() => abrir(a)}
            className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap font-sans text-[14px] leading-tight transition-colors lg:gap-1.5 lg:text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo ${ativa ? "font-semibold text-bordo" : "font-medium text-cinza hover:text-bordo"}`}
          >
            {ativa ? (
              <svg aria-hidden className="size-2.5 flex-none lg:size-3" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0Q13.7 10.3 24 12Q13.7 13.7 12 24Q10.3 13.7 0 12Q10.3 10.3 12 0Z" />
              </svg>
            ) : null}
            {nome}
          </button>
        );
      })}
    </nav>
  );
}

export function InicioNovo() {
  const desktop = useDesktop();
  const [aba, abrir] = useAba();
  if (desktop === null) return <p role="status" className="p-6 text-[14px] text-cinza">Carregando</p>;

  if (desktop && aba === "inicio")
    return (
      <div className="mx-auto grid w-full max-w-[1040px] grid-cols-[minmax(0,1fr)_272px] items-start gap-10 px-8 pt-8 pb-16 font-sans">
        <h1 className="sr-only">início</h1>
        <div className="col-span-2 -mb-3 font-revista text-[27px]">início</div>
        <div className="flex min-w-0 flex-col gap-7">
          <Aniversario />
          <Lendo />
          <ComConta><AmigosLendo /></ComConta>
          <ComConta><FeedDoInicio /></ComConta>
        </div>
        <aside className="flex min-w-0 flex-col gap-7">
          <SeusDias sempreMes />
          <SeuAno />
          <EntrePalavras proposta />
          <ParaLerDepois />
        </aside>
      </div>
    );

  return (
    <div className="flex min-w-0 flex-1 flex-col pb-4 font-sans">
      <header className={`sticky top-0 z-20 flex h-[calc(64px+env(safe-area-inset-top))] w-full flex-none items-center bg-creme pt-[env(safe-area-inset-top)] lg:px-10 ${aba === "inicio" ? "lg:hidden" : ""}`}>
        <div className={`mx-auto flex w-full min-w-0 items-center pr-3 pl-4 lg:px-0 ${aba === "descobrir" ? "lg:max-w-[976px]" : "lg:max-w-[1040px]"}`}>
          <h1 className="sr-only">{aba === "inicio" ? "início" : aba}</h1>
          <div className="min-w-0 flex-1"><Link href="/inicio" aria-label="início"><img src="/brand/wordmark-bordo.png" alt="bookside" className="h-auto w-[118px]" /></Link></div>
          <div className="flex flex-none items-center lg:hidden">
            <BotaoNovidades />
            <MenuConta />
          </div>
        </div>
      </header>
      {aba === "desafios" ? (
        <div className="px-5 pt-3 pb-6 lg:mx-auto lg:w-full lg:max-w-[1120px] lg:px-10"><ComConta><ListaDeDesafios /></ComConta></div>
      ) : aba === "descobrir" ? (
        <div className="px-4 pt-1 lg:mx-auto lg:w-full lg:max-w-[1056px] lg:px-10 lg:pt-3"><Suspense fallback={<p role="status">Carregando recomendações</p>}><ConteudoDescobrir integrado /></Suspense></div>
      ) : (
        <div className="flex flex-col gap-6 pt-1">
          <Aniversario className="mx-4" />
          <Lendo />
          <ComConta><AmigosLendo /></ComConta>
          <div className="flex flex-col gap-3 px-4">
            <SeusDias />
            <ComConta><FeedDoInicio /></ComConta>
          </div>
        </div>
      )}
    </div>
  );
}
