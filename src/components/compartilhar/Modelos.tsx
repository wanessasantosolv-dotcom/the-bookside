"use client";

import { forwardRef, type CSSProperties, type ReactNode } from "react";
import { Lombada, medidasDaLombada } from "@/components/estantes/Biblioteca";
import { Estrela, tituloLimpo, nomeDePessoa } from "@/components/numeros/jornada/Pecas";
import { Capa, capaSegura } from "@/components/story/Stories";
import type { LivroSalvo } from "@/lib/perfil-store";
import { ALTURA, type Formato } from "./Painel";
import type { Paleta } from "./paletas";

/*
 * As artes de leitura: 360 px de largura (o PNG sai em 3×), em story ou post.
 * Só mostram o que está registrado; a resenha só entra no modelo dela.
 */

export type Tipo = "lendo" | "terminei" | "mes";
export type IdModelo = "minima" | "estante" | "fim" | "resenha" | "calendario" | "estrelas" | "capas" | "foto" | "adesivo";
export const MODELOS: Record<Tipo, [IdModelo, string][]> = {
  lendo: [["minima", "Mínima"], ["foto", "Foto"], ["adesivo", "Adesivo"]],
  terminei: [["minima", "Mínima"], ["estante", "Na estante"], ["resenha", "Resenha"], ["fim", "Fim."], ["foto", "Foto"], ["adesivo", "Adesivo"]],
  mes: [["capas", "Capas"], ["calendario", "Calendário"], ["estrelas", "Estrelas"], ["foto", "Foto"], ["adesivo", "Adesivo"]],
};

export type Mes = { ano: number; numero: number; nome: string; livros: LivroSalvo[]; dias: number[]; paginas: string; media: string };
export type Dados = {
  livro?: LivroSalvo;
  /** 0 a 100, quando há página e total */
  progresso?: number;
  pagina?: string;
  /** "em 9 dias, 264 páginas" */
  detalhe?: string;
  /** a posição no ano ("24º") e os vizinhos na estante */
  ordem?: { numero: number; ano: number };
  vizinhos: LivroSalvo[];
  resenha: string;
  foto?: string;
  posicao: number;
  mes?: Mes;
};
type P = { d: Dados; pal: Paleta; formato: Formato; alto: number; story: boolean };

const serif = "var(--font-revista), Georgia, serif";
const centro: CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" };
const contar = (n: number) => `${n} ${n === 1 ? "livro" : "livros"}`;

function Marca({ pal, alto = 18 }: { pal: Pick<Paleta, "escura">; alto?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={pal.escura ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="bookside" style={{ display: "block", height: alto, width: "auto", flex: "none" }} />;
}

/** a nota em estrelas da marca, com meia estrela */
function Nota({ n, cor, t }: { n?: number; cor: string; t: number }) {
  if (!n) return null;
  return (
    <div style={{ display: "flex", gap: t * 0.25, color: cor }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const parte = Math.max(0, Math.min(1, n - i));
        return (
          <span key={i} style={{ position: "relative", width: t, height: t, flex: "none" }}>
            <span style={{ position: "absolute", inset: 0, opacity: 0.24 }}><Estrela className="block size-full" /></span>
            {parte ? <span style={{ position: "absolute", left: 0, top: 0, height: t, width: t * parte, overflow: "hidden" }}><span style={{ display: "block", width: t, height: t }}><Estrela className="block size-full" /></span></span> : null}
          </span>
        );
      })}
    </div>
  );
}

/** moldura com a área útil no meio e a marca no pé */
function Base({ p, children, marca = "centro" }: { p: P; children: ReactNode; marca?: "centro" | "esquerda" }) {
  return (
    <div style={{ position: "absolute", inset: 0, boxSizing: "border-box", padding: p.story ? "58px 30px 54px" : "26px 28px 24px", display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, minHeight: 0, position: "relative" }}>{children}</div>
      <div style={{ display: "flex", justifyContent: marca === "centro" ? "center" : "flex-start", paddingTop: p.story ? 18 : 12 }}><Marca pal={p.pal} /></div>
    </div>
  );
}

