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

/** separa "846 páginas" em ["846", "páginas"]; null quando o título não começa com número */
function splitNumero(titulo: string): [string, string] | null {
  const m = /^([\d.,]+)\s+(.+)$/.exec(titulo);
  return m ? [m[1], m[2]] : null;
}

/** o miolo de uma tela: o mesmo na retrospectiva aberta e na imagem compartilhada */
export function Miolo({ t, pal, w, h, editorial }: { t: Tela; pal: Paleta; w: number; h: number; editorial?: boolean }) {
  if (t.resumo) return editorial ? <ResumoEditorial t={t} pal={pal} w={w} h={h} /> : <Resumo t={t} pal={pal} w={w} h={h} />;
  if (editorial) return <MioloEditorial t={t} pal={pal} w={w} h={h} />;
  const tam = t.titulo ? corpo(t.titulo, w, h > 400 ? 72 : 48) : 0;
  const linhas = t.titulo ? Math.ceil((t.titulo.length * tam * 0.56) / w) + (t.titulo.includes(" ") && t.titulo.length * tam * 0.56 > w * 0.8 ? 1 : 0) : 0;
  const areaCapas = h - 40 - linhas * tam - (t.texto ? 34 : 0) - (t.nota ? 44 : 0) - 24;
  const livros = (t.livros ?? []).slice(0, 60);
  const largura = livros.length ? larguraQueCabe(livros.length, w, areaCapas, 10) : 0;
  return (
    <div style={{ display: "flex", height: h, flexDirection: "column", justifyContent: "center", gap: 32, color: pal.texto, textAlign: "left" }}>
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

/** o miolo das telas do mês na estética editorial: selo, título serifado e capas */
function MioloEditorial({ t, pal, w, h }: { t: Tela; pal: Paleta; w: number; h: number }) {
  const partes = t.titulo ? splitNumero(t.titulo) : null;
  const tam = !partes && t.titulo ? corpo(t.titulo, w, h > 400 ? 56 : 40) : 0;
  const numeroTam = h > 400 ? 92 : 60;
  const linhasTitulo = partes ? 2 : t.titulo ? Math.ceil((t.titulo.length * tam * 0.56) / w) + 1 : 0;
  const alturaTitulo = partes ? numeroTam + (h > 400 ? 36 : 28) : linhasTitulo * tam;
  const areaCapas = h - 40 - alturaTitulo - (t.texto ? 30 : 0) - (t.nota ? 40 : 0) - 24;
  const livros = (t.livros ?? []).slice(0, 60);
  const largura = livros.length ? larguraQueCabe(livros.length, w, areaCapas, 10) : 0;
  return (
    <div style={{ display: "flex", height: h, flexDirection: "column", justifyContent: "center", gap: 28, color: pal.texto, textAlign: "left" }}>
      <div>
        <p style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 800, letterSpacing: ".08em", textTransform: "uppercase", color: pal.acento }}>{t.sobre}</p>
        {partes ? (
          <>
            <div style={{ fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 500, fontSize: numeroTam, lineHeight: 0.9, letterSpacing: "-.03em" }}>{partes[0]}</div>
            <p style={{ margin: "8px 0 0", fontFamily: "var(--font-fraunces), Georgia, serif", fontStyle: "italic", fontWeight: 400, fontSize: h > 400 ? 27 : 21, lineHeight: 1.1 }}>{partes[1]}</p>
          </>
        ) : t.titulo ? (
          <h2 style={{ margin: 0, fontFamily: "var(--font-fraunces), Georgia, serif", fontStyle: "italic", fontWeight: 500, fontSize: tam, lineHeight: 1.08, letterSpacing: "-.025em", overflowWrap: "anywhere" }}>{t.titulo}</h2>
        ) : null}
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
        {t.texto ? <p style={{ margin: "12px 0 0", fontSize: 14, fontWeight: 650, opacity: 0.82 }}>{t.texto}</p> : null}
      </div>
      {livros.length && areaCapas > 50 ? (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 10 }}>
          {livros.map((l, i) => <Capa key={`${l.id}-${i}`} l={l} largura={largura} sombra={false} />)}
        </div>
      ) : null}
    </div>
  );
}

/** o resumo do mês na estética editorial: cartela de números, uma linha por indicador */
function ResumoEditorial({ t, pal, w, h }: { t: Tela; pal: Paleta; w: number; h: number }) {
  const r = t.resumo!;
  const compacto = h < 385;
  const livros = (t.livros ?? []).slice(0, compacto ? 3 : 4);
  const largura = Math.min(compacto ? 40 : 62, Math.floor((w - 8 * (livros.length - 1)) / Math.max(1, livros.length)));
  const linha = `1px solid ${pal.texto}33`;
  return (
    <div style={{ height: h, display: "flex", flexDirection: "column", justifyContent: "center", gap: compacto ? 14 : 22, color: pal.texto, textAlign: "left" }}>
      <div>
        <p style={{ margin: "0 0 6px", fontSize: compacto ? 11 : 13, fontWeight: 800, letterSpacing: ".08em", textTransform: "uppercase", color: pal.acento }}>{t.sobre}</p>
        <h2 style={{ margin: 0, fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 500, fontSize: compacto ? 34 : 48, lineHeight: 0.95, letterSpacing: "-.03em" }}>{t.titulo}</h2>
      </div>
      <div style={{ borderTop: linha }}>
        {r.indicadores.map((x) => (
          <div key={x.rotulo} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, borderBottom: linha, padding: compacto ? "7px 0" : "10px 0" }}>
            <span style={{ fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 500, fontSize: compacto ? 26 : 38, color: pal.acento, letterSpacing: "-.02em", flex: "none" }}>{x.valor}</span>
            <span style={{ fontSize: compacto ? 11 : 13, fontWeight: 700, textAlign: "right", opacity: 0.85 }}>{x.rotulo}</span>
          </div>
        ))}
      </div>
      {r.destaques.length ? (
        <p style={{ margin: 0, fontFamily: "var(--font-fraunces), Georgia, serif", fontStyle: "italic", fontSize: compacto ? 13 : 15, lineHeight: 1.4, opacity: 0.9 }}>
          {r.destaques.map((d) => `${d.rotulo}: ${d.valor}`).join(" · ")}
        </p>
      ) : null}
      {livros.length && h >= 300 ? (
        <div style={{ display: "flex", alignItems: "end", gap: 8, justifyContent: "center" }}>
          {livros.map((l, i) => <Capa key={`${l.id}-${i}`} l={l} largura={largura} sombra={false} />)}
        </div>
      ) : null}
    </div>
  );
}

