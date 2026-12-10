"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CabecalhoInicial } from "@/components/CabecalhoInicial";
import { CapaLivro } from "@/components/CapaLivro";
import { Lombada } from "@/components/estantes/Biblioteca";
import { ConvitesDoInicio } from "@/components/coread/LerJunto";
import { ComConta } from "@/components/social/Estados";
import { corDoLivro } from "@/lib/cores";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";
import { AmigosLendo } from "./AmigosLendo";
import { Aniversario } from "./Aniversario";
import { Curiosidade } from "./Curiosidade";
import { DesafioEmUmaLinha } from "./DesafioEmUmaLinha";
import { Lendo } from "./Lendo";
import { Saudacao } from "./Saudacao";
import { SeusDias } from "./SeusDias";

/*
 * O início. No celular: o que você está lendo, os amigos, os seus dias, o desafio
 * e para ler depois. No computador, o livro divide a primeira linha com a curiosidade,
 * os amigos ocupam a largura toda e o mês fica ao lado do que vem depois.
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
    </section>
  );
}

function ParaLerDepois() {
  const livros = usePerfil((s) => s.livros);
  const lista = useMemo(() => livros.filter((l) => l.status === "quero").sort((a, b) => (b.adicionadoEm ?? "").localeCompare(a.adicionadoEm ?? "")).slice(0, 30), [livros]);
  if (!lista.length) return null;
  return (
    <section aria-labelledby="para-ler-depois">
      <div className="flex min-h-9 items-center justify-between">
        <Titulo id="para-ler-depois">para ler depois</Titulo>
        <Link href="/estantes/quero-ler" className="text-[13px] font-bold text-bordo">ver a lista</Link>
      </div>
      {/* arrasta para o lado; a próxima capa aparece pela metade para avisar */}
      <ul className="-mx-4 mt-1 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:scroll-px-0 lg:gap-[22px] lg:px-0 [&::-webkit-scrollbar]:hidden">
        {lista.map((l) => (
          <li key={l.id} className="w-[21.5%] max-w-[104px] flex-none snap-start lg:w-[calc((100%-110px)/6)] lg:max-w-none"><Link href={`/livro/${l.id}`} aria-label={l.titulo}><CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></Link></li>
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
  },[]);
  if (desktop === null) return <p role="status" className="p-6 text-[14px] text-cinza">Carregando</p>;
  if (desktop) return (<>
    <CabecalhoInicial ativa="inicio" />
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-8 pt-4 pb-10 font-sans">
      <Saudacao className="-mb-3" />
      <ConvitesDoInicio />
      <Aniversario />
      {/* o livro e a curiosidade lado a lado, da mesma altura; sem curiosidade, o livro ocupa tudo */}
      <div className="grid grid-cols-[minmax(0,1fr)_360px] gap-5 [&>*:only-child]:col-span-2">
        <Lendo />
        <Curiosidade className="flex flex-col justify-center !rounded-[24px] !p-6" />
      </div>
      <ComConta><AmigosLendo /></ComConta>
      <div className="grid grid-cols-[330px_minmax(0,1fr)] items-start gap-8">
        <SeusDias sempreMes />
        <div className="flex min-w-0 flex-col gap-8"><ParaLerDepois /><ComConta><DesafioEmUmaLinha /></ComConta><SeuAno /></div>
      </div>
    </div>
  </>);
  return <div className="flex min-w-0 flex-1 flex-col pb-6 font-sans">
    <CabecalhoInicial ativa="inicio" />
    <div className="flex min-w-0 flex-col gap-5 pt-2"><Saudacao className="-mb-2 px-5" /><ConvitesDoInicio className="mx-4" /><Aniversario className="mx-4" /><Lendo /><Curiosidade className="mx-4" /><ComConta><AmigosLendo /></ComConta><div className="flex min-w-0 flex-col gap-5 px-4"><SeusDias /><ComConta><DesafioEmUmaLinha /></ComConta><ParaLerDepois /></div></div>
  </div>;
}
