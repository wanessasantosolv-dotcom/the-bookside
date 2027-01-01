"use client";

import { createContext, forwardRef, useContext, type CSSProperties, type ReactNode } from "react";
import { ALTURA, type Formato } from "@/components/compartilhar/Painel";
import type { Paleta } from "@/components/compartilhar/paletas";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Capa } from "@/components/story/Stories";
import { bandeira } from "@/lib/destaques-leitura";
import styles from "./Retro.module.css";
import mapaMundi from "./mapa-mundi.json";
import type { Tela } from "./telas";

/*
 * As telas da retrospectiva, do mês e do ano: um assunto por tela, cada um com um dos
 * fundos lavados do app. Medidas fixas em 360 de largura, porque a mesma arte vira imagem.
 */

const serif = "var(--font-fraunces), Georgia, serif";
const OURO = "#e9b44c";
const VIDRO = "rgba(255,255,255,.55)";
const n = (v: number) => v.toLocaleString("pt-BR");
const n1 = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const livros = (q: number) => `${n(q)} ${q === 1 ? "livro" : "livros"}`;
const cortar = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
const tipoDe = (id: string) => id.replace(/-?\d+$/, "");

// ───────── cores ─────────

type Fundo = { nome: string; fundo: string; lavado: string; tinta: string; forte: string };
const lavar = (a: string, b: string, c: string) => `radial-gradient(120% 140% at 100% 0,${a},transparent 60%),radial-gradient(120% 120% at 0 100%,${b},transparent 60%),${c}`;
const FUNDOS = {
  amarelo: { nome: "amarelo", fundo: "#fbe3a6", lavado: lavar("#fbeecb", "#f8e2b0", "#fbe3a6"), tinta: "#4a0d1c", forte: "#d99a2b" },
  rosa: { nome: "rosa", fundo: "#eac6dc", lavado: lavar("#f6d6cd", "#f0d9f0", "#eac6dc"), tinta: "#4a0d1c", forte: "#b0567f" },
  azul: { nome: "azul", fundo: "#cfe0ea", lavado: lavar("#d5ebe2", "#cfd8f2", "#cfe0ea"), tinta: "#1c2c48", forte: "#5b7fae" },
  verde: { nome: "verde", fundo: "#dde6bd", lavado: lavar("#eef0c4", "#d3e6d6", "#dde6bd"), tinta: "#2c3a16", forte: "#7d9447" },
  laranja: { nome: "laranja", fundo: "#f6d9bd", lavado: lavar("#f8dcc0", "#f7ecc8", "#f6d9bd"), tinta: "#4a1d0c", forte: "#cf7a45" },
} satisfies Record<string, Fundo>;
export type FundoResumo = keyof typeof FUNDOS;
/** as cores que a pessoa pode escolher para o resumo */
export const FUNDOS_RESUMO = (Object.keys(FUNDOS) as FundoResumo[]).map((id) => ({ id, nome: FUNDOS[id].nome, cor: FUNDOS[id].fundo }));
const COR_DA_TELA: Record<string, FundoResumo> = {
  abertura: "amarelo", livros: "rosa", andamento: "azul", paginas: "azul", meses: "verde", favorito: "laranja", menornota: "azul", favoritados: "rosa",
  genero: "verde", autor: "amarelo", paises: "azul", mulheres: "rosa", novasvozes: "amarelo", decadas: "laranja", formatos: "verde", recordes: "azul",
  frase: "rosa", escrito: "laranja", resumo: "amarelo",
};
const corDe = (id: string, escolhida?: FundoResumo): Fundo => FUNDOS[id === "resumo" && escolhida ? escolhida : COR_DA_TELA[tipoDe(id)] ?? "amarelo"];
export const lavadoDaTela = (id: string, escolhida?: FundoResumo) => corDe(id, escolhida).lavado;
export function paletaClara(id: string, escolhida?: FundoResumo): Paleta {
  const c = corDe(id, escolhida);
  return { fundo: c.fundo, texto: c.tinta, acento: c.tinta, escura: false };
}

// ───────── peças ─────────

/** só a experiência tem movimento; a imagem de compartilhar, não */
const Anima = createContext(false);
type Medidas = { cor: Fundo; compacta: boolean; util: number };

