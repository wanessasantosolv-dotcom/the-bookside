"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CabecalhoInicial } from "@/components/CabecalhoInicial";
import { Mural } from "@/components/comunidade/Mural";
import { ConvitesDoInicio } from "@/components/coread/LerJunto";
import { ComConta } from "@/components/social/Estados";
import { ConviteAvisos } from "@/components/ConviteAvisos";
import { useTopoAoSubir } from "@/lib/rolagem";
import { Aniversario } from "./Aniversario";
import { AvisoDoInicio } from "./AvisoDoInicio";
// curiosidade do dia desligada por enquanto (28/12): para voltar, importe ./Curiosidade e ponha <Curiosidade /> de volta
import { LembreteEmprestado } from "./Emprestados";
import { Descubra } from "./Descubra";
import { DesafioEmUmaLinha } from "./DesafioEmUmaLinha";
import { Lendo } from "./Lendo";
import { QuemSeguir } from "./QuemSeguir";
import { Saudacao } from "./Saudacao";
import { MetaEmEstrelas } from "./MetaEmEstrelas";
import { SeusDias } from "./SeusDias";

/*
 * O início: o que você está lendo e o feed. No celular, o topo some ao descer e volta ao subir, e o cartão
 * de leitura vai junto com a página. No computador, a leitura e o seu dia ficam parados na coluna do lado.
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

/** a coluna do lado fica parada; se for mais alta que a tela, prende pelo fim para nada ficar escondido */
function ColunaDoLado({ comTopo, children }: { comTopo: boolean; children: ReactNode }) {
  const caixa = useRef<HTMLElement>(null);
  const [altura, setAltura] = useState(0);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const olho = new ResizeObserver(() => setAltura(el.offsetHeight));
    olho.observe(el);
    return () => olho.disconnect();
  }, []);
  return <aside ref={caixa} aria-label="sua leitura" className="sticky flex min-w-0 flex-col gap-4 transition-[top] duration-300 ease-out motion-reduce:transition-none" style={{ top: `min(${comTopo ? 124 : 20}px, calc(100dvh - ${altura + 110}px))` }}>{children}</aside>;
}

export function InicioNovo() {
  const desktop = useDesktop();
  const comTopo = useTopoAoSubir();
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("aba") === "descobrir") { url.pathname="/descobrir"; url.searchParams.delete("aba"); window.location.replace(url.toString()); }
  },[]);
  if (desktop === null) return <Carregamento painel texto="abrindo seu início…" forma="inicio" />;
  if (desktop) return (<>
    <ConviteAvisos />
    <CabecalhoInicial ativa="inicio" visivel={comTopo} />
    <div className="largura-app mx-auto grid w-full max-w-[1120px] min-w-0 grid-cols-[minmax(0,1fr)_340px] items-start gap-14 px-8 pt-6 pb-10 font-sans" data-layout="inicio-desktop">
      <div className="flex min-w-0 flex-col gap-6">
        <Saudacao className="lg:text-[28px]" />
        <AvisoDoInicio />
        <ConvitesDoInicio />
        <Aniversario />
        <ComConta><Mural noInicio intervalo={<Descubra />} /></ComConta>
      </div>
      <ColunaDoLado comTopo={comTopo}>
        <Lendo compacto />
        <SeusDias />
        <LembreteEmprestado />
        {/* só entra o que cabe na altura da tela: a leitura nunca sai de vista */}
        <div className="hidden [@media(min-height:740px)]:block"><MetaEmEstrelas /></div>
        <div className="hidden empty:hidden [@media(min-height:830px)]:block"><ComConta carregando={<></>}><DesafioEmUmaLinha /></ComConta></div>
        <div className="hidden [@media(min-height:1060px)]:block"><ComConta carregando={<></>}><QuemSeguir /></ComConta></div>
      </ColunaDoLado>
    </div>
  </>);
  return <div className="flex min-w-0 flex-1 flex-col pb-6 font-sans" style={{ "--fixo": comTopo ? "100px" : "0px" } as CSSProperties}>
    <ConviteAvisos />
    <CabecalhoInicial ativa="inicio" visivel={comTopo} />
    <div className="flex min-w-0 flex-col gap-5 pt-2"><Saudacao className="-mb-2 px-5" /><Lendo /><AvisoDoInicio className="mx-4" /><ConvitesDoInicio className="mx-4" /><Aniversario className="mx-4" /><div className="px-5"><ComConta><Mural noInicio intervalo={<Descubra className="-mx-5" />} /></ComConta></div></div>
  </div>;
}
