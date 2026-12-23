"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CapaAuto } from "@/components/CapaAuto";
import { Avatar, type PessoaResumoDoRecap } from "@/components/clube/recapTipos";
import { fotografarPng } from "@/lib/fotografar";
import { avisar } from "@/lib/aviso";
import { tituloLimpo } from "@/lib/titulo-limpo";

export type DadosDoRecap = {
  clube: string;
  livro: { id: string; titulo: string; autor: string; capa?: string };
  media: number | null;
  notas: number;
  pessoas: PessoaResumoDoRecap[];
  frases: { texto: string; quem: string }[];
  mes: string;
};

const num = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** o card da leitura encerrada, para mandar no grupo ou postar no story */
export function RecapDaLeitura({ dados, fechar }: { dados: DadosDoRecap; fechar: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const [frase, setFrase] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const citacao = dados.frases[frase % (dados.frases.length || 1)];

  useEffect(() => {
    const antes = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = antes; };
  }, []);

  async function compartilhar() {
    if (!card.current || ocupado) return;
    setOcupado(true);
    try {
      await document.fonts.ready;
      const blob = await (await fetch(await fotografarPng(card.current, { pixelRatio: 3 }))).blob();
      const arquivo = new File([blob], "bookside-recap.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo] });
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = arquivo.name;
        a.click();
        URL.revokeObjectURL(a.href);
        avisar("imagem salva");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) avisar("não deu para gerar a imagem");
    } finally {
      setOcupado(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-[#1d1216]/90 px-5 pt-[max(12px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] font-sans">
      <button type="button" onClick={fechar} className="ml-auto min-h-11 flex-none px-2 text-[15px] font-semibold text-[#f6f0e5]">fechar</button>
      <div className="mx-auto my-auto flex-none">
        <div ref={card} className="flex w-[320px] flex-col items-center bg-[#75132c] px-6 py-7 text-center text-[#f6f0e5]">
          <p className="text-[11px] font-bold tracking-[.18em] text-[#f1dfa0] uppercase">{dados.clube} leu</p>
          <CapaAuto livro={dados.livro} className="mt-4 h-[180px] w-[120px] rounded-[5px]" />
          <p className="mt-4 font-revista text-[24px] leading-tight text-[#f6f0e5]">{tituloLimpo(dados.livro.titulo)}</p>
          <p className="mt-0.5 text-[12.5px] opacity-80">{dados.livro.autor} · {dados.mes}</p>
          {dados.media !== null ? (
            <p className="mt-4 font-revista text-[40px] leading-none text-[#f1dfa0]">{num(dados.media)} ★
              <span className="mt-1 block font-sans text-[11.5px] text-[#f6f0e5] opacity-80">{dados.notas === 1 ? "1 nota" : `média de ${dados.notas} notas`}</span>
            </p>
          ) : null}
          {citacao ? (
            <blockquote className="mt-4 w-full rounded-2xl bg-[#f6f0e5] px-4 py-3 text-[#272725]">
              <p className="font-accent text-[15px] leading-snug italic">“{citacao.texto}”</p>
              <footer className="mt-1 text-[11px] text-[#75132c]">frase que {citacao.quem} guardou</footer>
            </blockquote>
          ) : null}
          {dados.pessoas.length ? (
            <div className="mt-4">
              <div className="flex justify-center -space-x-2">{dados.pessoas.slice(0, 7).map((p, i) => <Avatar key={i} pessoa={p} />)}</div>
              <p className="mt-1.5 text-[12px] leading-snug">{dados.pessoas.map((p) => p.nome).slice(0, 6).join(", ")}{dados.pessoas.length > 6 ? ` e mais ${dados.pessoas.length - 6}` : ""}</p>
            </div>
          ) : null}
          <p className="mt-5 font-revista text-[14px] opacity-80">the bookside ✦</p>
        </div>
      </div>
      <div className="mx-auto mt-3 w-full max-w-[320px] flex-none">
        {dados.frases.length > 1 ? <button type="button" onClick={() => setFrase((f) => f + 1)} className="min-h-11 w-full text-[14px] font-semibold text-[#f6f0e5]">trocar a frase</button> : null}
        <button type="button" disabled={ocupado} onClick={() => void compartilhar()} className="min-h-12 w-full rounded-full bg-[#f1dfa0] text-[15px] font-bold text-[#3b0716] disabled:opacity-60">{ocupado ? "preparando…" : "compartilhar"}</button>
      </div>
    </div>,
    document.body,
  );
}
