"use client";

import { avisar } from "@/lib/aviso";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CapaAuto } from "@/components/CapaAuto";
import { ALTURA, Painel } from "@/components/compartilhar/Painel";
import { linkDeConvite, type LivroDoClube } from "@/lib/clubes";

/*
 * O convite do clube: um marcador de página para mandar como imagem,
 * com o link à parte (link em imagem não dá para tocar).
 */

type Props = { nome: string; codigo: string; livros?: LivroDoClube[]; fechar: () => void };

export function ConviteDoClube({ nome, codigo, livros = [], fechar }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    caixa.current?.focus({ preventScroll: true });
    document.documentElement.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", esc);
      antes?.focus({ preventScroll: true });
    };
  }, [fechar]);

  const lendo = livros.find((l) => l.estado === "lendo");
  // o que está sendo lido no meio, os lidos mais recentes dos lados
  const lidos = livros.filter((l) => l.estado === "lido").sort((a, b) => (b.encerrado_em ?? b.criado_em).localeCompare(a.encerrado_em ?? a.criado_em));
  const capas = (lendo ? [lidos[0], lendo, lidos[1]] : lidos.slice(0, 3)).filter((l): l is LivroDoClube => !!l);
  const onde = typeof window === "undefined" ? "" : `${window.location.host}/clubes/entrar`;

  async function mandarLink() {
    const url = linkDeConvite(codigo);
    const texto = `Vem ler com a gente no ${nome}, no the bookside:`;
    try {
      if (navigator.share) await navigator.share({ title: nome, text: texto, url });
      else {
        await navigator.clipboard.writeText(`${texto} ${url}`);
        setCopiado(true);
        avisar("link copiado");
        setTimeout(() => setCopiado(false), 2500);
      }
    } catch {
      /* fechou o compartilhar */
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end font-sans lg:flex-row">
      <button type="button" aria-label="Fechar convite" tabIndex={-1} onClick={fechar} className="absolute inset-0 bg-black/40" />
      <div ref={caixa} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Convite do clube" className="relative flex max-h-full w-full animate-subir flex-col overflow-y-auto rounded-t-3xl bg-creme px-5 pb-[env(safe-area-inset-bottom)] text-ameixa outline-none lg:h-full lg:max-w-[440px] lg:rounded-none">
        <header className="flex flex-none items-center justify-between gap-3 pt-2">
          <h2 className="text-[22px] font-bold tracking-[-.02em]">convite</h2>
          <button type="button" onClick={fechar} className="min-h-11 text-[15px] font-semibold text-bordo">fechar</button>
        </header>
        <Painel
          nome="convite"
          versao={[nome, codigo, ...capas.map((l) => `${l.id}${l.livro.capa?.length ?? 0}`)].join("|")}
          corInicial="amarelo"
          escala={0.94}
          arte={({ ref, pal, formato }) => {
            const story = formato === "story";
            const w = story ? 252 : 220;
            const capa = story ? 58 : 38;
            const contorno = `${w / 2}px ${w / 2}px 10px 10px`;
            return (
              <div ref={ref} style={{ width: 360, height: ALTURA[formato], boxSizing: "border-box", overflow: "hidden", background: pal.fundo, color: pal.texto, fontFamily: "var(--font-sans)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: story ? 22 : 10, padding: story ? "36px 0" : "14px 0" }}>
                {/* Sombra desenhada como camadas de papel: box-shadow no PNG do Safari pode sair deslocado e cortado. */}
                <div style={{ position: "relative", width: w, flexShrink: 0 }}>
                  <div aria-hidden style={{ position: "absolute", inset: "7px -2px -7px 2px", borderRadius: contorno, background: "rgba(0,0,0,.045)" }} />
                  <div aria-hidden style={{ position: "absolute", inset: "4px -1px -4px 1px", borderRadius: contorno, background: "rgba(0,0,0,.08)" }} />
                  <div style={{ position: "relative", width: "100%", borderRadius: contorno, background: pal.acento, color: pal.fundo, textAlign: "center", padding: story ? "24px 20px 30px" : "14px 14px 16px" }}>
                  <div style={{ width: story ? 26 : 16, height: story ? 26 : 16, borderRadius: "50%", background: pal.fundo, margin: "0 auto", marginBottom: story ? 36 : 14 }} />
                  <div style={{ fontSize: 14 }}>tem um lugar pra você no</div>
                  <div className="font-revista" style={{ marginTop: 8, fontStyle: "italic", fontSize: nome.length > 28 ? (story ? 26 : 20) : story ? 36 : 25, lineHeight: 1.15, overflowWrap: "break-word" }}>{nome}</div>
                  {capas.length ? (
                    <div style={{ marginTop: story ? 24 : 12, display: "flex", gap: 8, justifyContent: "center", alignItems: "flex-end" }}>
                      {capas.map((l, i) => (
                        <div key={l.id} style={{ width: capa, transform: capas.length === 3 ? `rotate(${[-8, 0, 8][i]}deg)` : undefined }}>
                          <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[3px]" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {lendo ? <div style={{ marginTop: story ? 18 : 8, fontSize: 13, lineHeight: 1.35 }}>lendo agora<br /><b>{lendo.livro.titulo.length > 44 ? `${lendo.livro.titulo.slice(0, 42)}…` : lendo.livro.titulo}</b></div> : null}
                  <div style={{ marginTop: story ? 24 : 10, borderTop: `1.5px dashed ${pal.fundo}`, paddingTop: story ? 16 : 8 }}>
                    <div style={{ fontSize: 11 }}>código do clube</div>
                    <div style={{ fontFamily: "monospace", fontWeight: 700, fontSize: story ? 26 : 20, letterSpacing: ".24em", paddingLeft: ".24em" }}>{codigo}</div>
                  </div>
                  </div>
                </div>
                <div style={{ textAlign: "center", color: pal.acento }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img data-fixa src={pal.escura ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="bookside" style={{ height: story ? 22 : 16, width: "auto", margin: "0 auto" }} />
                  <div style={{ marginTop: 4, fontSize: 11 }}>{onde}</div>
                </div>
              </div>
            );
          }}
        >
          <button type="button" onClick={mandarLink} className="mt-2 min-h-11 w-full flex-none rounded-pill border border-bordo/40 text-[15px] font-semibold text-bordo">
            {copiado ? "Link copiado" : "Mandar o link"}
          </button>
        </Painel>
      </div>
    </div>,
    document.body,
  );
}
