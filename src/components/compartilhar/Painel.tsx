"use client";

import { Children, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { fotografarPng } from "@/lib/fotografar";
import { CORES, CORES_DO_TEMA, COR_PARECIDA, paletaDe, type IdCor, type Modo, type Paleta } from "./paletas";

export type Formato = "story" | "post";
export const ALTURA: Record<Formato, number> = { story: 640, post: 450 };
const FORMATOS: [Formato, string][] = [["story", "Story"], ["post", "Post"]];
const XADREZ = "repeating-conic-gradient(#d4d4cc 0 25%, #ecece6 0 50%) 0 0 / 20px 20px";
const XADREZ_ESCURO = "repeating-conic-gradient(#2c2427 0 25%, #3a3135 0 50%) 0 0 / 20px 20px";
const VAO = 12;

/** um modelo da arte: com vários, a prévia vira um carrossel e cada um já aparece preenchido */
export type Slide = {
  id: string;
  nome: string;
  /** PNG só do cartão, com fundo transparente */
  adesivo?: boolean;
  /** sem cor de fundo nenhuma: só claro (letra escura) ou escuro (letra clara) */
  semFundo?: boolean;
  arte: (p: { ref: RefObject<HTMLDivElement | null>; pal: Paleta; formato: Formato; modo?: Modo }) => ReactNode;
};
/** a setinha que mostra que tem mais modelos para o lado */
function Seta({ lado, aoClicar }: { lado: "esquerda" | "direita"; aoClicar: () => void }) {
  return (
    <button type="button" aria-label={lado === "esquerda" ? "modelo anterior" : "próximo modelo"} onClick={aoClicar} className={`absolute top-[45%] z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-creme-quente/95 text-bordo shadow-[0_4px_12px_-2px_rgba(43,20,32,.35)] ${lado === "esquerda" ? "left-2" : "right-2"}`}>
      <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={lado === "esquerda" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} /></svg>
    </button>
  );
}

const rotulo = "mb-1 text-[11px] font-extrabold tracking-[.12em] text-[#a08d90] uppercase";
const seg = "flex flex-1 rounded-full bg-[#ebe4d9] p-[3px]";
const segItem = (on: boolean) => `min-h-9 flex-1 rounded-full text-[13px] font-bold ${on ? "bg-white text-bordo shadow-[0_2px_6px_-3px_rgba(0,0,0,.3)]" : "text-cinza"}`;
const opcao = (on: boolean) => `min-h-11 text-[15px] font-semibold decoration-2 underline-offset-[6px] ${on ? "text-bordo underline" : "text-cinza"}`;

/**
 * A prévia, as cores e os botões de qualquer arte. A imagem é feita antes do
 * toque: o iPhone só abre o compartilhar se a resposta for imediata.
 */
export function Painel({ nome, versao, corInicial, corDaCapa, capaDepoisDoBranco = false, mensagem, impedido, arrastar, escala = 1, mostrarCores = true, mostrarVersao = true, modoInicial = "claro", permitirCopiar = false, naPagina, miniaturas = false, compacto = false, adesivo, topo, children, arte, slides, atual, escolher }: {
  /** nome do arquivo */
  nome: string;
  /** muda quando o conteúdo da arte muda */
  versao: string;
  corInicial: IdCor;
  /** a cor da capa do livro, quando a arte é de um livro só */
  corDaCapa?: string | null;
  /** a cor da capa (ou do tema) vem logo depois do branco, não em primeiro */
  capaDepoisDoBranco?: boolean;
  /** texto (com link) que vai junto com a imagem no compartilhar */
  mensagem?: string;
  /** por que ainda não dá para gerar (ex.: falta a foto) */
  impedido?: string;
  /** passar o dedo na prévia: 1 = próximo, -1 = anterior */
  arrastar?: (d: 1 | -1) => void;
  escala?: number;
  mostrarCores?: boolean;
  /** a arte tem versão clara e escura */
  mostrarVersao?: boolean;
  /** Versão inicial da arte; o usuário pode alternar. */
  modoInicial?: Modo;
  /** Permite copiar a arte inteira como PNG. */
  permitirCopiar?: boolean;
  /** numa página (acima do menu fixo), e não dentro de uma folha */
  naPagina?: boolean;
  /** prévia grande no meio e os modelos em miniaturas embaixo, em vez do carrossel */
  miniaturas?: boolean;
  /** Estúdio de tela única, com a prévia adaptada ao espaço disponível. */
  compacto?: boolean;
  /** PNG só do cartão, com fundo transparente, para colar num story */
  adesivo?: boolean;
  /** escolha que vem antes de tudo (os modelos, por exemplo) */
  topo?: ReactNode;
  /** controles próprios de quem usa (foto, texto…), entre a prévia e as cores */
  children?: ReactNode;
  /** uma arte só (sem carrossel) */
  arte?: Slide["arte"];
  /** vários modelos para passar de lado; o do meio é o que vira imagem */
  slides?: Slide[];
  /** o id do modelo escolhido */
  atual?: string;
  escolher?: (id: string) => void;
}) {
  const [formato, setFormato] = useState<Formato>("story");
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [cor, setCor] = useState<IdCor>(COR_PARECIDA[corInicial] ?? corInicial);
  const lista: Slide[] = slides ?? [{ id: "unico", nome: "", adesivo, arte: arte! }];
  const idx = Math.max(0, lista.findIndex((s) => s.id === atual));
  const ativo = lista[idx];
  const ehAdesivo = !!ativo.adesivo;
  // "sem fundo" só faz sentido no adesivo; nos outros modelos volta para o neutro
  const usada: IdCor = ativo.semFundo ? "transparente" : (cor === "capa" && !corDaCapa) || (cor === "transparente" && !ehAdesivo) ? "neutro" : cor;
  const pal = paletaDe(usada, modo, corDaCapa);
  const ordemDasCores = (corDaCapa ? (capaDepoisDoBranco ? [CORES_DO_TEMA[0], "capa", ...CORES_DO_TEMA.slice(1)] : ["capa", ...CORES_DO_TEMA]) : [...CORES_DO_TEMA]) as IdCor[];
  const varios = lista.length > 1;
  const [pronta, setPronta] = useState<{ chave: string; arquivo: File; url: string } | null>(null);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [aviso, setAviso] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  // os modelos que não estão no meio desenham numa referência que ninguém lê
  const sobra = useRef<HTMLDivElement>(null);
  const trilho = useRef<HTMLDivElement>(null);
  const parada = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inicio = useRef<number | null>(null);
  const chave = [versao, ativo.id, formato, modo, pal.fundo, tentativa].join("|");

  useEffect(() => {
    if (impedido) return;
    let vivo = true;
    let url = "";
    const t = setTimeout(async () => {
      try {
        await document.fonts.ready;
        if (!ref.current || !vivo) return;
        const png = await fotografarPng(ref.current, { pixelRatio: ehAdesivo ? 4 : 3, includeQueryParams: true });
        const blob = await (await fetch(png)).blob();
        if (!vivo) return;
        url = URL.createObjectURL(blob);
        setPronta({ chave, url, arquivo: new File([blob], `bookside-${nome}${ehAdesivo ? "" : `-${formato}`}.png`, { type: "image/png" }) });
      } catch {
        if (vivo) setErro(chave);
      }
    }, 700);
    return () => {
      vivo = false;
      clearTimeout(t);
      if (url) URL.revokeObjectURL(url);
    };
  }, [chave, formato, nome, impedido, ehAdesivo]);

  const imagem = !impedido && pronta?.chave === chave ? pronta : null;
  const podeCompartilhar = !!imagem && !!navigator.canShare?.({ files: [imagem.arquivo] });
  async function compartilhar() {
    if (!imagem) return;
    setAviso("");
    try {
      await navigator.share(mensagem ? { files: [imagem.arquivo], text: mensagem } : { files: [imagem.arquivo] });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setAviso("Não deu para abrir o compartilhar. Salve a imagem e poste por lá.");
    }
  }

  async function copiar() {
    if (!imagem) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": imagem.arquivo })]);
      setAviso("Copiado! No story, toque em Aa e cole.");
    } catch {
      setAviso("Não deu para copiar. Salve a imagem e adicione pelo adesivo de foto do Instagram.");
    }
  }

  const [ferramenta,setFerramenta] = useState<"modelos" | "cores" | "formato" | "editar" | null>(null);
  const palco = useRef<HTMLDivElement>(null);
  const [espaco,setEspaco] = useState({w: 280,h: 240});
  useEffect(() => {
    if (!compacto || !palco.current) return;
    const el = palco.current;
    const medir = () => setEspaco({w: el.clientWidth,h: el.clientHeight});
    medir();
    const ro = new ResizeObserver(medir);ro.observe(el);
    return () => ro.disconnect();
  },[compacto]);
  useEffect(() => {
    if (!ferramenta) return;
    const fechar = (ev: KeyboardEvent) => { if (ev.key === "Escape") setFerramenta(null); };
    document.addEventListener("keydown", fechar);
    return () => document.removeEventListener("keydown", fechar);
  },[ferramenta]);
  const escalaCompacta = Math.max(0.12,Math.min(1,(espaco.w - 16)/360,(espaco.h - 16)/ALTURA[formato]));
  const e = compacto ? escalaCompacta : (formato === "story" ? (miniaturas ? 0.72 : 0.62) : miniaturas ? 0.9 : 0.8) * escala;
  const larg = 360 * e;
  const alt = ALTURA[formato] * e;
  const passo = larg + VAO;

  // ao abrir e ao trocar o formato, o modelo escolhido volta para o meio
  // a largura de verdade do trilho: a folga dos lados deixa o modelo escolhido no meio
  const [largTrilho, setLargTrilho] = useState(0);
  useEffect(() => {
    const t = trilho.current;
    if (!t) return;
    const medir = () => setLargTrilho(t.clientWidth);
    medir();
    const o = new ResizeObserver(medir);
    o.observe(t);
    return () => o.disconnect();
  }, []);
  const idxAtual = useRef(idx);
  idxAtual.current = idx;
  useEffect(() => {
    trilho.current?.scrollTo({ left: idxAtual.current * passo });
  }, [passo]);
  useEffect(() => () => clearTimeout(parada.current), []);

  function aoRolar() {
    if (!varios) return;
    clearTimeout(parada.current);
    parada.current = setTimeout(() => {
      const t = trilho.current;
      if (!t) return;
      const i = Math.min(lista.length - 1, Math.max(0, Math.round(t.scrollLeft / passo)));
      if (lista[i].id !== ativo.id) escolher?.(lista[i].id);
    }, 90);
  }
  function ir(i: number) {
    trilho.current?.scrollTo({ left: i * passo, behavior: "smooth" });
    if (lista[i].id !== ativo.id) escolher?.(lista[i].id);
  }

  const cheio = "h-12 flex-1 rounded-full text-[16px] font-semibold";
  const acoes = <>
      <div className={`flex gap-3 ${permitirCopiar ? "flex-wrap" : ""}`}>
        {impedido ? (
          <button type="button" disabled={!compacto || !Children.toArray(children).length} onClick={() => setFerramenta("editar")} className={`${cheio} bg-bordo text-creme-quente ${compacto ? "" : "opacity-60"}`}>{impedido}</button>
        ) : erro === chave ? (
          <button type="button" onClick={() => setTentativa((t) => t + 1)} className={`${cheio} border border-linha text-bordo`}>Não deu certo. Tentar de novo</button>
        ) : !imagem ? (
          <button type="button" disabled className={`${cheio} bg-bordo text-creme-quente opacity-60`}>Preparando imagem…</button>
        ) : (
          <>
            {ehAdesivo ? <button type="button" onClick={copiar} className={`${cheio} bg-bordo text-creme-quente`}>Copiar adesivo</button> : podeCompartilhar ? <button type="button" onClick={compartilhar} className={`${cheio} bg-bordo text-creme-quente`}>Compartilhar</button> : null}
            {permitirCopiar && !ehAdesivo ? <button type="button" onClick={copiar} className={`${cheio} min-w-[100px] border border-linha text-bordo`}>Copiar imagem</button> : null}
            <a href={imagem.url} download={imagem.arquivo.name} className={`grid place-items-center ${cheio} ${ehAdesivo || podeCompartilhar ? "border border-linha text-bordo" : "bg-bordo text-creme-quente"}`}>{ehAdesivo ? "Salvar" : "Salvar imagem"}</a>
          </>
        )}
      </div>
      <p role="status" className="text-center text-[13px] text-cinza">{aviso}</p>

  </>;
  if (compacto) {
    return <div className="flex min-h-0 flex-1 flex-col">
      {topo}
      <div ref={palco} className="relative flex min-h-0 flex-1 items-center justify-center">
        <div className="flex touch-pan-y justify-center" onPointerDown={ev=>{inicio.current=ev.clientX}} onPointerUp={ev=>{const d=inicio.current===null?0:ev.clientX-inicio.current;inicio.current=null;if(Math.abs(d)>40){const j=idx+(d<0?1:-1);if(j>=0&&j<lista.length)ir(j)}}}>
          <div className="relative flex-none overflow-hidden rounded-md shadow-lg" style={{width:larg,height:alt,...(ehAdesivo?{background:modo==="escuro"?XADREZ_ESCURO:XADREZ}:{})}}>
            {ehAdesivo ? <div inert style={{position:"absolute",left:"50%",top:"50%",width:316,transform:`translate(-50%,-50%) scale(${Math.min(.92,Math.max(.1,(larg-12)/316))})`}}>{ativo.arte({ref,pal,formato,modo})}</div> : <div inert style={{width:360,transform:`scale(${e})`,transformOrigin:"top left"}}>{ativo.arte({ref,pal,formato,modo})}</div>}
          </div>
        </div>
        {ferramenta === "editar" ? <section aria-label="Ajustes" className="absolute inset-x-0 bottom-1 z-20 max-h-full overflow-y-auto rounded-2xl border border-linha bg-creme-quente p-3 shadow-xl">
          <header className="mb-2 flex items-center justify-between gap-2"><h2 className="font-semibold text-bordo">Ajustes</h2><button type="button" onClick={()=>setFerramenta(null)} className="min-h-9 px-2 text-xs font-semibold text-bordo">Concluir</button></header>
          {children}
        </section> : null}
      </div>
      <div className="shrink-0 space-y-2 border-t border-linha pt-2" aria-label="Ferramentas do estúdio">
        {varios ? <div>
          <p className={rotulo}>modelo</p>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">{lista.map((s,i)=><button key={s.id} type="button" aria-pressed={i===idx} onClick={()=>ir(i)} className={`w-[46px] flex-none text-center text-[11px] leading-tight font-bold ${i===idx?"text-bordo":"text-cinza"}`}>
            <span className={`relative mb-1 block h-[82px] w-[46px] overflow-hidden rounded-lg border-[1.5px] ${i===idx?"border-bordo":"border-transparent"}`} style={s.adesivo?{background:XADREZ}:{background:"#efe9df"}}>{s.adesivo ? <span inert style={{position:"absolute",left:"50%",top:"50%",width:316,transform:"translate(-50%,-50%) scale(.13)"}}>{s.arte({ref:sobra,pal:s.semFundo?paletaDe("transparente",modo,corDaCapa):pal,formato:"story",modo})}</span> : <span inert style={{position:"absolute",left:0,top:0,width:360,transform:`scale(${46/360})`,transformOrigin:"top left"}}>{s.arte({ref:sobra,pal,formato:"story",modo})}</span>}</span>
            {s.nome}</button>)}</div>
        </div> : null}
        {mostrarCores && !ativo.semFundo ? <div>
          <p className={rotulo}>cor</p>
          <div className="-mx-1 flex flex-wrap">{[...ordemDasCores, ...(ehAdesivo ? ["transparente" as IdCor] : [])].map(c=><button key={c} type="button" aria-pressed={usada===c} aria-label={c==="capa"?"cor da capa":CORES[c].nome} title={c==="capa"?"cor da capa":CORES[c].nome} onClick={()=>setCor(c)} className="grid size-10 place-items-center"><span className={`grid size-[30px] place-items-center rounded-full border border-black/15 ${usada===c?"ring-2 ring-bordo ring-offset-2 ring-offset-creme":""}`} style={{background:c==="transparente"?XADREZ:paletaDe(c,modo,corDaCapa).fundo}}>{c==="transparente"?null:<span className="size-3 rounded-full" style={{background:paletaDe(c,modo,corDaCapa).acento}}/>}</span></button>)}</div>
        </div> : null}
        <div className="flex gap-2">
          <div role="group" aria-label={ativo.semFundo?"Cor da letra":"Versão"} className={seg}>{(["claro","escuro"] as const).map(m=><button key={m} type="button" aria-pressed={modo===m} onClick={()=>setModo(m)} className={segItem(modo===m)}>{ativo.semFundo ? (m==="claro"?"letra escura":"letra clara") : m==="claro"?"☀ claro":"☾ escuro"}</button>)}</div>
          {!ehAdesivo ? <div role="group" aria-label="Formato" className={seg}>{FORMATOS.map(([f,n])=><button key={f} type="button" aria-pressed={formato===f} onClick={()=>setFormato(f)} className={segItem(formato===f)}>{n.toLowerCase()}</button>)}</div> : null}
        </div>
        {Children.toArray(children).length ? <button type="button" onClick={()=>setFerramenta(ferramenta==="editar"?null:"editar")} className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-linha text-[13px] font-semibold text-bordo"><svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 17h16M9 4v6M15 14v6"/></svg>ajustes deste modelo</button> : null}
      </div>
      <div className="shrink-0 pt-1">{acoes}</div>
    </div>;
  }
  return (
    <>
      {topo}
      <div className="flex flex-wrap justify-center gap-x-5">
        {ehAdesivo ? null : <><div role="group" aria-label="Formato" className="flex gap-5">{FORMATOS.map(([f, n]) => <button key={f} type="button" aria-pressed={formato === f} onClick={() => setFormato(f)} className={opcao(formato === f)}>{n}</button>)}</div>
        {mostrarVersao ? <span aria-hidden className="my-3 w-px bg-bege" /> : null}</>}
        {mostrarVersao ? <div role="group" aria-label="Versão" className="flex gap-5">{(["claro", "escuro"] as const).map((m) => <button key={m} type="button" aria-pressed={modo === m} onClick={() => setModo(m)} className={opcao(modo === m)}>{m === "claro" ? "Claro" : "Escuro"}</button>)}</div> : null}
      </div>
      {miniaturas ? (
        <>
          <div
            className="mt-2 flex touch-pan-y justify-center pb-1"
            onPointerDown={(ev) => { inicio.current = ev.clientX; }}
            onPointerUp={(ev) => {
              const d = inicio.current === null ? 0 : ev.clientX - inicio.current;
              inicio.current = null;
              if (Math.abs(d) <= 40) return;
              if (varios) { const j = idx + (d < 0 ? 1 : -1); if (j >= 0 && j < lista.length) ir(j); } else arrastar?.(d < 0 ? 1 : -1);
            }}
          >
            <div className="relative flex-none overflow-hidden rounded-lg shadow-[0_12px_24px_-10px_rgba(43,20,32,.4)]" style={{ width: larg, height: alt, ...(ehAdesivo ? { background: XADREZ } : {}) }}>
              {ehAdesivo ? (
                <div inert style={{ position: "absolute", left: "50%", top: "50%", width: 316, transform: `translate(-50%, -50%) scale(${Math.min(0.92, (larg - 24) / 316)})` }}>{ativo.arte({ ref, pal, formato, modo })}</div>
              ) : (
                <div inert style={{ width: 360, transform: `scale(${e})`, transformOrigin: "top left" }}>{ativo.arte({ ref, pal, formato, modo })}</div>
              )}
            </div>
          </div>
          {varios ? (
            <div role="group" aria-label="Modelos" className="mt-3 flex justify-center gap-4">
              {lista.map((s, i) => {
                const tw = 48;
                const th = Math.round((tw * ALTURA[formato]) / 360);
                return (
                  <button key={s.id} type="button" aria-label={s.nome} aria-pressed={i === idx} onClick={() => ir(i)} className="flex min-h-11 flex-col items-center gap-2">
                    <span className={`relative block overflow-hidden rounded-md ${i === idx ? "outline outline-2 outline-offset-2 outline-bordo" : "opacity-80"}`} style={{ width: tw, height: th, ...(s.adesivo ? { background: XADREZ } : {}) }}>
                      {s.adesivo ? (
                        <span inert style={{ position: "absolute", left: "50%", top: "50%", width: 316, transform: `translate(-50%, -50%) scale(${(tw - 6) / 316})` }}>{s.arte({ ref: sobra, pal, formato, modo })}</span>
                      ) : (
                        <span inert style={{ position: "absolute", left: 0, top: 0, width: 360, transform: `scale(${tw / 360})`, transformOrigin: "top left" }}>{s.arte({ ref: sobra, pal, formato, modo })}</span>
                      )}
                    </span>
                    <span className={`text-[12px] font-semibold ${i === idx ? "text-bordo" : "text-cinza"}`}>{s.nome}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </>
      ) : <>
      <div className={`relative ${varios ? "-mx-5" : ""}`}>
      <div
        ref={trilho}
        role={varios ? "group" : undefined}
        aria-label={varios ? "Modelos: passe para o lado para escolher" : undefined}
        onScroll={aoRolar}
        className={`mt-2 flex select-none overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${varios ? "snap-x snap-mandatory" : "touch-pan-y"}`}
        style={{ gap: VAO, paddingInline: Math.max(0, (largTrilho - larg) / 2) }}
        // com um modelo só, passar o dedo muda o formato de quem pediu (ex.: próximo/anterior)
        onPointerDown={varios ? undefined : (ev) => { inicio.current = ev.clientX; }}
        onPointerUp={varios ? undefined : (ev) => {
          const d = inicio.current === null ? 0 : ev.clientX - inicio.current;
          inicio.current = null;
          if (Math.abs(d) > 40) arrastar?.(d < 0 ? 1 : -1);
        }}
      >
        {lista.map((s, i) => {
          const noMeio = s.id === ativo.id;
          return (
            <div
              key={s.id}
              role={varios ? "button" : undefined}
              tabIndex={varios && !noMeio ? 0 : undefined}
              aria-label={varios ? s.nome : undefined}
              aria-current={varios && noMeio ? "true" : undefined}
              onClick={varios && !noMeio ? () => ir(i) : undefined}
              onKeyDown={varios && !noMeio ? (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); ir(i); } } : undefined}
              className={`relative flex-none snap-center snap-always overflow-hidden rounded-lg shadow-[0_12px_24px_-10px_rgba(43,20,32,.4)] transition-opacity ${noMeio ? "" : "opacity-55"}`}
              // o xadrez mostra que o fundo do adesivo é transparente
              style={{ width: larg, height: alt, ...(s.adesivo ? { background: XADREZ } : {}) }}
            >
              {s.adesivo ? (
                <div inert style={{ position: "absolute", left: "50%", top: "50%", width: 316, transform: `translate(-50%, -50%) scale(${Math.min(0.92, (larg - 24) / 316)})` }}>
                  {s.arte({ ref: noMeio ? ref : sobra, pal, formato, modo })}
                </div>
              ) : (
                <div inert style={{ width: 360, transform: `scale(${e})`, transformOrigin: "top left" }}>{s.arte({ ref: noMeio ? ref : sobra, pal, formato, modo })}</div>
              )}
            </div>
          );
        })}
      </div>
      {varios && idx > 0 ? <Seta lado="esquerda" aoClicar={() => ir(idx - 1)} /> : null}
      {varios && idx < lista.length - 1 ? <Seta lado="direita" aoClicar={() => ir(idx + 1)} /> : null}
      </div>
      {varios ? (
        <div className="-mt-1 flex flex-col items-center">
          <p role="status" className="text-[15px] font-semibold text-bordo">{ativo.nome}</p>
          <div className="flex">
            {lista.map((s, i) => (
              <button key={s.id} type="button" aria-label={s.nome} aria-pressed={i === idx} onClick={() => ir(i)} className="grid h-7 w-5 place-items-center">
                <span className={`block rounded-full ${i === idx ? "size-2 bg-bordo" : "size-1.5 bg-linha"}`} />
              </button>
            ))}
          </div>
        </div>
      ) : null}
      </>}
      {children}
      {mostrarCores ? <div role="group" aria-label="Cor" className="mt-2 flex flex-wrap justify-center">
        {[...ordemDasCores, ...(ehAdesivo ? ["transparente" as IdCor] : [])].map((c) => (
          <button key={c} type="button" aria-pressed={usada === c} aria-label={c === "capa" ? "cor da capa" : CORES[c].nome} title={c === "capa" ? "cor da capa" : CORES[c].nome} onClick={() => setCor(c)} className="grid size-9 place-items-center">
            <span style={{ background: c === "transparente" ? XADREZ : paletaDe(c, modo, corDaCapa).fundo }} className={`grid size-7 place-items-center rounded-full border border-black/20 ${usada === c ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`}>
              <span style={{ background: paletaDe(c, modo, corDaCapa).acento }} className="block size-3 rounded-full" />
            </span>
          </button>
        ))}
      </div>
      : null}
      {/* os botões ficam sempre à mão, acima do menu */}
      <div className={`sticky z-10 -mx-5 mt-1 flex-none bg-creme px-5 pt-2 ${naPagina ? "bottom-[var(--altura-menu,0px)] pb-2" : "bottom-0 pb-[max(8px,env(safe-area-inset-bottom,0px))]"}`}>
      {acoes}
      </div>
    </>
  );
}