/** o título de sempre: a primeira linha limpa, a segunda na letra serifada */
function Titulo({ a, b, size = 36, centro = false }: { a?: string; b?: string; size?: number; centro?: boolean }) {
  const cabe = (t: string, tam: number) => Math.min(tam, t.length > 46 ? 24 : t.length > 32 ? 28 : tam, 306 / (Math.max(...t.split(/\s+/).map((p) => p.length)) * 0.56));
  return (
    <h2 style={{ margin: 0, textAlign: centro ? "center" : undefined, flex: "none" }}>
      {a ? <span style={{ display: "block", fontSize: cabe(a, size), fontWeight: 600, lineHeight: 1.08, letterSpacing: "-.045em" }}>{a}</span> : null}
      {b ? <i style={{ display: "block", fontFamily: serif, fontSize: cabe(b, size + 4), fontWeight: 400, lineHeight: 1.1, letterSpacing: "-.02em" }}>{b}</i> : null}
    </h2>
  );
}
function Texto({ children, size = 14, style }: { children: ReactNode; size?: number; style?: CSSProperties }) {
  return <p style={{ margin: 0, fontSize: size, fontWeight: 500, lineHeight: 1.4, opacity: 0.8, ...style }}>{children}</p>;
}
const Vao = () => <span aria-hidden style={{ flex: 1, minHeight: 0 }} />;
const Astro = ({ size, cor = OURO }: { size: number; cor?: string }) => <span aria-hidden style={{ display: "block", width: size, height: size, flex: "none" }}><Estrela cor={cor} className="block size-full" /></span>;
function Notas({ valor, size = 24 }: { valor: number; size?: number }) {
  return (
    <span role="img" aria-label={`${n1(valor)} de 5`} style={{ display: "flex", gap: 5 }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const parte = Math.max(0, Math.min(1, valor - i));
        return <span key={i} style={{ position: "relative", width: size, height: size }}><span style={{ position: "absolute", inset: 0, opacity: 0.28 }}><Astro size={size} /></span><span style={{ position: "absolute", inset: 0, width: `${parte * 100}%`, overflow: "hidden" }}><Astro size={size} /></span></span>;
      })}
    </span>
  );
}
type Livro = NonNullable<Tela["livros"]>[number];
const Folha = ({ l, w, i = 0, girar = 0, sombra = true }: { l: Livro; w: number; i?: number; girar?: number; sombra?: boolean }) => <span data-retro-capa style={{ display: "block", flex: "none", animationDelay: `${150 + i * 45}ms` }}><Capa l={l} largura={w} girar={girar} sombra={sombra} /></span>;
/** capas abertas em leque, a primeira na frente */
function Leque({ lista, w }: { lista: Livro[]; w: number }) {
  const abre = lista.length > 4 ? [[0, 0, 0], [-0.27, 0.1, -6], [0.27, 0.1, 6], [-0.52, 0.27, -12], [0.52, 0.27, 12]] : [[0, 0, 0], [-0.42, 0.12, -8], [0.42, 0.12, 8], [-0.72, 0.3, -14]];
  const itens = lista.slice(0, lista.length === 4 ? 3 : 5), dois = itens.length === 2;
  return (
    <div style={{ position: "relative", height: w * 1.9, flex: "none" }}>
      {itens.map((l, i) => ({ l, i })).reverse().map(({ l, i }) => <span key={l.id} style={{ position: "absolute", left: 156 - w / 2 + (dois ? (i ? 0.3 : -0.3) : abre[i][0]) * w, top: abre[i][1] * w }}><Folha l={l} w={w} i={i * 2} girar={dois ? (i ? 8 : -6) : abre[i][2]} /></span>)}
    </div>
  );
}
/** todas as capas, do maior tamanho que couber */
function Parede({ lista, altura }: { lista: Livro[]; altura: number }) {
  let w = 0, colunas = 1;
  for (let c = 1; c <= Math.min(12, lista.length); c++) {
    const linhas = Math.ceil(lista.length / c);
    const x = Math.min((312 - (c - 1) * 9) / c, (altura - (linhas - 1) * 10) / linhas / 1.5, 150);
    if (x > w) { w = x; colunas = c; }
  }
  w = Math.max(12, Math.floor(w));
  return <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px 9px", width: colunas * (w + 9) - 9, margin: "0 auto", flex: "none" }}>{lista.map((l, i) => <Folha key={`${l.id}-${i}`} l={l} w={w} i={i} sombra={w > 40} />)}</div>;
}
function Barras({ dados, cor, total, compacta }: { dados: { nome: string; qtd: number }[]; cor: Fundo; total: number; compacta: boolean }) {
  return (
    <div style={{ display: "grid", gap: compacta ? 10 : 18 }}>
      {dados.map((d, i) => (
        <div key={d.nome}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: compacta ? 14 : 17, fontWeight: 600, letterSpacing: "-.02em" }}><span>{d.nome}</span><span style={{ opacity: 0.7 }}>{n(d.qtd)}</span></div>
          <div style={{ height: compacta ? 8 : 12, borderRadius: 99, marginTop: compacta ? 5 : 8, background: VIDRO, overflow: "hidden" }}><div data-retro-barra-h style={{ height: "100%", width: `${Math.max(4, (d.qtd / Math.max(1, total)) * 100)}%`, borderRadius: 99, background: cor.forte, opacity: Math.max(0.5, 1 - i * 0.16) }} /></div>
        </div>
      ))}
    </div>
  );
}
function Mapa({ paises, cor }: { paises: { codigo?: string; qtd: number }[]; cor: Fundo }) {
  const lidos = new Set(paises.map((p) => p.codigo).filter(Boolean));
  return (
    <svg role="img" aria-label={`mapa com ${paises.length} países`} viewBox={`0 0 ${mapaMundi.w} ${mapaMundi.h}`} style={{ width: "calc(100% + 24px)", margin: "0 -12px", height: "auto", display: "block", flex: "none" }}>
      {mapaMundi.paises.map((p, i) => <path key={i} d={p.d} fill={lidos.has(p.c) ? cor.forte : "#fff"} fillOpacity={lidos.has(p.c) ? 1 : 0.6} stroke={cor.fundo} strokeWidth={0.4} />)}
    </svg>
  );
}
const Pilula = ({ children }: { children: ReactNode }) => <span style={{ display: "inline-flex", gap: 6, alignItems: "center", padding: "7px 12px", borderRadius: 99, background: VIDRO, fontSize: 13, fontWeight: 600 }}>{children}</span>;
const Dado = ({ valor, rotulo, size = 29 }: { valor: string; rotulo: string; size?: number }) => <div style={{ minWidth: 0 }}><b style={{ display: "block", fontSize: size, fontWeight: 600, lineHeight: 1, letterSpacing: "-.045em" }}>{valor}</b><span style={{ display: "block", marginTop: 4, fontSize: 12.5, fontWeight: 500, opacity: 0.75 }}>{rotulo}</span></div>;

