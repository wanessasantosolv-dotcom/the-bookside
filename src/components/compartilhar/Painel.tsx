"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { fotografarPng } from "@/lib/fotografar";
import { CORES, paletaDe, type IdCor, type Modo, type Paleta } from "./paletas";

export type Formato = "story" | "post";
export const ALTURA: Record<Formato, number> = { story: 640, post: 450 };
const FORMATOS: [Formato, string][] = [["story", "Story"], ["post", "Post"]];
const opcao = (on: boolean) => `min-h-11 text-[15px] font-semibold decoration-2 underline-offset-[6px] ${on ? "text-bordo underline" : "text-cinza"}`;

/**
 * A prévia, as cores e os botões de qualquer arte. A imagem é feita antes do
 * toque: o iPhone só abre o compartilhar se a resposta for imediata.
 */
export function Painel({ nome, versao, corInicial, corDaCapa, impedido, arrastar, escala = 1, naPagina, adesivo, topo, children, arte }: {
  /** nome do arquivo */
  nome: string;
  /** muda quando o conteúdo da arte muda */
  versao: string;
  corInicial: IdCor;
  /** a cor da capa do livro, quando a arte é de um livro só */
  corDaCapa?: string | null;
  /** por que ainda não dá para gerar (ex.: falta a foto) */
  impedido?: string;
  /** passar o dedo na prévia: 1 = próximo, -1 = anterior */
  arrastar?: (d: 1 | -1) => void;
  escala?: number;
  /** numa página (acima do menu fixo), e não dentro de uma folha */
  naPagina?: boolean;
  /** PNG só do cartão, com fundo transparente, para colar num story */
  adesivo?: boolean;
  /** escolha que vem antes de tudo (os modelos, por exemplo) */
  topo?: ReactNode;
  /** controles próprios de quem usa (foto, texto…), entre a prévia e as cores */
  children?: ReactNode;
  arte: (p: { ref: RefObject<HTMLDivElement | null>; pal: Paleta; formato: Formato }) => ReactNode;
}) {
  const [formato, setFormato] = useState<Formato>("story");
  const [modo, setModo] = useState<Modo>("claro");
  const [cor, setCor] = useState<IdCor>(corInicial);
  const usada = cor === "capa" && !corDaCapa ? "neutro" : cor;
  const pal = paletaDe(usada, modo, corDaCapa);
  const [pronta, setPronta] = useState<{ chave: string; arquivo: File; url: string } | null>(null);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [aviso, setAviso] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const inicio = useRef<number | null>(null);
  const chave = [versao, formato, pal.fundo, tentativa].join("|");

  useEffect(() => {
    if (impedido) return;
    let vivo = true;
    let url = "";
    const t = setTimeout(async () => {
      try {
        await document.fonts.ready;
        if (!ref.current || !vivo) return;
        const png = await fotografarPng(ref.current, { pixelRatio: adesivo ? 4 : 3, includeQueryParams: true });
        const blob = await (await fetch(png)).blob();
        if (!vivo) return;
        url = URL.createObjectURL(blob);
        setPronta({ chave, url, arquivo: new File([blob], `bookside-${nome}${adesivo ? "" : `-${formato}`}.png`, { type: "image/png" }) });
      } catch {
        if (vivo) setErro(chave);
      }
    }, 700);
    return () => {
      vivo = false;
      clearTimeout(t);
      if (url) URL.revokeObjectURL(url);
    };
  }, [chave, formato, nome, impedido, adesivo]);

  const imagem = !impedido && pronta?.chave === chave ? pronta : null;
  const podeCompartilhar = !!imagem && !!navigator.canShare?.({ files: [imagem.arquivo] });
  async function compartilhar() {
    if (!imagem) return;
    setAviso("");
    try {
      await navigator.share({ files: [imagem.arquivo] });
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

  const e = (formato === "story" ? 0.62 : 0.8) * escala;
  const cheio = "h-12 flex-1 rounded-full text-[16px] font-semibold";
  return (
    <>
      {topo}
      <div className="flex flex-wrap justify-center gap-x-5">
        {adesivo ? null : <><div role="group" aria-label="Formato" className="flex gap-5">{FORMATOS.map(([f, n]) => <button key={f} type="button" aria-pressed={formato === f} onClick={() => setFormato(f)} className={opcao(formato === f)}>{n}</button>)}</div>
        <span aria-hidden className="my-3 w-px bg-bege" /></>}
        <div role="group" aria-label="Versão" className="flex gap-5">{(["claro", "escuro"] as const).map((m) => <button key={m} type="button" aria-pressed={modo === m} onClick={() => setModo(m)} className={opcao(modo === m)}>{m === "claro" ? "Claro" : "Escuro"}</button>)}</div>
      </div>
      <div
        className="mx-auto mt-2 flex-none touch-pan-y overflow-hidden rounded-lg shadow-[0_12px_24px_-10px_rgba(43,20,32,.4)] select-none"
        // o xadrez mostra que o fundo do adesivo é transparente
        style={adesivo ? { width: 340, maxWidth: "100%", height: 310, display: "grid", placeItems: "center", background: "repeating-conic-gradient(#d4d4cc 0 25%, #ecece6 0 50%) 0 0 / 20px 20px" } : { width: 360 * e, height: ALTURA[formato] * e }}
        onPointerDown={(ev) => { inicio.current = ev.clientX; }}
        onPointerUp={(ev) => {
          const d = inicio.current === null ? 0 : ev.clientX - inicio.current;
          inicio.current = null;
          if (Math.abs(d) > 40) arrastar?.(d < 0 ? 1 : -1);
        }}
      >
        <div inert style={adesivo ? { transform: "scale(.92)" } : { width: 360, transform: `scale(${e})`, transformOrigin: "top left" }}>{arte({ ref, pal, formato })}</div>
      </div>
      {children}
      <div role="group" aria-label="Cor" className="mt-2 flex flex-wrap justify-center">
        {([...(corDaCapa ? ["capa"] : []), ...Object.keys(CORES)] as IdCor[]).map((c) => (
          <button key={c} type="button" aria-pressed={usada === c} aria-label={c === "capa" ? "cor da capa" : CORES[c].nome} title={c === "capa" ? "cor da capa" : CORES[c].nome} onClick={() => setCor(c)} className="grid size-9 place-items-center">
            <span style={{ background: paletaDe(c, modo, corDaCapa).fundo }} className={`block size-7 rounded-full border border-black/20 ${usada === c ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`} />
          </button>
        ))}
      </div>
      {/* os botões ficam sempre à mão, acima do menu */}
      <div className={`sticky z-10 -mx-5 mt-1 flex-none bg-creme px-5 pt-2 pb-2 ${naPagina ? "bottom-[var(--altura-menu,0px)]" : "bottom-0"}`}>
      <div className="flex gap-2.5">
        {impedido ? (
          <button type="button" disabled className={`${cheio} bg-bordo text-creme-quente opacity-60`}>{impedido}</button>
        ) : erro === chave ? (
          <button type="button" onClick={() => setTentativa((t) => t + 1)} className={`${cheio} border border-linha text-bordo`}>Não deu certo. Tentar de novo</button>
        ) : !imagem ? (
          <button type="button" disabled className={`${cheio} bg-bordo text-creme-quente opacity-60`}>Preparando imagem…</button>
        ) : (
          <>
            {adesivo ? <button type="button" onClick={copiar} className={`${cheio} bg-bordo text-creme-quente`}>Copiar adesivo</button> : podeCompartilhar ? <button type="button" onClick={compartilhar} className={`${cheio} bg-bordo text-creme-quente`}>Compartilhar</button> : null}
            <a href={imagem.url} download={imagem.arquivo.name} className={`grid place-items-center ${cheio} ${adesivo || podeCompartilhar ? "border border-linha text-bordo" : "bg-bordo text-creme-quente"}`}>{adesivo ? "Salvar" : "Salvar imagem"}</a>
          </>
        )}
      </div>
      <p role="status" className="text-center text-[13px] text-cinza">{aviso}</p>
      </div>
    </>
  );
}
