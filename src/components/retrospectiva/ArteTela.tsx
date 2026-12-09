"use client";

import { forwardRef } from "react";
import { ALTURA, type Formato } from "@/components/compartilhar/Painel";
import type { Paleta } from "@/components/compartilhar/paletas";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Capa } from "@/components/story/Stories";
import type { Tela } from "./telas";

/** a maior largura em que `q` capas cabem na área */
function larguraQueCabe(q: number, w: number, h: number, vao: number) {
  let melhor = 12;
  for (let colunas = 1; colunas <= q; colunas++) {
    const linhas = Math.ceil(q / colunas);
    melhor = Math.max(melhor, Math.min((w - vao * (colunas - 1)) / colunas, ((h - vao * (linhas - 1)) / linhas) * (2 / 3)));
  }
  return Math.floor(Math.min(melhor, w * 0.62));
}

/** o corpo em que a palavra mais longa cabe na largura, e o título inteiro em até quatro linhas */
function corpo(t: string, w: number, max: number) {
  const palavra = Math.max(...t.split(/\s+/).map((p) => p.length));
  return Math.max(24, Math.floor(Math.min(max, w / (palavra * 0.6), (w * 4) / (t.length * 0.62))));
}

/** o miolo de uma tela: o mesmo na retrospectiva aberta e na imagem compartilhada */
export function Miolo({ t, pal, w, h }: { t: Tela; pal: Paleta; w: number; h: number }) {
  const tam = t.titulo ? corpo(t.titulo, w, h > 400 ? 72 : 48) : 0;
  const linhas = t.titulo ? Math.ceil((t.titulo.length * tam * 0.56) / w) + (t.titulo.includes(" ") && t.titulo.length * tam * 0.56 > w * 0.8 ? 1 : 0) : 0;
  const areaCapas = h - 40 - linhas * tam - (t.texto ? 34 : 0) - (t.nota ? 44 : 0) - 24;
  const livros = (t.livros ?? []).slice(0, 60);
  const largura = livros.length ? larguraQueCabe(livros.length, w, areaCapas, 10) : 0;
  return (
    <div style={{ display: "flex", height: h, flexDirection: "column", justifyContent: "space-between", color: pal.texto, textAlign: "left" }}>
      <div>
        <p style={{ margin: "0 0 10px", fontSize: 18, lineHeight: 1.35, fontWeight: 600 }}>{t.sobre}</p>
        {t.titulo ? <h2 style={{ margin: 0, color: pal.acento, fontSize: tam, lineHeight: 1, fontWeight: 500, letterSpacing: "-.045em", overflowWrap: "anywhere" }}>{t.titulo}</h2> : null}
        {t.escrito ? <p style={{ margin: 0, color: pal.acento, fontFamily: "var(--font-fraunces), Georgia, serif", fontSize: h > 400 ? 29 : 21, lineHeight: 1.28 }}>{t.escrito}</p> : null}
        {t.nota ? (
          <div role="img" aria-label={`${t.nota.toLocaleString("pt-BR")} de 5 estrelas`} style={{ display: "flex", gap: 5, marginTop: 14, color: pal.acento }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <span key={i} style={{ position: "relative", width: 24, height: 24 }}>
                <span style={{ position: "absolute", inset: 0, opacity: 0.22 }}><Estrela /></span>
                <span style={{ position: "absolute", inset: 0, width: `${Math.max(0, Math.min(1, t.nota! - i + 1)) * 100}%`, overflow: "hidden" }}><span style={{ display: "block", width: 24 }}><Estrela /></span></span>
              </span>
            ))}
          </div>
        ) : null}
        {t.texto ? <p style={{ margin: "12px 0 0", fontSize: 16, lineHeight: 1.4 }}>{t.texto}</p> : null}
      </div>
      {livros.length && areaCapas > 50 ? (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 10 }}>
          {livros.map((l, i) => <Capa key={`${l.id}-${i}`} l={l} largura={largura} sombra={false} />)}
        </div>
      ) : null}
    </div>
  );
}

/** a tela como imagem, com o período em cima e a marca embaixo */
export const ArteTela = forwardRef<HTMLDivElement, { t: Tela; periodo: string; pal: Paleta; formato: Formato }>(function ArteTela({ t, periodo, pal, formato }, ref) {
  const topo = formato === "story" ? 58 : 24;
  const pe = formato === "story" ? 56 : 22;
  return (
    <div ref={ref} style={{ position: "relative", width: 360, height: ALTURA[formato], boxSizing: "border-box", padding: `${topo}px 26px ${pe}px`, overflow: "hidden", background: pal.fundo, color: pal.texto, fontFamily: "var(--font-sans)" }}>
      <p style={{ height: 24, margin: "0 0 18px", fontSize: 15, fontWeight: 700 }}>{periodo}</p>
      <Miolo t={t.id === "escrito" ? { ...t, sobre: "o que eu escrevi" } : { ...t, sobre: t.sobre.replace("você terminou", "eu terminei").replace("você seguiu", "eu segui").replace("você mais leu", "eu mais li") }} pal={pal} w={308} h={ALTURA[formato] - topo - pe - 42 - 40} />
      <div style={{ position: "absolute", left: 26, right: 26, bottom: pe, display: "flex", alignItems: "center", justifyContent: "space-between", height: 22, color: pal.acento }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-fixa src={pal.escura ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="bookside" style={{ height: 20, width: "auto" }} />
        <Estrela className="size-4" />
      </div>
    </div>
  );
});