// ───────── as telas ─────────

/** os dias do mês: estrela em cada dia com leitura */
function Dias({ dias, ano, mes, compacta }: { dias: { dia: number; leitura: boolean }[]; ano: number; mes: number; compacta: boolean }) {
  const vazios = (new Date(ano, mes, 1).getDay() + 6) % 7, t = compacta ? 19 : 29;
  return (
    <div role="img" aria-label={`${dias.filter((d) => d.leitura).length} dias com leitura`} style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: compacta ? "4px 0" : "10px 0", justifyItems: "center", flex: "none" }}>
      {Array.from({ length: vazios }, (_, i) => <span key={`v${i}`} />)}
      {dias.map((d, i) => <span key={d.dia} data-retro-meta={d.leitura ? "" : undefined} style={{ width: t, height: t, display: "grid", placeItems: "center", animationDelay: `${200 + i * 28}ms` }}>{d.leitura ? <Astro size={t} /> : <i style={{ width: 5, height: 5, borderRadius: 9, background: "currentColor", opacity: 0.25 }} />}</span>)}
    </div>
  );
}
/** uma estante por mês; no app, o mês abre os livros dele */
function Meses({ meses, altura }: { meses: { mes: string; livros: Livro[] }[]; altura: number }) {
  const anima = useContext(Anima);
  const h = Math.max(13, Math.min(36, Math.floor(altura / meses.length) - 6)), w = Math.round(h / 1.5);
  const passo = Math.min(w + 3, (236 - w) / Math.max(1, Math.max(...meses.map((m) => m.livros.length)) - 1));
  return (
    <div style={{ display: "grid", gap: 6 }}>
      {meses.map((m, i) => {
        const abre = anima && m.livros.length > 0;
        return (
          <div key={m.mes} data-retro-mes={abre ? i : undefined} role={abre ? "button" : undefined} tabIndex={abre ? 0 : undefined} aria-label={`${abre ? "Abrir " : ""}${m.mes}: ${livros(m.livros.length)}`} style={{ display: "grid", gridTemplateColumns: "34px 1fr 20px", alignItems: "center", gap: 8, height: h, cursor: abre ? "pointer" : undefined }}>
            <span style={{ fontSize: 13, fontWeight: 600, opacity: m.livros.length ? 1 : 0.5 }}>{m.mes.slice(0, 3).toLowerCase()}</span>
            <span style={{ position: "relative", height: h }}>{m.livros.map((l, j) => <span key={l.id} style={{ position: "absolute", left: j * passo, top: 0 }}><Folha l={l} w={w} i={i * 2 + j} sombra={false} /></span>)}</span>
            <span style={{ fontSize: 13, fontWeight: 600, textAlign: "right", opacity: m.livros.length ? 0.8 : 0.4 }}>{m.livros.length}</span>
          </div>
        );
      })}
    </div>
  );
}
function PaginasPorMes({ meses, cor, altura }: { meses: { mes: string; paginas: number }[]; cor: Fundo; altura: number }) {
  const max = Math.max(1, ...meses.map((m) => m.paginas));
  return (
    <div role="img" aria-label={meses.map((m) => `${m.mes}: ${n(m.paginas)} páginas`).join(", ")} style={{ display: "flex", alignItems: "flex-end", gap: 6, height: altura }}>
      {meses.map((m) => <span key={m.mes} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%", gap: 7 }}>{m.paginas === max ? <Astro size={16} /> : null}<span data-retro-barra-v style={{ display: "block", width: "100%", height: Math.max(5, (m.paginas / max) * (altura - 48)), borderRadius: 7, background: m.paginas ? cor.forte : "#fff", opacity: m.paginas === max ? 1 : 0.5 }} /><span style={{ fontSize: 10.5, fontWeight: 600, opacity: 0.75 }}>{m.mes.slice(0, 3).toLowerCase()}</span></span>)}
    </div>
  );
}
/** o resumo que vai para o compartilhar: os números, as melhores leituras com a nota e os destaques */
function Resumo({ t, compacta, util, quem }: { t: Tela; quem?: string } & Medidas) {
  const m = t.mensal, ficha = t.celeste?.ficha;
  const justo = compacta || util < 500;
  const numeros = m ? [
    { valor: n(m.total || m.andamento), rotulo: m.total ? (m.total === 1 ? "livro" : "livros") : "em andamento" },
    ...(m.paginas !== undefined ? [{ valor: n(m.paginas), rotulo: "páginas" }] : []),
    ...(m.media !== undefined ? [{ valor: n1(m.media), rotulo: "nota média" }] : []),
    ...(m.dias !== undefined ? [{ valor: n(m.dias), rotulo: m.dias === 1 ? "dia lendo" : "dias lendo" }] : []),
  ] : (ficha?.metricas ?? []);
  const notaMaior = m ? m.nota : ficha?.melhores[0]?.nota;
  const todas = m ? m.favoritos : (ficha?.melhores ?? []).map((x) => x.livro);
  // mês sem nota nenhuma: entram as capas do mês
  const comNota = todas.length > 0 && !!notaMaior;
  const fonte = comNota ? todas : t.livros ?? [];
  const capas = fonte.slice(0, fonte.length > 5 ? 4 : 5), resto = fonte.length - capas.length;
  const w = Math.min(justo ? 62 : 92, Math.floor((312 - 12 * (capas.length - 1)) / Math.max(1, capas.length)));
  const genero = m?.generos[0];
  const linhas = (m ? [
    ...(genero && genero.qtd > (m.generos[1]?.qtd ?? 0) ? [{ rotulo: "gênero do mês", valor: genero.nome, sub: livros(genero.qtd) }] : []),
    ...(m.autor ? [{ rotulo: "autoria mais lida", valor: m.autor.nome, sub: livros(m.autor.qtd) }] : []),
    ...(m.foco ? [{ rotulo: "no modo foco", valor: m.foco < 60 ? `${m.foco} min` : `${Math.floor(m.foco / 60)}h${m.foco % 60 ? String(m.foco % 60).padStart(2, "0") : ""}`, sub: undefined }] : []),
    ...(m.total && m.andamento ? [{ rotulo: "em andamento", valor: livros(m.andamento), sub: undefined }] : []),
  ] : (ficha?.destaques ?? []).map((d) => ({ ...d, valor: d.rotulo.startsWith("autoria") ? d.valor : d.valor.charAt(0).toLowerCase() + d.valor.slice(1) }))).slice(0, 4);
  const frase = m && !compacta && linhas.length < 3 ? t.celeste?.frase : undefined;
  return (
    <>
      <h2 style={{ margin: 0, flex: "none", fontSize: justo ? 28 : 36, fontWeight: 600, lineHeight: 1.05, letterSpacing: "-.045em" }}>{m ? m.mes : ficha?.ano ?? t.titulo} <i style={{ fontFamily: serif, fontSize: "1.1em", fontWeight: 400, letterSpacing: "-.02em" }}>{quem ? `de ${cortar(quem, 14)}` : "em livros"}</i></h2>
      <div style={{ display: "flex", justifyContent: numeros.length > 2 ? "space-between" : "flex-start", gap: numeros.length > 2 ? 8 : 34, marginTop: justo ? 13 : 24, flex: "none" }}>{numeros.slice(0, 4).map((d) => <Dado key={d.rotulo} {...d} size={justo ? 22 : 27} />)}</div>
      <Vao />
      {capas.length ? <div style={{ flex: "none" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><i style={{ fontFamily: serif, fontSize: justo ? 17 : 21 }}>{comNota ? (capas.length === 1 ? "melhor leitura" : "melhores leituras") : "leituras do mês"}</i>{resto > 0 ? <Texto size={12.5}>e mais {livros(resto)}</Texto> : null}</div>
        <div style={{ display: "flex", gap: 12, marginTop: justo ? 8 : 12, justifyContent: capas.length === 3 ? "space-between" : "flex-start", alignItems: "center" }}>
          {capas.map((l, i) => <span key={l.id} style={{ display: "grid", justifyItems: "center", gap: justo ? 5 : 9 }}><Folha l={l} w={capas.length > 1 || compacta ? w : justo ? 100 : linhas.length < 2 ? 160 : 112} i={i * 2} />{comNota && capas.length > 1 ? <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: justo ? 12 : 13.5, fontWeight: 600 }}><Astro size={justo ? 12 : 14} />{n1(notaMaior!)}</span> : null}</span>)}
          {capas.length === 1 ? <span style={{ minWidth: 0 }}><i style={{ display: "block", fontFamily: serif, fontSize: capas[0].titulo.length > 28 ? 19 : 25, lineHeight: 1.12 }}>{cortar(capas[0].titulo, 60)}</i>{comNota ? <span style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 9, fontSize: 14, fontWeight: 600 }}><Astro size={15} />{n1(notaMaior!)}</span> : null}</span> : null}
        </div>
      </div> : null}
      <Vao />
      <div style={{ display: "grid", gap: compacta ? 7 : justo ? 8 : 13, flex: "none" }}>
        {linhas.map((d) => (
          <div key={d.rotulo} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: compacta ? 8 : 14 }}>
            <span style={{ flex: "none", fontSize: compacta ? 11 : justo ? 12 : 13.5, fontWeight: 600, lineHeight: 1.3 }}>{d.rotulo}{d.sub ? <span style={{ display: compacta ? "inline" : "block", fontSize: compacta ? 11 : 12, fontWeight: 500, opacity: 0.72 }}>{compacta ? ` · ${d.sub}` : d.sub}</span> : null}</span>
            <i style={{ minWidth: 0, textAlign: "right", fontFamily: serif, fontSize: Math.min(compacta && d.valor.length > 16 ? 14.5 : justo ? 18 : 21, d.valor.length > 34 ? 14 : d.valor.length > 20 ? 17 : 21), lineHeight: 1.12, whiteSpace: d.valor.length <= 24 ? "nowrap" : undefined, overflowWrap: "anywhere" }}>{cortar(d.valor, compacta ? 34 : 56)}</i>
          </div>
        ))}
        {frase ? <i style={{ fontFamily: serif, fontSize: 17, lineHeight: 1.28 }}>“{cortar(frase, 90)}”</i> : null}
      </div>
    </>
  );
}

