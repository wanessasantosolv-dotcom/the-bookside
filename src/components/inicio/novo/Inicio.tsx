"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BotaoNovidades } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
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
      <Link href="#desafios-inicio" data-tour="desafios" className="flex min-h-11 items-center justify-between text-[14px] font-semibold hover:text-bordo">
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

export function InicioNovo() {
  const desktop = useDesktop();
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("aba") === "descobrir") { url.pathname="/descobrir"; url.searchParams.delete("aba"); window.location.replace(url.toString()); }
    else if (url.searchParams.get("aba") === "desafios") { url.pathname="/desafios"; url.searchParams.delete("aba"); window.location.replace(url.toString()); }
  },[]);
  if (desktop === null) return <p role="status" className="p-6 text-[14px] text-cinza">Carregando</p>;
  const desafios = <section id="desafios-inicio" className="min-w-0 scroll-mt-20"><ComConta><Link href="/desafios" className="flex min-h-16 items-center gap-3 rounded-xl border border-linha bg-creme-quente px-3 py-2.5 hover:border-bordo/40"><span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-manteiga text-bordo"><svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3h8v7a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v5m-4 2h8"/></svg></span><span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold text-ameixa">desafios de leitura</span><span className="block text-[12px] text-cinza">acompanhe seus desafios</span></span><svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-bordo"><path d="m9 5 7 7-7 7"/></svg></Link></ComConta></section>;
  if (desktop) return (
    <div className="mx-auto grid w-full max-w-[1040px] grid-cols-[minmax(0,1fr)_272px] items-start gap-10 px-8 pt-8 pb-16 font-sans">
      <h1 className="col-span-2 -mb-3 font-revista text-[27px]">início</h1>
      <div className="flex min-w-0 flex-col gap-7"><Aniversario /><Lendo /><ComConta><AmigosLendo /></ComConta>{desafios}<ComConta><FeedDoInicio /></ComConta></div>
      <aside className="flex min-w-0 flex-col gap-7"><SeusDias sempreMes /><SeuAno /><EntrePalavras proposta /><ParaLerDepois /></aside>
    </div>
  );
  return <div className="flex min-w-0 flex-1 flex-col pb-4 font-sans">
    <header className="flex min-h-[calc(52px+env(safe-area-inset-top))] items-center justify-between px-4 pt-[env(safe-area-inset-top)]"><Link href="/inicio" aria-label="início"><img src="/brand/wordmark-bordo.png" alt="bookside" className="h-auto w-[118px]" /></Link><div className="flex items-center"><BotaoNovidades /><MenuConta /></div></header>
    <div className="flex flex-col gap-6 pt-1"><Aniversario className="mx-4" /><Lendo /><ComConta><AmigosLendo /></ComConta><div className="flex min-w-0 flex-col gap-5 px-4"><SeusDias />{desafios}<ComConta><FeedDoInicio /></ComConta></div></div>
  </div>;
}