function Minima(p: P) {
  const { d, pal, story } = p;
  const lendo = d.livro!.status !== "lido";
  const w = story ? 168 : 136;
  return (
    <Base p={p}>
      <div style={{ ...centro, height: "100%" }}>
        <Capa l={d.livro!} largura={w} />
        {lendo && d.progresso !== undefined ? <div style={{ width: w, height: 3, marginTop: 24, background: `${pal.texto}2b` }}><div style={{ width: `${d.progresso}%`, height: 3, background: pal.acento }} /></div> : null}
        {!lendo && d.livro!.nota ? <div style={{ marginTop: 24 }}><Nota n={d.livro!.nota} cor={pal.acento} t={21} /></div> : null}
        <p style={{ margin: "14px 0 0", fontSize: 16, fontWeight: 600 }}>{lendo ? (d.progresso !== undefined ? `lendo, ${d.progresso}%` : d.pagina ? `lendo, ${d.pagina}` : "lendo") : "lido"}</p>
      </div>
    </Base>
  );
}

function Estante(p: P) {
  const { d, pal, story } = p;
  const w = story ? 146 : 118;
  const h = story ? 206 : 166;
  // metade dos vizinhos de cada lado, até encher a tábua
  const lados: [LivroSalvo[], LivroSalvo[]] = [[], []];
  const usado = [0, 0];
  for (const [i, v] of d.vizinhos.entries()) {
    const lado = i % 2;
    const larg = medidasDaLombada(v, h).w + 3;
    if (usado[lado] + larg > (348 - w) / 2 - 10) continue;
    lados[lado].push(v);
    usado[lado] += larg;
  }
  const lomb = (l: LivroSalvo) => <Lombada key={l.id} livro={{ ...l, titulo: tituloLimpo(l.titulo), capa: capaSegura(l.capa) }} altura={h} />;
  return (
    <Base p={p} marca="esquerda">
      <p style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: "-.02em" }}>mais um na estante</p>
      {d.ordem ? <p style={{ margin: "4px 0 0", fontSize: story ? 72 : 48, lineHeight: 1, fontWeight: 500, letterSpacing: "-.05em", color: pal.acento }}>{d.ordem.numero}º <span style={{ fontSize: 17, letterSpacing: 0, color: pal.texto }}>livro de {d.ordem.ano}</span></p> : null}
      <div style={{ position: "absolute", left: -30, right: -30, bottom: story ? 92 : 58, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 3, borderBottom: `8px solid ${pal.acento}` }}>
        {lados[0].map(lomb)}<div style={{ margin: "0 7px" }}><Capa l={d.livro!} largura={w} sombra={false} /></div>{lados[1].map(lomb)}
      </div>
      <div style={{ position: "absolute", left: 0, bottom: story ? 12 : 0, right: 0, display: "flex", flexDirection: story ? "column" : "row", justifyContent: "space-between", gap: 8 }}>
        <Nota n={d.livro!.nota} cor={pal.acento} t={22} />{d.detalhe ? <p style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>{d.detalhe}</p> : null}
      </div>
    </Base>
  );
}

function Fim(p: P) {
  const { d, pal, story } = p;
  return (
    <Base p={p}>
      <div style={{ ...centro, height: "100%" }}>
        <p style={{ margin: 0, fontFamily: serif, fontSize: story ? 128 : 108, lineHeight: 1, letterSpacing: "-.04em", color: pal.acento }}>fim.</p>
        <p style={{ margin: "22px 0 0", fontSize: 17, lineHeight: 1.4, fontWeight: 500 }}>{tituloLimpo(d.livro!.titulo)}<br />{nomeDePessoa(d.livro!.autor)}</p>
      </div>
    </Base>
  );
}

export const LIMITE_RESENHA: Record<Formato, number> = { story: 460, post: 230 };

function Resenha(p: P) {
  const { d, pal, formato, story } = p;
  const limite = LIMITE_RESENHA[formato];
  const texto = d.resenha.trim();
  const curto = texto.length > limite ? `${texto.slice(0, limite).replace(/\s+\S*$/, "")}…` : texto;
  const tam = story ? (curto.length < 110 ? 27 : curto.length < 240 ? 22 : curto.length < 350 ? 19 : 17) : curto.length < 110 ? 20 : 16;
  return (
    <Base p={p} marca="esquerda">
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16 }}>
        <Capa l={d.livro!} largura={story ? 92 : 68} />
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: "0 0 10px", fontSize: 17, lineHeight: 1.2, fontWeight: 700, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{tituloLimpo(d.livro!.titulo)}</p>
          <Nota n={d.livro!.nota} cor={pal.acento} t={20} />
        </div>
      </div>
      <p style={{ margin: story ? "28px 0 0" : "18px 0 0", fontFamily: serif, fontSize: tam, lineHeight: 1.38, whiteSpace: "pre-line", maxHeight: story ? 338 : 226, overflow: "hidden", overflowWrap: "anywhere" }}>{curto || "Sua resenha aparece aqui."}</p>
    </Base>
  );
}

