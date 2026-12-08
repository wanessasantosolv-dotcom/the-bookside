"use client";

import { useEffect, useRef, useState } from "react";
import { fotografarPng } from "@/lib/fotografar";
import { ALTURA, Arte, type DadosArte, type FormatoArte, type IdArte } from "./Artes";

const FORMATOS: [FormatoArte, string][] = [["story", "Story"], ["post", "Post"]];

/** a tela aberta da jornada como imagem, para o story, o post ou o rolo da câmera */
export function Compartilhar({ id, fechar, ...dados }: DadosArte & { id: IdArte; fechar: () => void }) {
  const [formato, setFormato] = useState<FormatoArte>("story");
  const [pronta, setPronta] = useState<{ formato: FormatoArte; arquivo: File; url: string } | null>(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [aviso, setAviso] = useState("");
  const arte = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const ano = dados.n.ano;

  // a imagem é feita antes do toque: o iPhone só abre o compartilhar se a resposta for imediata
  useEffect(() => {
    let vivo = true;
    let url = "";
    const t = setTimeout(async () => {
      try {
        await document.fonts.ready;
        if (!arte.current) return;
        const png = await fotografarPng(arte.current, { pixelRatio: 3, includeQueryParams: true });
        const blob = await (await fetch(png)).blob();
        if (!vivo) return;
        url = URL.createObjectURL(blob);
        setPronta({ formato, url, arquivo: new File([blob], `bookside-${id}-${ano}-${formato}.png`, { type: "image/png" }) });
      } catch {
        if (vivo) setErro(true);
      }
    }, 600);
    return () => {
      vivo = false;
      clearTimeout(t);
      if (url) URL.revokeObjectURL(url);
    };
  }, [formato, id, ano, tentativa]);

  useEffect(() => {
    caixa.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      fechar();
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [fechar]);

  const imagem = pronta?.formato === formato ? pronta : null;
  const podeCompartilhar = !!imagem && !!navigator.canShare?.({ files: [imagem.arquivo] });
  async function compartilhar() {
    if (!imagem) return;
    try {
      await navigator.share({ files: [imagem.arquivo] });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setAviso("Não deu para abrir o compartilhar. Salve a imagem e poste por lá.");
    }
  }

  const escala = formato === "story" ? 0.62 : 0.8;
  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-end lg:flex-row">
      <button type="button" aria-label="Fechar compartilhar" tabIndex={-1} onClick={fechar} className="absolute inset-0 bg-black/40" />
      <div ref={caixa} tabIndex={-1} role="dialog" aria-label="Compartilhar" className="relative flex max-h-[98%] w-full animate-subir flex-col overflow-y-auto rounded-t-3xl bg-creme px-5 pb-5 text-ameixa outline-none lg:h-full lg:max-h-none lg:max-w-[440px] lg:rounded-none">
        <header className="flex flex-none items-center justify-between gap-3 pt-3 pb-1">
          <h3 className="text-[22px] font-bold tracking-[-.02em]">compartilhar</h3>
          <button type="button" onClick={fechar} className="min-h-11 text-[15px] font-semibold text-bordo">fechar</button>
        </header>
        <div role="group" aria-label="Formato" className="mb-3 flex justify-center gap-6">
          {FORMATOS.map(([f, nome]) => (
            <button key={f} type="button" aria-pressed={formato === f} onClick={() => { setFormato(f); setErro(false); setAviso(""); }} className={`min-h-11 text-[16px] font-semibold decoration-2 underline-offset-[6px] ${formato === f ? "text-bordo underline" : "text-cinza"}`}>{nome}</button>
          ))}
        </div>
        <div className="mx-auto flex-none overflow-hidden rounded-lg shadow-[0_12px_24px_-10px_rgba(43,20,32,.4)]" style={{ width: 360 * escala, height: ALTURA[formato] * escala }}>
          <div inert style={{ width: 360, transform: `scale(${escala})`, transformOrigin: "top left" }}><Arte ref={arte} id={id} formato={formato} {...dados} /></div>
        </div>
        <div className="mt-4 flex flex-none gap-2.5">
          {erro ? (
            <button type="button" onClick={() => { setErro(false); setTentativa((t) => t + 1); }} className="h-12 flex-1 rounded-full border border-linha text-[16px] font-semibold text-bordo">Não deu certo. Tentar de novo</button>
          ) : !imagem ? (
            <button type="button" disabled className="h-12 flex-1 rounded-full bg-bordo text-[16px] font-semibold text-creme-quente opacity-60">Preparando imagem…</button>
          ) : (
            <>
              {podeCompartilhar ? <button type="button" onClick={compartilhar} className="h-12 flex-1 rounded-full bg-bordo text-[16px] font-semibold text-creme-quente">Compartilhar</button> : null}
              <a href={imagem.url} download={imagem.arquivo.name} className={`grid h-12 flex-1 place-items-center rounded-full text-[16px] font-semibold ${podeCompartilhar ? "border border-linha text-bordo" : "bg-bordo text-creme-quente"}`}>Salvar imagem</a>
            </>
          )}
        </div>
        <p role="status" className="text-center text-[13px] text-cinza">{aviso}</p>
      </div>
    </div>
  );
}
