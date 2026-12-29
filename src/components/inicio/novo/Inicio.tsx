"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { useEffect, useState } from "react";
import { CabecalhoInicial } from "@/components/CabecalhoInicial";
import { Mural } from "@/components/comunidade/Mural";
import { ConvitesDoInicio } from "@/components/coread/LerJunto";
import { ComConta } from "@/components/social/Estados";
import { ConviteAvisos } from "@/components/ConviteAvisos";
import { Aniversario } from "./Aniversario";
import { AvisoDoInicio } from "./AvisoDoInicio";
// curiosidade do dia desligada por enquanto (28/12): para voltar, importe ./Curiosidade e ponha <Curiosidade /> de volta
import { LembreteEmprestado } from "./Emprestados";
import { Descubra } from "./Descubra";
import { DesafioEmUmaLinha } from "./DesafioEmUmaLinha";
import { Lendo } from "./Lendo";
import { Saudacao } from "./Saudacao";
import { MetaEmEstrelas } from "./MetaEmEstrelas";
import { SeusDias } from "./SeusDias";

/*
 * O início: o que você está lendo e, logo abaixo, o feed. Os dias de leitura, o desafio, os
 * emprestados e para ler depois moram no perfil; no computador, os três primeiros ficam ao lado.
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
      <Saudacao className="lg:text-[28px]" />
      <div className="grid min-w-0 grid-cols-[minmax(0,1.85fr)_minmax(280px,1fr)] items-start gap-8" data-layout="inicio-desktop">
        {/* Colunas independentes: a curiosidade recolhida não deixa um buraco abaixo da leitura. */}
        <div className="flex min-w-0 flex-col gap-8">
          <Lendo />
          <AvisoDoInicio />
          <ConvitesDoInicio />
          <Aniversario />
          <ComConta><Mural noInicio intervalo={<Descubra />} /></ComConta>
        </div>
        <aside aria-label="seu dia de leitura" className="sticky top-6 flex min-w-0 flex-col gap-5">
          <SeusDias sempreMes />
          <MetaEmEstrelas />
          <LembreteEmprestado />
          <ComConta carregando={<></>}><DesafioEmUmaLinha /></ComConta>
        </aside>
      </div>
    </div>
  </>);
  return <div className="flex min-w-0 flex-1 flex-col pb-6 font-sans">
    <ConviteAvisos />
    <CabecalhoInicial ativa="inicio" />
    <div className="flex min-w-0 flex-col gap-5 pt-2"><Saudacao className="-mb-2 px-5" /><Lendo /><AvisoDoInicio className="mx-4" /><ConvitesDoInicio className="mx-4" /><Aniversario className="mx-4" /><div className="px-5"><ComConta><Mural noInicio intervalo={<Descubra className="-mx-5" />} /></ComConta></div></div>
  </div>;
}