/** Arte editorial: a síntese compartilhável dos números do período. */
function Resumo({ t, pal, w, h }: { t: Tela; pal: Paleta; w: number; h: number }) {
  const r = t.resumo!;
  const compacto = h < 385;
  const livros = (t.livros ?? []).slice(0, compacto ? 3 : 5);
  const colunas = r.indicadores.length === 3 ? 3 : 2;
  const largura = Math.min(compacto ? 40 : 65, Math.floor((w - 8 * (livros.length - 1)) / Math.max(1, livros.length)));
  return <div style={{ height: h, display: "flex", flexDirection: "column", justifyContent: "center", gap: compacto ? 16 : 28, textAlign: "left", color: pal.texto }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <div><p style={{ fontSize: compacto ? 12 : 16, fontWeight: 600, margin: "0 0 4px" }}>{t.sobre}</p>
      <h2 style={{ fontFamily: "var(--font-fraunces), Georgia, serif", fontStyle: "italic", fontWeight: 500, fontSize: compacto ? 31 : 48, color: pal.acento, margin: 0, lineHeight: 1, textTransform: "lowercase" }}>{t.titulo}</h2></div>
      <Estrela cor={pal.acento} className={compacto ? "size-8" : "size-12"} />
    </div>
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas},minmax(0,1fr))`, borderBlock: `1px solid ${pal.texto}33`, gap: compacto ? 7 : 14, paddingBlock: compacto ? 8 : 14 }}>
      {r.indicadores.map(x => <div key={x.rotulo} style={{ minWidth: 0 }}>
        <p style={{ margin: 0, color: pal.acento, fontSize: Math.min(compacto ? 25 : 35, Math.floor((w / colunas - 12) / Math.max(1, x.valor.length * .56))), lineHeight: 1.12, fontWeight: 650, letterSpacing: "-.04em", overflowWrap: "anywhere" }}>{x.valor}</p>
        <p style={{ margin: "3px 0 0", fontSize: compacto ? 11 : 13, lineHeight: 1.2 }}>{x.rotulo}</p>
      </div>)}
    </div>
    {r.destaques.length ? <div style={{ display: "grid", gap: compacto ? 5 : 9 }}>
      {r.destaques.slice(0, 3).map(d => <div key={d.rotulo} style={{ display: "grid", gridTemplateColumns: compacto ? "95px 1fr" : "116px 1fr", alignItems: "baseline", gap: 8 }}>
        <span style={{ fontSize: compacto ? 10 : 12 }}>{d.rotulo}</span>
        <span style={{ fontWeight: 650, fontSize: compacto ? 12 : 15, lineHeight: 1.25, overflowWrap: "anywhere" }}>{d.valor.length > 48 ? d.valor.slice(0, 45) + "…" : d.valor}</span>
      </div>)}
    </div> : null}
    {livros.length && h >= 300 ? <div style={{ display: "flex", alignItems: "end", gap: 8, justifyContent: "center" }}>{livros.map((l, i) => <Capa key={`${l.id}-${i}`} l={l} largura={largura} sombra={false} />)}</div> : null}
  </div>;
}

/** a tela como imagem, com o período em cima e a marca embaixo */
export const ArteTela = forwardRef<HTMLDivElement, { t: Tela; periodo: string; pal: Paleta; formato: Formato; editorial?: boolean }>(function ArteTela({ t, periodo, pal, formato, editorial }, ref) {
  const topo = formato === "story" ? 58 : 24;
  const pe = formato === "story" ? 56 : 22;
  return (
    <div ref={ref} style={{ position: "relative", width: 360, height: ALTURA[formato], boxSizing: "border-box", padding: `${topo}px 26px ${pe}px`, overflow: "hidden", background: pal.fundo, color: pal.texto, fontFamily: "var(--font-sans)" }}>
      <p style={{ height: 24, margin: "0 0 18px", fontSize: 15, fontWeight: 700 }}>{periodo}</p>
      <Miolo t={t.id === "escrito" ? { ...t, sobre: "o que eu escrevi" } : { ...t, sobre: t.sobre.replace("você terminou", "eu terminei").replace("você seguiu", "eu segui").replace("você mais leu", "eu mais li") }} pal={pal} w={308} h={ALTURA[formato] - topo - pe - 42 - 40} editorial={editorial} />
      <div style={{ position: "absolute", left: 26, right: 26, bottom: pe, display: "flex", alignItems: "center", justifyContent: "space-between", height: 22, color: pal.acento }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-fixa src={pal.escura ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="bookside" style={{ height: 20, width: "auto" }} />
        <Estrela className="size-4" />
      </div>
    </div>
  );
});
