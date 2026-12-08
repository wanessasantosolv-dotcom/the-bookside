"use client";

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

type Aba = "inicio" | "descobrir";
function useAba() {
  const [aba, setAba] = useState<Aba>("inicio");
  useEffect(() => {
    const ler = () => setAba(new URLSearchParams(window.location.search).get("aba") === "descobrir" ? "descobrir" : "inicio");
    ler();
    window.addEventListener("popstate", ler);
    return () => window.removeEventListener("popstate", ler);
  }, []);
  const abrir = (nova: Aba) => {
    if (nova === aba) return;
    window.history.pushState(null, "", nova === "inicio" ? "/inicio" : "/inicio?aba=descobrir");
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
        <p className="text-[36px] leading-none font-medium tracking-[-.06em] text-bordo">
          {lidos.length}
          <span className="ml-2 text-[16px] font-semibold tracking-[-.01em] text-ameixa">{meta ? `de ${meta} livros` : lidos.length === 1 ? "livro no ano" : "livros no ano"}</span>
        </p>
        <Link href={meta ? "/numeros" : "/perfil/editar"} className="flex min-h-11 items-center text-[14px] font-semibold text-bordo">{meta ? "jornada" : "definir meta"}</Link>
      </div>
      {ultimo ? (
        <Link href="/numeros" aria-label="ver os livros do ano" className="mt-2 flex h-[120px] items-end gap-[3px] overflow-hidden border-b-8 border-[#75132c]">
          <CapaLivro titulo={ultimo.titulo} capa={ultimo.capa} cor={corDoLivro(ultimo.id)} className="mr-1.5 h-full !rounded-b-none !shadow-none [&>span:last-child]:hidden" />
          {resto.slice(0, 12).map((l, i) => <Lombada key={`${l.id}-${i}`} livro={l} altura={112} />)}
        </Link>
      ) : null}
      <Link href="/desafios" data-tour="desafios" className="flex min-h-12 items-center justify-between text-[15px] font-semibold hover:text-bordo">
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
        <h2 id="para-ler-depois" className="text-[16px] font-semibold">para ler depois</h2>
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

export function InicioNovo() {
  const desktop = useDesktop();
  const [aba, abrir] = useAba();
  if (desktop === null) return <p role="status" className="p-6 text-[14px] text-cinza">Carregando</p>;

  if (desktop && aba === "inicio")
    return (
      <div className="mx-auto w-full max-w-[1280px] px-10 pb-16 font-sans">
        <h1 className="sr-only">início</h1>
        <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-x-4 max-xl:grid-rows-[auto_auto_1fr] xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* em telas menores a leitura ocupa a linha toda e o mês desce para a coluna da direita */}
          <div className="min-w-0 max-xl:col-span-2"><Lendo desktop /></div>
          <div className="max-xl:col-start-2 max-xl:row-start-2 max-xl:mt-8"><SeusDias sempreMes /></div>
          <div className="mt-8 max-xl:col-start-1 max-xl:row-span-2 max-xl:row-start-2 flex min-w-0 flex-col gap-8 pr-6 xl:pr-12">
            <ComConta><AmigosLendo /></ComConta>
            <ComConta><FeedDoInicio /></ComConta>
          </div>
          <aside className="mt-8 flex min-w-0 flex-col gap-8">
            <SeuAno />
            <EntrePalavras proposta />
            <ParaLerDepois />
          </aside>
        </div>
      </div>
    );

  return (
    <div className="flex flex-1 flex-col pb-4 font-sans lg:px-10">
      <header className="sticky top-0 z-20 flex h-[calc(64px+env(safe-area-inset-top))] flex-none items-center bg-creme pt-[env(safe-area-inset-top)] pr-3 pl-5 lg:hidden">
        <h1 className="sr-only">{aba === "inicio" ? "início" : "descobrir"}</h1>
        <nav aria-label="seções do início" className="flex flex-1 gap-4">
          {(["inicio", "descobrir"] as const).map((a) => (
            <button key={a} type="button" data-tour={a === "descobrir" ? "aba-descobrir" : undefined} aria-current={a === aba ? "page" : undefined} onClick={() => abrir(a)} className={`h-11 text-[21px] font-semibold tracking-[-.03em] ${a === aba ? "text-bordo" : "text-cinza"}`}>
              {a === "inicio" ? "início" : "descobrir"}
            </button>
          ))}
        </nav>
        <BotaoNovidades />
        <MenuConta />
      </header>
      {aba === "descobrir" ? (
        <div className="px-4 pt-1"><Suspense fallback={<p role="status">Carregando recomendações</p>}><ConteudoDescobrir integrado /></Suspense></div>
      ) : (
        <div className="flex flex-col gap-6 pt-1">
          <Lendo desktop={false} />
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