/** a maior largura em que as capas cabem, contando a linha da nota embaixo de cada uma */
function caber(q: number, w: number, h: number, vao: number, extra: number, max: number) {
  let melhor = { largura: 12, cols: 1 };
  for (let cols = 1; cols <= q; cols++) {
    const linhas = Math.ceil(q / cols);
    const largura = Math.min(max, (w - vao * (cols - 1)) / cols, ((h - vao * (linhas - 1)) / linhas - extra) / 1.5);
    if (largura > melhor.largura) melhor = { largura: Math.floor(largura), cols };
  }
  return melhor;
}

function Capas({ livros, w, h, vao, max, notas, pal }: { livros: LivroSalvo[]; w: number; h: number; vao: number; max: number; notas?: boolean; pal: Paleta }) {
  const { largura, cols } = caber(livros.length, w, h, vao, notas ? 20 : 0, max);
  return (
    <div style={{ width: cols * largura + vao * (cols - 1) + 1, margin: "0 auto", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: vao }}>
      {livros.map((l, i) => (
        <div key={`${l.id}-${i}`} style={{ width: largura }}>
          <Capa l={l} largura={largura} sombra={false} />
          {notas ? <div style={{ height: 20, display: "flex", alignItems: "flex-end", justifyContent: "center" }}><Nota n={l.nota} cor={pal.acento} t={Math.min(15, largura / 7)} /></div> : null}
        </div>
      ))}
    </div>
  );
}

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function Grade({ m, alto, cel }: { m: Mes; alto: number; cel: (dia: number, h: number) => ReactNode }) {
  const antes = new Date(m.ano, m.numero - 1, 1).getDay();
  const total = new Date(m.ano, m.numero, 0).getDate();
  const h = Math.min(66, (alto - 22) / Math.ceil((antes + total) / 7));
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", margin: "0 -6px" }}>
      {SEMANA.map((s) => <span key={s} style={{ textAlign: "center", fontSize: 11, fontWeight: 600, lineHeight: "22px" }}>{s}</span>)}
      {Array.from({ length: antes }, (_, i) => <span key={`v${i}`} />)}
      {Array.from({ length: total }, (_, i) => <div key={i} style={{ height: h, display: "grid", placeItems: "center", fontSize: 13 }}>{cel(i + 1, h)}</div>)}
    </div>
  );
}

const diaDoFim = (l: LivroSalvo) => (l.lidoSoMes || l.lidoSoAno ? 0 : Number(l.lidoEm?.slice(8, 10)));

function Calendario(p: P) {
  const m = p.d.mes!;
  return (
    <Base p={p} marca="esquerda">
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", height: p.story ? 66 : 46 }}>
        <span style={{ fontSize: p.story ? 48 : 34, lineHeight: 1, fontWeight: 500, letterSpacing: "-.05em", color: p.pal.acento }}>{m.nome}</span><b style={{ fontSize: 15 }}>{contar(m.livros.length)}</b>
      </div>
      <Grade m={m} alto={p.story ? 408 : 304} cel={(dia, h) => {
        const fins = m.livros.filter((l) => diaDoFim(l) === dia);
        if (!fins.length) return <span style={{ opacity: 0.7 }}>{dia}</span>;
        const w = Math.min(38, (h - 5) / 1.5);
        return <span style={{ position: "relative", display: "block" }}><Capa l={fins[0]} largura={w} sombra={false} />{fins.length > 1 ? <b style={{ position: "absolute", right: -4, bottom: -3, padding: "0 4px", borderRadius: 8, fontSize: 10, lineHeight: "15px", background: p.pal.acento, color: p.pal.fundo }}>+{fins.length - 1}</b> : null}</span>;
      }} />
    </Base>
  );
}

function Estrelas(p: P) {
  const m = p.d.mes!;
  return (
    <Base p={p} marca="esquerda">
      <p style={{ margin: 0, height: p.story ? 50 : 34, fontSize: 20, fontWeight: 600 }}>{m.nome}</p>
      <Grade m={m} alto={p.story ? 380 : 278} cel={(dia, h) => {
        const fim = m.livros.some((l) => diaDoFim(l) === dia);
        if (!fim && !m.dias.includes(dia)) return <span style={{ width: 5, height: 5, borderRadius: 3, background: p.pal.texto, opacity: 0.3 }} />;
        const t = Math.min(fim ? 31 : 20, h - 4);
        return <span style={{ width: t, height: t, color: p.pal.acento, opacity: fim ? 1 : 0.42 }}><Estrela className="block size-full" /></span>;
      }} />
      <p style={{ position: "absolute", left: 0, bottom: 0, margin: 0, fontSize: 15, fontWeight: 500 }}>{[m.dias.length ? `${m.dias.length} ${m.dias.length === 1 ? "dia" : "dias"} de leitura` : "", contar(m.livros.length)].filter(Boolean).join(", ")}</p>
    </Base>
  );
}