function Conteudo({ t, quem, ...m }: { t: Tela; quem?: string } & Medidas) {
  const { cor, compacta, util } = m;
  const id = tipoDe(t.id), c = t.celeste ?? {}, d = t.mensal, lista = t.livros ?? [];
  const S = compacta ? 27 : 36;
  const apelido = c.perfil ? <Texto size={compacta ? 12.5 : 14.5}>você é <i style={{ fontFamily: serif, fontSize: compacta ? 15 : 18, opacity: 1 }}>{c.perfil.apelido.charAt(0).toLowerCase() + c.perfil.apelido.slice(1)}</i></Texto> : null;

  if (id === "resumo") return <Resumo t={t} quem={quem} {...m} />;
  if (id === "abertura") return <>
    <Vao />{lista.length ? <Leque lista={lista} w={compacta ? 92 : 138} /> : null}<Vao />
    <Titulo a={`seu ${d ? d.mes : c.ano}`} b="em livros" size={compacta ? 34 : 46} />
    <Texto style={{ marginTop: 10 }}>{d ? (d.total ? `${livros(d.total)}, um mês inteiro.` : "as leituras que te acompanharam.") : "cada história que passou por aqui."}</Texto><Vao />
  </>;
  if (id === "livros" || id === "andamento") {
    const q = d ? (id === "livros" ? d.total : d.andamento) : c.total ?? lista.length;
    const meta = c.meta ? Math.round((q / c.meta) * 100) : null;
    return <>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, flex: "none" }}><span style={{ fontSize: compacta ? 72 : 108, fontWeight: 600, lineHeight: 0.86, letterSpacing: "-.07em" }}>{n(q)}</span><Titulo a={q === 1 ? "livro" : "livros"} b={id === "andamento" ? "em andamento" : q === 1 ? "terminado" : "terminados"} size={compacta ? 20 : 24} /></div>
      {meta ? <Texto style={{ marginTop: 12 }}>{meta >= 100 ? `a meta era ${n(c.meta!)}. você foi além.` : `${meta}% da meta de ${n(c.meta!)}`}</Texto> : null}
      <Vao /><Parede lista={lista} altura={util - (compacta ? 100 : 160)} /><Vao />
    </>;
  }
  if (id === "paginas") {
    const total = d ? d.paginas : c.paginas, media = d ? d.paginasPorLivro : c.media;
    return <>
      <Titulo a={total !== undefined ? `${n(total)} páginas` : "no seu"} b={total === undefined ? "ritmo" : d?.dias !== undefined ? `em ${d.dias} ${d.dias === 1 ? "dia" : "dias"}` : "viradas"} size={S} />
      <Texto style={{ marginTop: 10 }}>{d?.calendario ? "cada estrela é um dia em que você leu." : media ? `em média, ${n(Math.round(media))} por livro.` : "uma de cada vez."}</Texto><Vao />
      {d?.calendario ? <Dias dias={d.calendario} ano={d.ano} mes={d.indice} compacta={compacta} /> : c.paginasMes?.some((x) => x.paginas) ? <PaginasPorMes meses={c.paginasMes} cor={cor} altura={Math.min(compacta ? 190 : 270, util - 130)} /> : lista.length ? <div style={{ display: "grid", justifyItems: "center" }}><Folha l={lista[0]} w={compacta ? 90 : 150} /></div> : null}
      <Vao />
      {d?.foco ? <Texto>{d.foco < 60 ? `${d.foco} min` : `${Math.floor(d.foco / 60)}h${d.foco % 60 ? String(d.foco % 60).padStart(2, "0") : ""}`} no modo foco</Texto> : c.sequencia && c.sequencia > 1 ? <Texto>a maior sequência foi de <i style={{ fontFamily: serif, fontSize: 17 }}>{c.sequencia} dias seguidos</i></Texto> : null}
    </>;
  }
  if (id === "meses") return <><Titulo a={t.titulo} b={t.texto} size={compacta ? 23 : 32} /><Vao /><Meses meses={c.mesesCapas ?? []} altura={util - (compacta ? 72 : 108)} /><Vao /></>;
  if (id === "favorito" || id === "menornota") {
    const um = lista.length === 1, parte = d && d.partes && d.partes > 1 ? ` · ${d.parte} de ${d.partes}` : "";
    const sobre = id === "menornota" ? (um ? "a menor nota" : "com a menor nota") : um ? `o livro do seu ${d ? "mês" : "ano"}` : `com a maior nota do ${d ? "mês" : "ano"}`;
    return <>
      <Vao />{um ? <div style={{ display: "grid", justifyItems: "center" }}><Folha l={lista[0]} w={compacta ? 118 : 214} /></div> : <Parede lista={lista} altura={util - (compacta ? 130 : 210)} />}<Vao />
      <div style={{ textAlign: "center" }}><Texto>{sobre}{parte}</Texto><div style={{ margin: "4px 0 12px" }}><Titulo b={um ? cortar(lista[0].titulo, 70) : livros(c.total ?? lista.length)} size={compacta ? 26 : 38} centro /></div><span style={{ display: "flex", justifyContent: "center" }}>{t.nota ? <Notas valor={t.nota} size={compacta ? 19 : 25} /> : null}</span></div><Vao />
    </>;
  }
  if (id === "favoritados") return <><Titulo a="os que você" b="favoritou" size={S} /><Vao /><Parede lista={lista} altura={util - (compacta ? 90 : 130)} /><Vao /></>;
  if (id === "genero") {
    const todos: { nome: string; qtd: number }[] = d ? d.generos : c.generos ?? [];
    const so = todos[0] && todos[0].qtd > (todos[1]?.nome === "outros gêneros" ? 0 : todos[1]?.qtd ?? 0) ? todos[0] : undefined;
    const capas = d?.autor ? d.autor.livros : c.generos?.[0]?.livros ?? [];
    return <>
      <Titulo a={`${d ? d.mes : c.ano} foi`} b={so ? `de ${so.nome}` : "de tudo um pouco"} size={S} />{apelido ? <div style={{ marginTop: 8 }}>{apelido}</div> : null}<Vao />
      <Barras dados={todos.slice(0, compacta ? 4 : 5)} cor={cor} total={Math.max(1, ...todos.map((g) => g.qtd)) * 1.12} compacta={compacta || util < 520} /><Vao />
      {capas.length ? <div style={{ display: "flex", alignItems: "center", gap: 9 }}>{capas.slice(0, 4).map((l, i) => <Folha key={l.id} l={l} w={compacta ? 34 : 50} i={i} />)}{d?.autor ? <Texto size={13} style={{ marginLeft: 4 }}>{d.autor.qtd} de {d.autor.nome}</Texto> : null}</div> : null}
    </>;
  }
  if (id === "autor") return <><Titulo a="quem te acompanhou" b={t.titulo} size={compacta ? 25 : 32} />{apelido ? <div style={{ marginTop: 8 }}>{apelido}</div> : null}<Vao /><Parede lista={lista} altura={util - (compacta ? 120 : 190)} /><Vao /><Texto>{t.texto}</Texto></>;
  if (id === "paises") {
    const p = c.paises ?? [], cabem = compacta ? 4 : 9;
    return <><Titulo a={livrosDoMundo(p.length)} b={p.length === 1 ? "nas suas leituras" : "em um ano"} size={S} />{apelido ? <div style={{ marginTop: 8 }}>{apelido}</div> : null}<Vao />{compacta && util < 250 ? null : <Mapa paises={p} cor={cor} />}<Vao />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>{p.slice(0, cabem).map((x) => <Pilula key={x.nome}>{bandeira(x.codigo)} {x.nome}<span style={{ opacity: 0.65 }}>{x.qtd}</span></Pilula>)}{p.length > cabem ? <Pilula>+{p.length - cabem}</Pilula> : null}</div></>;
  }
  if (id === "mulheres") return <>
    <Titulo a={`${livros(c.mulheres ?? 0)}`} b={c.mulheres === 1 ? "escrito por mulher" : "escritos por mulheres"} size={S} />{apelido ? <div style={{ marginTop: 8 }}>{apelido}</div> : null}<Vao />
    <div style={{ display: "flex", flexWrap: "wrap", gap: compacta ? 7 : 11, justifyContent: "center" }} role="img" aria-label={`${c.mulheres} de ${c.total2}`}>{Array.from({ length: Math.min(70, c.total2 ?? 0) }, (_, i) => <span key={i} data-retro-meta style={{ animationDelay: `${180 + i * 24}ms`, opacity: 1 }}><Astro size={compacta ? 20 : (c.total2 ?? 0) > 40 ? 24 : 34} cor={i < ((c.mulheres ?? 0) / Math.max(1, c.total2 ?? 1)) * Math.min(70, c.total2 ?? 0) ? cor.forte : "#fff"} /></span>)}</div><Vao />
    <Texto>{c.pct}% das leituras com autoria identificada.</Texto></>;
  if (id === "novasvozes") {
    const nomes = c.nomes ?? [], tam = nomes.length <= 8 ? 24 : nomes.length <= 16 ? 20 : nomes.length <= 30 ? 16 : 13, cabem = compacta ? 12 : 60;
    return <><Titulo a={`${n(c.novas ?? 0)} ${c.novas === 1 ? "voz nova" : "vozes novas"}`} b="na sua estante" size={S} />{apelido ? <div style={{ marginTop: 8 }}>{apelido}</div> : null}<Vao />
      <p style={{ margin: 0, fontFamily: serif, fontStyle: "italic", fontSize: compacta ? Math.min(16, tam) : tam, lineHeight: 1.42 }}>{nomes.slice(0, cabem).join(", ")}{nomes.length > cabem ? ` e mais ${nomes.length - cabem}` : ""}.</p><Vao /><Texto>autorias que você leu pela primeira vez neste ano.</Texto></>;
  }
  if (id === "decadas") return <><Titulo a="de que tempo" b="são seus livros" size={S} />{apelido ? <div style={{ marginTop: 8 }}>{apelido}</div> : null}<Vao /><Barras dados={c.decadas ?? []} cor={cor} total={Math.max(1, ...(c.decadas ?? []).map((g) => g.qtd)) * 1.12} compacta={compacta} /><Vao />{c.perfil?.extra ? <Texto>{c.perfil.extra}.</Texto> : null}</>;
  if (id === "formatos") return <><Titulo a="do seu" b="jeito de ler" size={S} />{apelido ? <div style={{ marginTop: 8 }}>{apelido}</div> : null}<Vao /><Barras dados={(c.formatos ?? []).slice(0, 5)} cor={cor} total={Math.max(1, ...(c.formatos ?? []).map((g) => g.qtd)) * 1.12} compacta={compacta} /><Vao /></>;
  if (id === "recordes") {
    const r = (c.recordes ?? []).slice(0, compacta ? 4 : 6), w = Math.min(44, Math.floor((util - (compacta ? 70 : 110)) / Math.max(1, r.length) / 1.5 - 9));
    return <><Titulo a="os recordes" b="do seu ano" size={compacta ? 25 : S} /><Vao /><div style={{ display: "grid", gap: compacta ? 8 : 13 }}>{r.map((x, i) => <div key={x.rotulo} style={{ display: "flex", alignItems: "center", gap: 14 }}><Folha l={x.livro} w={w} i={i * 2} /><div style={{ minWidth: 0 }}><Texto size={12.5}>{x.rotulo}</Texto><b style={{ display: "block", fontSize: compacta ? 16 : 19, fontWeight: 600, letterSpacing: "-.03em", lineHeight: 1.15 }}>{x.valor.replace(" ★", x.valor.startsWith("1 ") ? " estrela" : " estrelas")}</b><i style={{ display: "block", fontFamily: serif, fontSize: 14, lineHeight: 1.2 }}>{x.qtd > 1 ? `${livros(x.qtd)} empatados` : cortar(x.livro.titulo, 34)}</i></div></div>)}</div><Vao /></>;
  }
  if (id === "frase" || id === "escrito") {
    const texto = (t.escrito ?? "").replace(/^[“"]|[”"]$/g, ""), l = lista[0];
    // a letra diminui até a frase caber inteira
    const limite = util - (compacta ? 110 : 150);
    let tam = compacta ? 27 : 42;
    while (tam > 12 && Math.ceil((texto.length * tam * 0.5) / 296) * tam * 1.2 > limite) tam -= 1;
    return <><Texto>{t.sobre}</Texto><Vao /><i style={{ fontFamily: serif, fontSize: tam, lineHeight: 1.18, letterSpacing: "-.02em", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{texto}</i><Vao />
      <div style={{ display: "flex", alignItems: "center", gap: 13 }}>{l ? <Folha l={l} w={compacta ? 36 : 50} /> : null}<div style={{ minWidth: 0 }}><b style={{ display: "block", fontSize: 14.5, fontWeight: 600, lineHeight: 1.3 }}>{l ? cortar(l.titulo, 60) : t.texto}</b>{c.autor ? <Texto size={13}>{c.autor}</Texto> : null}</div></div></>;
  }
  return <><Vao /><Titulo a={t.sobre} b={t.titulo} size={S} />{lista.length ? <Parede lista={lista} altura={util - 160} /> : null}<Vao /></>;
}
const livrosDoMundo = (q: number) => `${q} ${q === 1 ? "país" : "países"}`;

export const ArteClara = forwardRef<HTMLDivElement, { t: Tela; formato: Formato; periodo: string; quem?: string; fundoResumo?: FundoResumo; animar?: boolean; altura?: number; reservaTopo?: number; reservaBase?: number }>(function ArteClara({ t, formato, periodo, quem, fundoResumo, animar = false, altura, reservaTopo, reservaBase }, ref) {
  const cor = corDe(t.id, fundoResumo);
  const H = altura ?? ALTURA[formato];
  const topo = reservaTopo ?? (formato === "post" ? 52 : 74), base = reservaBase ?? (formato === "post" ? 20 : 30);
  const util = H - topo - base;
  return (
    <Anima.Provider value={animar}>
      <div ref={ref} className={animar ? styles.movimento : undefined} style={{ position: "relative", width: 360, height: H, boxSizing: "border-box", overflow: "hidden", padding: `${topo}px 24px ${base}px`, background: animar ? undefined : cor.lavado, color: cor.tinta, fontFamily: "var(--font-manrope), sans-serif" }}>
        {animar ? null : <div style={{ position: "absolute", top: formato === "post" ? 18 : 30, left: 24, right: 24, display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12.5, fontWeight: 600 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-fixa src="/brand/wordmark-bordo.png" alt="bookside" style={{ height: 20, width: "auto" }} />
          <span>{periodo}</span>
        </div>}
        <div data-retro-conteudo style={{ height: "100%", display: "flex", flexDirection: "column" }}><Conteudo t={t} quem={quem} cor={cor} compacta={formato === "post" || util < 420} util={util} /></div>
      </div>
    </Anima.Provider>
  );
});
