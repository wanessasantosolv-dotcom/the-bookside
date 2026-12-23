"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ProntoPraVoce } from "@/components/feed/ProntoPraVoce";
import { CabecalhoInicial } from "@/components/CabecalhoInicial";
import { CapaLivro } from "@/components/CapaLivro";
import { ConvitesDoInicio } from "@/components/coread/LerJunto";
import { ComConta } from "@/components/social/Estados";
import { corDoLivro } from "@/lib/cores";
import { usePerfil } from "@/lib/perfil-store";
import { ConviteAvisos } from "@/components/ConviteAvisos";
import { AmigosLendo } from "./AmigosLendo";
import { Aniversario } from "./Aniversario";
import { Curiosidade } from "./Curiosidade";
import { MetaDoAno } from "./MetaDoAno";
import { LembreteEmprestado } from "./Emprestados";
import { Descubra } from "./Descubra";
import { PrimeirosPassos } from "./PrimeirosPassos";
import { DesafioEmUmaLinha } from "./DesafioEmUmaLinha";
import { Lendo } from "./Lendo";
import { Saudacao } from "./Saudacao";
import { MetaEstante } from "./MetaEstante";
import { SeusDias } from "./SeusDias";
import { tituloLimpo } from "@/lib/titulo-limpo";

/*
 * O início. No celular: o que você está lendo, os amigos, os seus dias, o desafio
 * e para ler depois. No computador, duas colunas independentes: leituras e
 * estantes à esquerda, curiosidade, calendário e desafio à direita.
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
      <ul className="-mx-4 mt-1 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:scroll-px-0 lg:gap-4 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {lista.map((l) => (
          <li key={l.id} className="w-[21.5%] max-w-[104px] flex-none snap-start lg:w-[94px] xl:w-[100px]"><Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></Link></li>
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
  if (desktop === null) return <Carregamento painel texto="abrindo seu início…" forma="inicio" />;
  if (desktop) return (<>
    <ConviteAvisos />
    <CabecalhoInicial ativa="inicio" />
    <div className="largura-app mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-8 pt-5 pb-10 font-sans">
      <Saudacao className="lg:text-[30px]" />
      <ConvitesDoInicio />
      <PrimeirosPassos />
      <Aniversario />
      <ProntoPraVoce />
      <div className="grid min-w-0 grid-cols-[minmax(0,1.85fr)_minmax(280px,1fr)] items-start gap-7 xl:gap-8" data-layout="inicio-desktop">
        {/* Colunas independentes: a curiosidade recolhida não deixa um buraco abaixo da leitura. */}
        <div className="flex min-w-0 flex-col gap-7">
          <Lendo />
          <Descubra />
          <ComConta><AmigosLendo /></ComConta>
          <ParaLerDepois />
        </div>
        <aside aria-label="seu dia de leitura" className="flex min-w-0 flex-col gap-5">
          <Curiosidade className="w-full" />
          <SeusDias sempreMes />
          <LembreteEmprestado /><MetaDoAno />
          <MetaEstante />
          <ComConta carregando={<></>}><DesafioEmUmaLinha /></ComConta>
        </aside>
      </div>
    </div>
  </>);
  return <div className="flex min-w-0 flex-1 flex-col pb-6 font-sans">
    <ConviteAvisos />
    <CabecalhoInicial ativa="inicio" />
    <div className="flex min-w-0 flex-col gap-5 pt-2"><Saudacao className="-mb-2 px-5" /><ConvitesDoInicio className="mx-4" /><PrimeirosPassos className="mx-4" /><Aniversario className="mx-4" /><div className="mx-4 empty:hidden"><ProntoPraVoce /></div><Lendo /><Curiosidade className="mx-4" /><Descubra /><ComConta><AmigosLendo /></ComConta><div className="flex min-w-0 flex-col gap-5 px-4"><SeusDias /><LembreteEmprestado /><MetaDoAno /><MetaEstante /><ComConta><DesafioEmUmaLinha /></ComConta><ParaLerDepois /></div></div>
  </div>;
}