function SoCapas(p: P) {
  const m = p.d.mes!;
  return (
    <Base p={p}>
      <div style={{ ...centro, height: "100%", justifyContent: "flex-start" }}>
        <p style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{m.nome}</p>
        <div style={{ flex: 1, display: "flex", alignItems: "center" }}><Capas livros={m.livros} w={300} h={p.story ? 430 : 310} vao={14} max={150} notas pal={p.pal} /></div>
      </div>
    </Base>
  );
}

/** o cartão sozinho é o adesivo; com a foto atrás, é o modelo Foto */
function Cartao(p: P) {
  const { d, pal, story } = p;
  const m = d.mes;
  const l = d.livro;
  const lido = l?.status === "lido";
  const pe = m ? (m.paginas ? `${m.paginas} páginas` : "") : lido ? d.detalhe : d.pagina;
  return (
      <div style={{ boxSizing: "border-box", padding: 18, borderRadius: 22, background: pal.fundo, color: pal.texto }}>
        {m ? (
          <>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 14 }}><span style={{ fontSize: 36, lineHeight: 1, fontWeight: 500, letterSpacing: "-.05em", color: pal.acento }}>{m.nome}</span><b style={{ fontSize: 15 }}>{contar(m.livros.length)}</b></div>
            <Capas livros={m.livros} w={280} h={story ? 150 : 110} vao={8} max={64} pal={pal} />
          </>
        ) : l ? (
          <div style={{ display: "flex", gap: 16, alignItems: "flex-end" }}>
            <Capa l={l} largura={story ? 92 : 76} sombra={false} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <b style={{ fontSize: 15 }}>{lido ? "terminei" : "lendo agora"}</b>
              <p style={{ margin: "4px 0 10px", fontFamily: "var(--font-sans)", fontWeight: 600, letterSpacing: "-.02em", fontSize: 20, lineHeight: 1.15, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{tituloLimpo(l.titulo)}</p>
              {lido ? <Nota n={l.nota} cor={pal.acento} t={22} /> : d.progresso !== undefined ? <span style={{ fontSize: 36, lineHeight: 1, fontWeight: 500, letterSpacing: "-.04em", color: pal.acento }}>{d.progresso}%</span> : null}
            </div>
          </div>
        ) : null}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 15, fontSize: 13, fontWeight: 500 }}><span>{pe}</span><Marca pal={pal} alto={16} /></div>
      </div>
  );
}

function Foto(p: P) {
  const { d, story } = p;
  return (
    <>
      {d.foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={d.foto} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${d.posicao}% ${d.posicao}%` }} />
      ) : <div style={{ position: "absolute", inset: 0, background: "#77786f", color: "#fff", ...centro, paddingBottom: 160, fontSize: 17, fontWeight: 600 }}>sua foto</div>}
      <div style={{ position: "absolute", left: 22, right: 22, bottom: story ? 56 : 22 }}><Cartao {...p} /></div>
    </>
  );
}

const ARTES: Record<IdModelo, (p: P) => ReactNode> = { minima: Minima, estante: Estante, fim: Fim, resenha: Resenha, calendario: Calendario, estrelas: Estrelas, capas: SoCapas, foto: Foto, adesivo: Cartao };

export const ArteLeitura = forwardRef<HTMLDivElement, { modelo: IdModelo; d: Dados; pal: Paleta; formato: Formato }>(function ArteLeitura({ modelo, ...p }, ref) {
  const Conteudo = ARTES[modelo];
  // o adesivo é só o cartão, com fundo transparente
  if (modelo === "adesivo") return <div ref={ref} style={{ width: 316, fontFamily: "var(--font-sans)", textAlign: "left" }}><Conteudo {...p} alto={ALTURA.story} story /></div>;
  return (
    <div ref={ref} style={{ position: "relative", width: 360, height: ALTURA[p.formato], overflow: "hidden", background: p.pal.fundo, color: p.pal.texto, fontFamily: "var(--font-sans)", textAlign: "left" }}>
      <Conteudo {...p} alto={ALTURA[p.formato]} story={p.formato === "story"} />
    </div>
  );
});
