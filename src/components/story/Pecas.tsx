"use client";

/*
 * As peças do editor de compartilhamento: quatro modelos com direção própria
 * (editorial, ex-líbris, contracapa, memórias), cada um com paletas próprias e
 * três formatos (story 1080×1920, vertical 1080×1350, quadrado 1080×1080).
 * Desenhadas a 360 px de largura e exportadas a 3× (só a arte, nunca a tela).
 * Tudo vem de dados reais; o que falta simplesmente não aparece.
 */
import { forwardRef, type CSSProperties, type ReactNode } from "react";
import { Capa } from "@/components/story/Stories";
import type { LivroSalvo } from "@/lib/perfil-store";

export type Formato = "story" | "vertical" | "quadrado";
export const FORMATOS: { id: Formato; nome: string; alto: number; px: string }[] = [
  { id: "story", nome: "Story", alto: 640, px: "1080 × 1920" },
  { id: "vertical", nome: "Vertical", alto: 450, px: "1080 × 1350" },
  { id: "quadrado", nome: "Quadrado", alto: 360, px: "1080 × 1080" },
];

export type Modelo = "editorial" | "exlibris" | "contracapa" | "memorias";
export type Paleta = { id: string; nome: string; fundo: string; texto: string; suave: string; destaque: string; bloco: string; papel: string };

const P = (id: string, nome: string, fundo: string, texto: string, suave: string, destaque: string, bloco: string, papel: string): Paleta => ({ id, nome, fundo, texto, suave, destaque, bloco, papel });

export const MODELOS: { id: Modelo; nome: string; descricao: string; paletas: Paleta[] }[] = [
  {
    id: "editorial",
    nome: "Editorial",
    descricao: "revista literária, hierarquia assimétrica",
    paletas: [
      P("creme", "creme", "#F8F4EE", "#38252C", "#6E5C62", "#692536", "#E8D2D8", "#FCFAF6"),
      P("azul", "azul vintage", "#DCE3F0", "#2B2440", "#5A5772", "#4D5FA3", "#8297D1", "#F4F6FA"),
      P("bordo", "bordô", "#692536", "#F8F4EE", "#ECAABB", "#F1DFA0", "#54202F", "#7A2E41"),
    ],
  },
  {
    id: "exlibris",
    nome: "Ex-líbris",
    descricao: "moldura, selo e tipografia clássica",
    paletas: [
      P("vinho-rosa", "bordô e rosa", "#721426", "#F6A5C7", "#F6A5C7", "#F6A5C7", "#721426", "#721426"),
      P("manteiga", "manteiga", "#F1DFA0", "#38252C", "#6B5530", "#692536", "#F8F4EE", "#F7EBC0"),
      P("rosa", "rosa", "#E8D2D8", "#38252C", "#6E5C62", "#692536", "#F8F4EE", "#F3E5E9"),
      P("noite", "marrom vinho", "#38252C", "#F8F4EE", "#D8A8B6", "#F1DFA0", "#4A3139", "#43303A"),
    ],
  },
  {
    id: "contracapa",
    nome: "Contracapa",
    descricao: "blocos de cor e formas dos anos 70",
    paletas: [
      P("citrico", "cítrico e bordô", "#E8E9AF", "#721426", "#654D3F", "#721426", "#721426", "#F6A5C7"),
      P("azul-rosa", "azul e rosa", "#8297D1", "#1F1B33", "#2F2A4A", "#F8F4EE", "#ECAABB", "#F1DFA0"),
      P("bordo-manteiga", "bordô e manteiga", "#F1DFA0", "#38252C", "#5E4A2C", "#692536", "#692536", "#8297D1"),
    ],
  },
  {
    id: "memorias",
    nome: "Memórias",
    descricao: "foto instantânea e anotação à mão",
    paletas: [
      P("papel", "papel", "#EFE7DD", "#38252C", "#6E5C62", "#692536", "#FFFFFF", "#D5DD76"),
      P("rosa", "rosa antigo", "#EAD8D9", "#38252C", "#6E5C62", "#692536", "#FFFFFF", "#8297D1"),
      P("azul", "azul suave", "#DCE3F0", "#2B2440", "#5A5772", "#692536", "#FFFFFF", "#ECAABB"),
    ],
  },
];

const paletasLeitura = [
  P("claro", "creme", "#F8F2EB", "#721426", "#75555A", "#721426", "#E5D6CA", "#F8F2EB"),
  P("escuro", "bordô escuro", "#390913", "#FFF3E5", "#E6C7C5", "#FFF3E5", "#75424B", "#390913"),
];
export const MODELOS_LEITURA: typeof MODELOS = [
  { id: "editorial", nome: "Minimalista", descricao: "Capa em destaque", paletas: paletasLeitura },
  { id: "exlibris", nome: "Fotográfico", descricao: "Sua foto de fundo", paletas: [paletasLeitura[1], paletasLeitura[0]] },
  { id: "contracapa", nome: "Adesivo", descricao: "Cartão compacto", paletas: paletasLeitura },
];

export const MODELOS_FINALIZADA: typeof MODELOS = [
  { id: "editorial", nome: "Minimalista", descricao: "Capa e avaliação", paletas: paletasLeitura },
  { id: "exlibris", nome: "Fotográfico", descricao: "Sua foto e resenha", paletas: [paletasLeitura[1], paletasLeitura[0]] },
  { id: "contracapa", nome: "Adesivo", descricao: "Avaliação compacta", paletas: paletasLeitura },
];

const paletasMes = [
  ...paletasLeitura,
  P("rosa", "rosa", "#F6DCE5", "#721426", "#80515F", "#721426", "#DAB7C5", "#F6DCE5"),
  P("oliva", "oliva", "#444B37", "#F4EEDB", "#D9D9BD", "#F4EEDB", "#747A62", "#444B37"),
  P("manteiga", "manteiga", "#F4E9BB", "#51472C", "#746746", "#51472C", "#D8C990", "#F4E9BB"),
  P("grafite", "grafite", "#282625", "#F8F2EB", "#D4CAC3", "#F8F2EB", "#595553", "#282625"),
];
export const MODELOS_MES: typeof MODELOS = [
  { id: "editorial", nome: "Edição mensal", descricao: "Grade de capas e avaliações", paletas: paletasMes },
  { id: "contracapa", nome: "Calendário literário", descricao: "Agenda de leitura", paletas: paletasMes },
  { id: "exlibris", nome: "Balanço literário", descricao: "Números e destaque do mês", paletas: paletasMes },
];

export function capacidadeMes(modelo: Modelo, formato: Formato) {
  if (modelo !== "editorial") return 1;
  return formato === "story" ? 9 : formato === "vertical" ? 6 : 4;
}

export type EventoCalendario = { livro: LivroSalvo; tipo: "inicio" | "leitura" | "fim" };

/** o conteúdo de uma peça, igual para todos os modelos */
export type Conteudo = {
  /** frase editorial do evento (ex.: "mais uma última página.") */
  chamada: string;
  tipo?: "lendo" | "mes" | "terminei";
  foto?: string;
  mes?: { ano: number; numero: number; nome: string };
  calendario?: Record<number, EventoCalendario[]>;
  paginaMes?: number;
  mostrarNotasMes?: boolean;
  favoritoMes?: LivroSalvo;
  destaqueMes?: string;
  livro?: LivroSalvo;
  /** para o mês: as capas */
  livros?: LivroSalvo[];
  /** linha de contexto (ex.: "novembro de 2026") */
  contexto?: string;
  mostrarCapa: boolean;
  mostrarTitulo: boolean;
  mostrarAutor: boolean;
  nota?: number;
  /** pares rótulo/valor já filtrados (páginas, datas, duração, livros no ano…) */
  dados: { rotulo: string; valor: string }[];
  trecho?: { tipo: "citação" | "resenha"; texto: string };
  progresso?: number;
  leitor?: string;
};

const serif = "var(--font-fraunces), Georgia, serif";
const sans = "var(--font-manrope), system-ui, sans-serif";
const maquina = "var(--font-special-elite), 'Courier New', monospace";
const estrelas = (n?: number) => (n ? "★".repeat(Math.floor(n)) + (n % 1 ? "½" : "") : "");
const tamTitulo = (t: string, base: number) => Math.round(t.length > 48 ? base * 0.62 : t.length > 30 ? base * 0.76 : t.length > 18 ? base * 0.88 : base);
const clamp = (linhas: number): CSSProperties => ({ display: "-webkit-box", WebkitLineClamp: linhas, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" });

function Assinatura({ cor, claro }: { cor: string; claro?: boolean }) {
  // a marca oficial, pequena e discreta
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={claro ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="the bookside" style={{ height: 13, width: "auto", opacity: 0.9, filter: claro ? undefined : undefined, color: cor }} />
  );
}

const ehEscura = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 140;
};

/** capas do mês: uma grade arrumada que ocupa a largura toda (com "+N" quando sobram) */
function CapasDoMes({ livros, largura, formato, cor }: { livros: LivroSalvo[]; largura: number; formato: Formato; cor: string }) {
  const max = formato === "story" ? 6 : 3;
  const mostrar = livros.slice(0, livros.length > max ? max - 1 : max);
  const resto = livros.length - mostrar.length;
  const colunas = mostrar.length + (resto ? 1 : 0) <= 4 && formato !== "story" ? Math.max(2, mostrar.length + (resto ? 1 : 0)) : 3;
  const gap = 10;
  const w = Math.floor((largura - gap * (colunas - 1)) / colunas);
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas}, ${w}px)`, gap, justifyContent: "center" }}>
      {mostrar.map((l, i) => (
        <Capa key={l.id} l={l} largura={w} girar={[-2, 1.5, -1, 2, -1.5, 1][i % 6]} />
      ))}
      {resto ? (
        <div style={{ width: w, aspectRatio: "2 / 3", border: `1px dashed ${cor}`, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: serif, fontStyle: "italic", fontSize: 22, color: cor }}>+{resto}</div>
      ) : null}
    </div>
  );
}

/** capa de um livro (ou, no mês, a grade de capas) */
function Capas({ c, largura, girar = 0, sombra = true, formato = "story", cor = "#692536" }: { c: Conteudo; largura: number; girar?: number; sombra?: boolean; formato?: Formato; cor?: string }) {
  if (c.livros?.length) return <CapasDoMes livros={c.livros} largura={308} formato={formato} cor={cor} />;
  return c.livro ? <Capa l={c.livro} largura={largura} girar={girar} sombra={sombra} /> : null;
}

function Dados({ c, cor, suave, fio, centro }: { c: Conteudo; cor: string; suave: string; fio: string; centro?: boolean }) {
  if (!c.dados.length && !c.nota) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: centro ? "center" : "flex-start", gap: "6px 16px", borderTop: `1px solid ${fio}`, paddingTop: 8 }}>
      {c.nota ? (
        <span style={{ fontSize: 13, color: cor, letterSpacing: 1 }}>
          {estrelas(c.nota)}
        </span>
      ) : null}
      {c.dados.map((d) => (
        <span key={d.rotulo} style={{ fontSize: 9.5, color: suave, fontFamily: sans }}>
          <span style={{ textTransform: "uppercase", letterSpacing: ".12em", fontSize: 7.5, display: "block" }}>{d.rotulo}</span>
          <span style={{ color: cor, fontWeight: 600, fontSize: 11 }}>{d.valor}</span>
        </span>
      ))}
    </div>
  );
}

function Trecho({ c, cor, suave, linhas = 4, centro }: { c: Conteudo; cor: string; suave: string; linhas?: number; centro?: boolean }) {
  if (!c.trecho) return null;
  return (
    <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 13, lineHeight: 1.35, color: cor, textAlign: centro ? "center" : "left", ...clamp(linhas) }}>
      “{c.trecho.texto}”
      <span style={{ display: "block", fontStyle: "normal", fontFamily: sans, fontSize: 8, letterSpacing: ".14em", textTransform: "uppercase", color: suave, marginTop: 4 }}>{c.trecho.tipo === "citação" ? "palavras que guardei" : "da minha resenha"}</span>
    </p>
  );
}

function Progresso({ c, cor, fundo }: { c: Conteudo; cor: string; fundo: string }) {
  if (c.progresso === undefined) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ flex: 1, height: 4, borderRadius: 4, background: fundo, overflow: "hidden" }}>
        <span style={{ display: "block", height: "100%", width: `${c.progresso}%`, background: cor }} />
      </span>
      <span style={{ fontSize: 11, fontWeight: 700, color: cor, fontFamily: sans }}>{c.progresso}%</span>
    </div>
  );
}

type Props = { c: Conteudo; formato: Formato; paleta: Paleta };

/** a base: tamanho do formato e área segura dos stories */
const Base = forwardRef<HTMLDivElement, { formato: Formato; fundo: string; children: ReactNode; estilo?: CSSProperties }>(function Base({ formato, fundo, children, estilo }, ref) {
  const alto = FORMATOS.find((f) => f.id === formato)!.alto;
  const seguro = formato === "story" ? { paddingTop: 54, paddingBottom: 64 } : { paddingTop: 26, paddingBottom: 24 };
  return (
    <div ref={ref} style={{ width: 360, height: alto, background: fundo, position: "relative", overflow: "hidden", fontFamily: sans, display: "flex", flexDirection: "column", paddingLeft: 26, paddingRight: 26, ...seguro, ...estilo }}>
      {children}
    </div>
  );
});

/* ───────── editorial ───────── */

const Editorial = forwardRef<HTMLDivElement, Props>(function Editorial({ c, formato, paleta: p }, ref) {
  const curto = formato === "quadrado";
  const titulo = c.livro?.titulo ?? c.contexto ?? "";
  const fio = ehEscura(p.fundo) ? "rgba(248,244,238,.28)" : "rgba(56,37,44,.18)";
  return (
    <Base ref={ref} formato={formato} fundo={p.fundo}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: `1px solid ${fio}`, paddingBottom: 6, fontSize: 8, letterSpacing: ".2em", textTransform: "uppercase", color: p.suave, fontWeight: 600 }}>
        <span>{c.contexto ?? "edição pessoal"}</span>
        <span>nº {new Date().getFullYear()}</span>
      </div>
      <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: curto ? 24 : 30, lineHeight: 1.08, color: p.destaque, marginTop: curto ? 12 : 22, ...clamp(2) }}>{c.chamada}</p>
      {c.livros?.length ? (
        <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", marginTop: curto ? 10 : 18 }}>
          {c.mostrarCapa ? <Capas c={c} largura={0} formato={formato} cor={p.destaque} /> : null}
        </div>
      ) : (
      <div style={{ display: "flex", flexDirection: formato === "story" ? "column" : "row", gap: curto ? 12 : 16, marginTop: curto ? 10 : 18, flex: 1, minHeight: 0, alignItems: "center", justifyContent: "center" }}>
        {c.mostrarCapa ? <div style={{ flex: "none" }}><Capas c={c} largura={formato === "story" ? 142 : curto ? 98 : 120} sombra={false} /></div> : null}
        <div style={{ minWidth: 0, flex: formato === "story" ? "none" : 1, width: formato === "story" ? "100%" : undefined, display: "flex", flexDirection: "column", gap: 6, textAlign: formato === "story" ? "center" : "left" }}>
          {c.mostrarTitulo && c.livro ? <p style={{ fontFamily: serif, fontSize: tamTitulo(titulo, curto ? 20 : 25), lineHeight: 1.1, color: p.texto, ...clamp(3) }}>{titulo}</p> : null}
          {c.mostrarAutor && c.livro ? <p style={{ fontSize: 10, color: p.suave, fontWeight: 500, ...clamp(2) }}>{c.livro.autor}</p> : null}
          <Progresso c={c} cor={p.destaque} fundo={fio} />
          {formato !== "quadrado" ? <Trecho c={c} cor={p.texto} suave={p.suave} linhas={formato === "story" ? 2 : 3} centro={formato === "story"} /> : null}
        </div>
      </div>
      )}
      <Dados c={c} cor={p.texto} suave={p.suave} fio={fio} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
        <span style={{ fontSize: 8, color: p.suave, letterSpacing: ".14em", textTransform: "uppercase" }}>{c.leitor ? `@${c.leitor}` : ""}</span>
        <Assinatura cor={p.destaque} claro={ehEscura(p.fundo)} />
      </div>
    </Base>
  );
});

/* ───────── ex-líbris ───────── */

const ExLibris = forwardRef<HTMLDivElement, Props>(function ExLibris({ c, formato, paleta: p }, ref) {
  const curto = formato === "quadrado";
  const titulo = c.livro?.titulo ?? c.contexto ?? "";
  return (
    <Base ref={ref} formato={formato} fundo={p.fundo}>
      <div style={{ position: "relative", flex: 1, border: `1.5px solid ${p.destaque}`, outline: `1px solid ${p.destaque}`, outlineOffset: 4, borderRadius: "100px 100px 8px 8px / 55px 55px 8px 8px", display: "flex", flexDirection: "column", alignItems: "center", padding: curto ? "18px 18px 12px" : "30px 22px 18px", textAlign: "center", background: p.papel }}>
        <p style={{ fontFamily: serif, fontSize: 9, letterSpacing: ".4em", color: p.suave, textTransform: "uppercase" }}>ex · libris</p>
        <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: curto ? 18 : 22, color: p.destaque, marginTop: 4, ...clamp(2) }}>{c.chamada}</p>
        <span style={{ color: p.destaque, fontSize: 10, letterSpacing: 6, margin: "6px 0" }}>✦ ✦ ✦</span>
        {c.mostrarCapa ? (
          <div style={{ padding: 6, border: `1px solid ${p.destaque}`, borderRadius: 4, marginTop: 4 }}>
            {c.livros?.length ? <div style={{ width: 250 }}><CapasDoMes livros={c.livros} largura={250} formato={formato} cor={p.destaque} /></div> : <Capas c={c} largura={formato === "story" ? 132 : curto ? 74 : 96} sombra={false} />}
          </div>
        ) : null}
        {c.mostrarTitulo && c.livro ? <p style={{ fontFamily: serif, fontSize: tamTitulo(titulo, curto ? 17 : 21), lineHeight: 1.1, color: p.texto, marginTop: 12, ...clamp(3) }}>{titulo}</p> : null}
        {c.mostrarAutor && c.livro ? <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 11, color: p.suave, marginTop: 3 }}>{c.livro.autor}</p> : null}
        <div style={{ marginTop: "auto", width: "100%" }}>
          {formato === "story" ? <Trecho c={c} cor={p.texto} suave={p.suave} linhas={3} centro /> : null}
          <div style={{ marginTop: 8 }}>
            <Progresso c={c} cor={p.destaque} fundo={p.fundo} />
          </div>
          <Dados c={c} cor={p.texto} suave={p.suave} fio={p.destaque} centro />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 12 }}>
        <Assinatura cor={p.destaque} claro={ehEscura(p.fundo)} />
      </div>
    </Base>
  );
});

/* ───────── contracapa ───────── */

const Contracapa = forwardRef<HTMLDivElement, Props>(function Contracapa({ c, formato, paleta: p }, ref) {
  const curto = formato === "quadrado";
  const titulo = c.livro?.titulo ?? c.contexto ?? "";
  const alto = FORMATOS.find((f) => f.id === formato)!.alto;
  return (
    <Base ref={ref} formato={formato} fundo={p.fundo}>
      {/* blocos e formas */}
      <span aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: alto * 0.42, background: p.bloco }} />
      <span aria-hidden style={{ position: "absolute", right: -50, top: alto * 0.2, width: 190, height: 190, borderRadius: "50%", background: p.papel }} />
      <span aria-hidden style={{ position: "absolute", left: 26, bottom: alto * 0.42 - 6, width: 120, height: 12, background: p.destaque }} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        <p style={{ fontFamily: sans, fontWeight: 800, fontSize: curto ? 24 : 30, lineHeight: 1.02, letterSpacing: "-.02em", color: p.destaque, textTransform: "lowercase", maxWidth: 230, ...clamp(3) }}>{c.chamada}</p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: "auto" }}>
          {c.mostrarCapa ? c.livros?.length ? <div style={{ width: 308 }}><CapasDoMes livros={c.livros} largura={308} formato={formato} cor={p.destaque} /></div> : <Capas c={c} largura={formato === "story" ? 160 : curto ? 98 : 120} girar={-4} /> : null}
          <div style={{ minWidth: 0, flex: 1, paddingBottom: 4 }}>
            {c.mostrarTitulo && c.livro ? <p style={{ fontFamily: serif, fontSize: tamTitulo(titulo, curto ? 18 : 22), lineHeight: 1.05, color: ehEscura(p.bloco) ? "#F8F4EE" : p.texto, ...clamp(4) }}>{titulo}</p> : null}
            {c.mostrarAutor && c.livro ? <p style={{ fontSize: 9, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: ehEscura(p.bloco) ? "#F8F4EE" : p.suave, marginTop: 4 }}>{c.livro.autor}</p> : null}
          </div>
        </div>
        <div style={{ marginTop: 12, color: ehEscura(p.bloco) ? "#F8F4EE" : p.texto }}>
          {formato === "story" ? <Trecho c={c} cor={ehEscura(p.bloco) ? "#F8F4EE" : p.texto} suave={ehEscura(p.bloco) ? "#F1DFA0" : p.suave} linhas={3} /> : null}
          <div style={{ marginTop: 8 }}>
            <Progresso c={c} cor={ehEscura(p.bloco) ? "#F6A5C7" : p.destaque} fundo="rgba(255,255,255,.5)" />
          </div>
          <Dados c={c} cor={ehEscura(p.bloco) ? "#F8F4EE" : p.texto} suave={ehEscura(p.bloco) ? "#F1DFA0" : p.suave} fio="rgba(56,37,44,.25)" />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
          <Assinatura cor={p.destaque} claro={ehEscura(p.bloco)} />
        </div>
      </div>
    </Base>
  );
});

/* ───────── memórias ───────── */

const Memorias = forwardRef<HTMLDivElement, Props>(function Memorias({ c, formato, paleta: p }, ref) {
  const curto = formato === "quadrado";
  const titulo = c.livro?.titulo ?? c.contexto ?? "";
  const data = c.dados.find((d) => /conclu|início|mês/i.test(d.rotulo))?.valor;
  return (
    <Base ref={ref} formato={formato} fundo={p.fundo}>
      <p style={{ fontFamily: maquina, fontSize: curto ? 15 : 18, color: p.destaque, transform: "rotate(-2deg)", ...clamp(2) }}>{c.chamada}</p>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 0 }}>
        <div style={{ position: "relative", background: p.bloco, padding: curto ? "8px 8px 30px" : "12px 12px 44px", boxShadow: "0 14px 28px -14px rgba(43,20,32,.45)", transform: "rotate(-3deg)" }}>
          <span aria-hidden style={{ position: "absolute", top: -8, left: "50%", width: 70, height: 16, marginLeft: -35, background: p.papel, opacity: 0.8, transform: "rotate(4deg)" }} />
          {c.mostrarCapa ? (
            <div style={{ background: "#EDE6DC", padding: 10, display: "flex", justifyContent: "center" }}>
              {c.livros?.length ? <div style={{ width: 230 }}><CapasDoMes livros={c.livros} largura={230} formato={formato} cor={p.destaque} /></div> : <Capas c={c} largura={formato === "story" ? 150 : curto ? 86 : 112} sombra={false} />}
            </div>
          ) : (
            <div style={{ width: 160, height: 120, background: "#EDE6DC" }} />
          )}
          <p style={{ position: "absolute", left: 12, right: 12, bottom: curto ? 8 : 12, fontFamily: maquina, fontSize: curto ? 9 : 11, color: "#38252C", textAlign: "center", ...clamp(1) }}>{data ?? c.contexto ?? ""}</p>
        </div>
      </div>
      {c.mostrarTitulo && c.livro ? <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: tamTitulo(titulo, curto ? 18 : 22), color: p.texto, textAlign: "center", ...clamp(2) }}>{titulo}</p> : null}
      {c.mostrarAutor && c.livro ? <p style={{ fontFamily: maquina, fontSize: 10, color: p.suave, textAlign: "center", marginTop: 2 }}>{c.livro.autor}</p> : null}
      {formato === "story" ? (
        <div style={{ marginTop: 10 }}>
          <Trecho c={c} cor={p.texto} suave={p.suave} linhas={3} centro />
        </div>
      ) : null}
      <div style={{ marginTop: 8 }}>
        <Progresso c={c} cor={p.destaque} fundo="rgba(56,37,44,.12)" />
        <Dados c={{ ...c, dados: c.dados.filter((d) => d.valor !== data) }} cor={p.texto} suave={p.suave} fio="rgba(56,37,44,.15)" centro />
      </div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 10 }}>
        <Assinatura cor={p.destaque} />
      </div>
    </Base>
  );
});

/* Modelos de leitura atual, independentes das retrospectivas e resenhas. */
function BarraLeitura({ c, p, lateral = false }: { c: Conteudo; p: Paleta; lateral?: boolean }) {
  if (c.progresso === undefined) return null;
  const valor = Math.max(0, Math.min(100, c.progresso));
  const paginas = c.dados.some(d => d.rotulo === "páginas") && c.livro?.paginas;
  return <div style={{ width: "100%", display: "flex", flexDirection: lateral ? "row" : "column", alignItems: "center", gap: 7 }}>
    <div style={{ height: 5, borderRadius: 5, background: p.bloco, width: "100%", overflow: "hidden" }}><div style={{ height: "100%", width: `${valor}%`, borderRadius: 5, background: p.destaque }} /></div>
    <span style={{ fontSize: 8, flexShrink: 0, letterSpacing: lateral ? 0 : ".12em", color: p.texto, textTransform: "uppercase" }}>{valor}%{lateral ? "" : " lido"}{!lateral && paginas && c.livro?.paginaAtual !== undefined ? ` · ${c.livro.paginaAtual} de ${paginas} páginas` : ""}</span>
  </div>;
}
const LeituraAtual = forwardRef<HTMLDivElement, Props & { modelo: Modelo }>(function LeituraAtual({ c, formato, paleta: p, modelo }, ref) {
  const story = formato === "story", quadrado = formato === "quadrado";
  const titulo = c.livro?.titulo ?? "";
  const escuro = ehEscura(p.fundo);
  const marca = <Assinatura cor={p.texto} claro={escuro} />;
  const nome = (base: number, cor = p.texto) => c.mostrarTitulo && titulo ? <p style={{ fontFamily: serif, fontSize: tamTitulo(titulo, base), lineHeight: 1.13, color: cor, ...clamp(3) }}>{titulo}</p> : null;
  const autor = (cor = p.suave) => c.mostrarAutor && c.livro ? <p style={{ fontSize: 9, letterSpacing: ".12em", textTransform: "uppercase", color: cor, ...clamp(2) }}>{c.livro.autor}</p> : null;
  const leitor = c.leitor ? <span style={{ fontSize: 8, color: p.suave }}>@{c.leitor}</span> : null;
  if (modelo === "contracapa") return <div ref={ref} style={{ width: 360, height: 140, background: "transparent", padding: 8, boxSizing: "border-box", fontFamily: sans }}>
    <div style={{ height: "100%", background: p.fundo, borderRadius: 16, padding: 12, display: "flex", alignItems: "center", gap: 13, color: p.texto }}>
      {c.mostrarCapa && c.livro ? <Capa l={c.livro} largura={60} sombra={false} /> : null}
      <div style={{ flex: 1, minWidth: 0, borderLeft: `1px solid ${p.bloco}`, paddingLeft: 12, display: "flex", flexDirection: "column", gap: 5 }}>
        <span style={{ fontSize: 8, letterSpacing: ".16em", textTransform: "uppercase", ...clamp(1) }}>{c.chamada}</span>
        {nome(15)}{autor()}<BarraLeitura c={c} p={p} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>{leitor}<span style={{ marginLeft: "auto" }}>{marca}</span></div>
      </div>
    </div>
  </div>;
  if (modelo === "exlibris") {
    const fotoP = c.foto ? { ...p, texto: "#FFF3E5", suave: "#FFF3E5", destaque: "#FFF3E5", bloco: "#FFFFFF55" } : p;
    return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{ paddingTop: story ? 48 : 25, paddingBottom: story ? 68 : 26 }}>
      {c.foto ? <><img src={c.foto} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /><div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(0,0,0,.28),transparent 35%,rgba(0,0,0,.65))" }} /></> : null}
      <div style={{ position: "relative", display: "flex", justifyContent: "center" }}><Assinatura cor={fotoP.texto} claro={!!c.foto || escuro} /></div>
      <div style={{ position: "relative", marginTop: "auto", display: "flex", flexDirection: "column", gap: 10, width: "90%" }}>
        <span style={{ fontSize: 8, letterSpacing: ".18em", textTransform: "uppercase", color: fotoP.texto }}>{c.chamada}</span>
        <div style={{ borderLeft: `1px solid ${fotoP.suave}`, paddingLeft: 12, display: "flex", flexDirection: "column", gap: 5 }}>{nome(story ? 29 : 23, fotoP.texto)}{autor(fotoP.suave)}</div>
        <BarraLeitura c={c} p={fotoP} />{c.leitor ? <span style={{ fontSize: 8, color: fotoP.suave }}>@{c.leitor}</span> : null}
      </div>
    </Base>;
  }
  if (modelo === "memorias") return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{ paddingTop: story ? 45 : 20, paddingBottom: story ? 55 : 20 }}>
    <div style={{ borderTop: `1px solid ${p.bloco}`, paddingTop: 10 }}><p style={{ fontFamily: serif, fontStyle: "italic", fontSize: story ? 27 : 21, color: p.texto, ...clamp(2) }}>{c.chamada}</p></div>
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: story ? 12 : 6, textAlign: "center" }}>
      {c.mostrarCapa ? <Capas c={c} largura={story ? 145 : quadrado ? 75 : 108} sombra={false} /> : null}
      {nome(story ? 24 : 19)}{autor()}
      <BarraLeitura c={c} p={p} lateral />
    </div>
    <Dados c={c} cor={p.texto} suave={p.suave} fio={p.bloco} />
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>{leitor}<span style={{ marginLeft: "auto" }}>{marca}</span></div>
  </Base>;
  return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{ paddingTop: story ? 64 : 22, paddingBottom: story ? 40 : 18, alignItems: "center", textAlign: "center" }}>
    <p style={{ fontSize: story ? 12 : 9, letterSpacing: ".25em", textTransform: "uppercase", fontWeight: 600, color: p.texto, ...clamp(2) }}>{c.chamada}</p>
    <span style={{ width: 30, height: 1, background: p.destaque, marginTop: story ? 22 : 8 }} />
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: story ? 18 : 7, width: "100%" }}>
      {c.mostrarCapa ? <Capas c={c} largura={story ? 164 : quadrado ? 88 : 126} sombra={!escuro} /> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 290 }}>{nome(story ? 29 : 21)}{autor()}</div>
      <div style={{ width: "85%", marginTop: story ? 8 : 0 }}><BarraLeitura c={c} p={p} /></div>
    </div>
    {leitor}<div style={{ marginTop: 6 }}>{marca}</div>
  </Base>;
});

/* Leituras concluídas: três composições, com a avaliação e a resenha reais. */
const LeituraFinalizada = forwardRef<HTMLDivElement, Props & { modelo: Modelo }>(function LeituraFinalizada({ c, formato, paleta: p, modelo }, ref) {
  const story = formato === "story", quadrado = formato === "quadrado";
  const foto = modelo === "exlibris";
  const editorial = modelo === "memorias";
  const q = foto && c.foto ? { ...p, texto: "#FFF3E5", suave: "#F3DDD5", destaque: "#FFF3E5", bloco: "#FFFFFF55" } : p;
  const escuro = ehEscura(p.fundo);
  const marca = <Assinatura cor={q.texto} claro={!!(foto && c.foto) || escuro} />;
  const nota = typeof c.nota === "number" && c.nota > 0 ? Math.min(5, c.nota) : undefined;
  const avaliacao = (tamanho = 16) => nota !== undefined ? <div aria-label={`${nota} de 5 estrelas`} style={{ display: "flex", alignItems: "center", gap: 3, fontSize: tamanho, lineHeight: 1, color: q.destaque }}>
    {Array.from({ length: 5 }, (_, i) => <span key={i} style={{ position: "relative", display: "inline-block" }}>☆<span style={{ position: "absolute", left: 0, top: 0, width: `${Math.max(0, Math.min(1, nota - i)) * 100}%`, overflow: "hidden" }}>★</span></span>)}
  </div> : null;
  const titulo = c.livro?.titulo ?? "";
  const nome = (base: number) => <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
    {c.mostrarTitulo && titulo ? <p style={{ fontFamily: serif, fontWeight: 500, fontSize: tamTitulo(titulo, base), lineHeight: 1.18, color: q.texto, ...clamp(3) }}>{titulo}</p> : null}
    {c.mostrarAutor && c.livro ? <p style={{ fontFamily: sans, fontSize: 10, fontWeight: 400, color: q.suave, ...clamp(2) }}>{c.livro.autor}</p> : null}
  </div>;
  const resenha = c.trecho ? <div style={{ width: "100%", textAlign: "left", color: q.texto }}>
    <p style={{ fontFamily: sans, fontWeight: 600, fontSize: 9, color: q.suave, marginBottom: 4 }}>{c.trecho.tipo === "resenha" ? "Minha resenha" : "Trecho favorito"}</p>
    <p style={{ fontFamily: sans, fontSize: story ? 12 : 10, lineHeight: 1.5, ...clamp(story ? 5 : 2) }}>{c.trecho.texto}</p>
  </div> : null;
  const dados = <Dados c={{ ...c, nota: undefined }} cor={q.texto} suave={q.suave} fio={q.bloco} centro={!foto && !editorial} />;
  const leitor = c.leitor ? <span style={{ fontFamily: sans, fontSize: 8, color: q.suave }}>@{c.leitor}</span> : null;
  const chamada = <p style={{ fontFamily: sans, fontSize: story ? 16 : 13, fontWeight: 600, color: q.texto, ...clamp(2) }}>{c.chamada}</p>;
  if (modelo === "contracapa") return <div ref={ref} style={{ width: 360, height: 140, background: "transparent", padding: 8, boxSizing: "border-box", fontFamily: sans }}>
    <div style={{ height: "100%", background: p.fundo, borderRadius: 14, padding: 12, display: "flex", alignItems: "center", gap: 12, color: p.texto }}>
      {c.mostrarCapa && c.livro ? <Capa l={c.livro} largura={60} sombra={false} /> : null}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 5 }}>
        <p style={{ fontSize: 10, fontWeight: 600, color: p.suave, ...clamp(1) }}>{c.chamada}</p>
        {nome(16)}{avaliacao(13)}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>{leitor}<span style={{ marginLeft: "auto" }}>{marca}</span></div>
      </div>
    </div>
  </div>;
  if (foto) return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{ paddingTop: story ? 48 : 24, paddingBottom: story ? 66 : 24 }}>
    {c.foto ? <><img src={c.foto} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /><div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(0,0,0,.32),transparent 35%,rgba(0,0,0,.70))" }} /></> : null}
    <div style={{ position: "relative", display: "flex" }}>{marca}</div>
    {!c.foto && c.mostrarCapa && c.livro ? <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Capa l={c.livro} largura={story ? 145 : 92} sombra={false} /></div> : null}
    <div style={{ position: "relative", marginTop: "auto", width: "86%", display: "flex", flexDirection: "column", gap: 9 }}>
      {chamada}{nome(22)}{avaliacao(15)}{resenha}{dados}{leitor}
    </div>
  </Base>;
  return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{ paddingTop: story ? 48 : 24, paddingBottom: story ? 45 : 22, textAlign: editorial ? "left" : "center" }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: editorial ? "flex-start" : "center" }}>{chamada}</div>
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: editorial || !story ? "row" : "column", justifyContent: "center", alignItems: "center", gap: story ? 16 : 10 }}>
      {c.mostrarCapa && c.livro ? <Capa l={c.livro} largura={story ? (editorial ? 122 : c.trecho ? 150 : 172) : quadrado ? 84 : 108} sombra={false} /> : null}
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", alignItems: editorial ? "flex-start" : "center", gap: 9 }}>{nome(story ? 23 : 19)}{avaliacao(story ? 17 : 14)}</div>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{resenha}{dados}</div>
    <div style={{ display: "flex", justifyContent: c.leitor ? "space-between" : "center", alignItems: "center", marginTop: story ? 18 : 10 }}>{leitor}{marca}</div>
  </Base>;
});

/* Retrospectivas: fundos lisos, dados reais e a marca oficial. */
function NotaMensal({ nota, cor, tamanho = 11 }: { nota?: number; cor: string; tamanho?: number }) {
  if (!nota || nota < 0 || nota > 5) return null;
  return <div aria-label={`${nota} de 5 estrelas`} style={{ display: "flex", justifyContent: "center", gap: 1, lineHeight: 1, color: cor, fontSize: tamanho }}>
    {Array.from({ length: 5 }, (_, i) => <span key={i} style={{ position: "relative", display: "inline-block" }}>☆<span style={{ position: "absolute", top: 0, left: 0, width: `${Math.max(0, Math.min(1, nota - i)) * 100}%`, overflow: "hidden" }}>★</span></span>)}
  </div>;
}

const RetrospectivaMensal = forwardRef<HTMLDivElement, Props & { modelo: Modelo }>(function RetrospectivaMensal({ c, formato, paleta: p, modelo }, ref) {
  const story = formato === "story", quadrado = formato === "quadrado";
  const calendario = modelo === "contracapa", balanco = modelo === "exlibris";
  const escuro = ehEscura(p.fundo);
  const livros = c.livros ?? [];
  const max = capacidadeMes(modelo, formato);
  const paginas = modelo === "editorial" ? Math.max(1, Math.ceil(livros.length / max)) : 1;
  const pagina = Math.min(paginas - 1, Math.max(0, c.paginaMes ?? 0));
  const itens = livros.slice(pagina * max, (pagina + 1) * max);
  const colunas = Math.min(quadrado ? 2 : 3, Math.max(1, itens.length));
  const linhas = Math.max(1, Math.ceil(itens.length / colunas));
  const alto = FORMATOS.find(f => f.id === formato)!.alto;
  const reserva = (story ? 158 : 100) + Math.ceil(c.dados.length / 3) * (story ? 35 : 27);
  const alturaTexto = 5 + (c.mostrarNotasMes !== false ? 15 : 0) + (c.mostrarTitulo ? 28 : 0) + (c.mostrarAutor ? 13 : 0);
  const alturaItem = Math.floor((alto - reserva - (linhas - 1) * 10) / linhas);
  const largura = Math.max(24, Math.min(Math.floor((308 - (colunas - 1) * 12) / colunas) - 5, Math.floor((alturaItem - alturaTexto) / 1.5), story ? 135 : 105));
  const primeiro = c.mes ? (new Date(c.mes.ano, c.mes.numero - 1, 1).getDay() + 6) % 7 : 0;
  const dias = c.mes ? new Date(c.mes.ano, c.mes.numero, 0).getDate() : 0;
  const semanas = Math.ceil((primeiro + dias) / 7);
  const alturaDia = Math.max(17, Math.min(story ? 65 : 44, Math.floor((alto - reserva - 32) / Math.max(1, semanas))));
  const corEvento = { inicio: escuro ? "#C6AFEC" : "#8967B2", leitura: escuro ? "#E8CE8E" : "#AD8B48", fim: escuro ? "#A8D8BC" : "#57876E" };
  const f = c.favoritoMes;
  const stats = c.dados.length ? <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(3,c.dados.length)}, minmax(0,1fr))`, gap: story ? "8px 12px" : "5px 9px", marginTop: story ? 13 : 7 }}>
    {c.dados.map(d => <div key={d.rotulo} style={{ minWidth: 0 }}>
      <p style={{ fontFamily: serif, fontWeight: 500, fontSize: d.valor.length > 12 ? 11 : story ? 20 : 15, lineHeight: 1.15, color: p.texto, ...clamp(2) }}>{d.valor}</p>
      <p style={{ fontFamily: sans, fontSize: 8, color: p.suave, marginTop: 2 }}>{d.rotulo}</p>
    </div>)}
  </div> : null;
  return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{ paddingTop: story ? 43 : 18, paddingBottom: story ? 40 : 16, textAlign: "left" }}>
    <header style={{ color: p.texto }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6, borderBottom: `1px solid ${p.bloco}`, paddingBottom: 7 }}>
        <p style={{ fontFamily: sans, fontSize: story ? 10 : 9, fontWeight: 500, color: p.suave, ...clamp(1) }}>{c.chamada}</p>
        <span style={{ fontSize: 10, color: p.suave }}>{c.mes?.ano}</span>
      </div>
      <p style={{ fontFamily: serif, fontWeight: 500, fontSize: story ? 37 : 26, lineHeight: 1.1, marginTop: story ? 10 : 5 }}>{c.mes?.nome ?? c.contexto}</p>
    </header>
    {!balanco && !calendario ? stats : null}
    {calendario ? <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 7 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", columnGap: 2, textAlign: "center" }}>
        {["seg","ter","qua","qui","sex","sáb","dom"].map(d => <span key={d} style={{ fontSize: 8, color: p.suave, paddingBottom: 5 }}>{d}</span>)}
        {Array.from({length: semanas * 7}, (_, i) => {
          const dia = i-primeiro+1;
          const eventos = c.calendario?.[dia] ?? [];
          const tipos = [...new Set(eventos.map(e=>e.tipo))];
          const capas = [...new Map(eventos.map(e=>[e.livro.id,e.livro])).values()];
          return <div key={i} style={{ height: alturaDia, borderTop: `1px solid ${p.bloco}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "3px 0", color: p.texto }}>
            {dia >= 1 && dia <= dias ? <>
              <span style={{fontSize:8,lineHeight:1}}>{dia}</span>
              {c.mostrarCapa && capas.length > 0 && alturaDia >= 34 ? <div style={{display:"flex",justifyContent:"center",alignItems:"center"}}>
                {capas.slice(0,2).map((l,j)=><div key={l.id} style={{marginLeft:j ? -7 : 0}}><Capa l={l} largura={Math.min(23,Math.floor((alturaDia-17)/1.5))} sombra={false}/></div>)}
              </div> : null}
              <div style={{display:"flex",gap:2,justifyContent:"center",alignItems:"center",minHeight:3}}>
                {tipos.map(t=><span key={t} style={{width:6,height:3,borderRadius:1,background:corEvento[t]}}/>)}
                {capas.length > 2 ? <span style={{fontSize:6}}>+{capas.length-2}</span> : null}
              </div>
            </> : null}
          </div>;
        })}
      </div>
      <div style={{display:"flex",justifyContent:"center",gap:12,fontSize:8,color:p.suave}}>
        {([["inicio","Início"],["leitura","Leitura"],["fim","Fim"]] as const).map(([t,n])=><span key={t} style={{display:"flex",alignItems:"center",gap:4}}><span style={{width:5,height:5,borderRadius:5,background:corEvento[t]}}/>{n}</span>)}
      </div>
    </div> : balanco ? <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",justifyContent:"center",gap:story?16:8}}>
      {c.dados.length ? <div style={{display:"grid",gridTemplateColumns:c.dados.length > (story ? 4 : 3) ? "repeat(2,minmax(0,1fr))" : "1fr",gap:story?12:6}}>
        {c.dados.map(d=><div key={d.rotulo} style={{display:"flex",alignItems:"baseline",gap:8,minWidth:0}}>
          <p style={{fontFamily:serif,fontWeight:500,fontSize:d.valor.length>12?12:story?28:18,lineHeight:1.1,color:p.texto,...clamp(2)}}>{d.valor}</p>
          <span style={{fontSize:story?10:8,color:p.suave}}>{d.rotulo}</span>
        </div>)}
      </div>:null}
      {f ? <div style={{borderTop:`1px solid ${p.bloco}`,paddingTop:story?14:7}}>
        <p style={{fontSize:10,fontWeight:500,color:p.suave,marginBottom:story?9:5}}>{c.destaqueMes ?? "Favorito do mês"}</p>
        <div style={{display:"flex",gap:13,alignItems:"center"}}>
          {c.mostrarCapa ? <Capa l={f} largura={story?85:quadrado?50:65} sombra={false}/>:null}
          <div style={{minWidth:0,display:"flex",flexDirection:"column",gap:5,alignItems:"flex-start"}}>
            {c.mostrarTitulo ? <p style={{fontFamily:serif,fontWeight:500,fontSize:story?21:15,lineHeight:1.15,color:p.texto,...clamp(3)}}>{f.titulo}</p>:null}
            {c.mostrarAutor ? <p style={{fontSize:10,color:p.suave,...clamp(1)}}>{f.autor}</p>:null}
            {c.mostrarNotasMes !== false ? <NotaMensal nota={f.nota} cor={p.destaque} tamanho={13}/>:null}
          </div>
        </div>
      </div>:null}
    </div> : <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",justifyContent:"center",gap:10,paddingTop:8,textAlign:"center"}}>
      {Array.from({length:linhas},(_,linha)=><div key={linha} style={{display:"flex",justifyContent:"center",gap:12}}>
        {itens.slice(linha*colunas,(linha+1)*colunas).map((l,j)=><div key={`${l.id}-${linha}-${j}`} style={{width:Math.floor((308-(colunas-1)*12)/colunas),minWidth:0,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
          {c.mostrarCapa ? <Capa l={l} largura={largura} sombra={false}/>:null}
          {c.mostrarNotasMes !== false ? <NotaMensal nota={l.nota} cor={p.destaque}/>:null}
          {c.mostrarTitulo ? <p style={{fontFamily:serif,fontWeight:500,fontSize:10,lineHeight:1.15,color:p.texto,...clamp(2)}}>{l.titulo}</p>:null}
          {c.mostrarAutor ? <p style={{fontSize:8,color:p.suave,...clamp(1)}}>{l.autor}</p>:null}
        </div>)}
      </div>)}
    </div>}
    {calendario ? stats : null}
    <footer style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:10,color:p.suave,fontSize:8}}>
      <Assinatura cor={p.texto} claro={escuro}/>
      <span>{paginas>1?`${pagina+1}/${paginas}`:""}</span>
      <span>{c.leitor?`@${c.leitor}`:""}</span>
    </footer>
  </Base>;
});

export const Peca = forwardRef<HTMLDivElement, Props & { modelo: Modelo }>(function Peca({ modelo, ...props }, ref) {
  if (props.c.tipo === "mes") return <RetrospectivaMensal ref={ref} modelo={modelo} {...props} />;
  if (props.c.tipo === "terminei") return <LeituraFinalizada ref={ref} modelo={modelo} {...props} />;
  if (props.c.tipo === "lendo") return <LeituraAtual ref={ref} modelo={modelo} {...props} />;
  if (modelo === "exlibris") return <ExLibris ref={ref} {...props} />;
  if (modelo === "contracapa") return <Contracapa ref={ref} {...props} />;
  if (modelo === "memorias") return <Memorias ref={ref} {...props} />;
  return <Editorial ref={ref} {...props} />;
});

/** frases editoriais por evento (a pessoa pode trocar por uma direta ou escrever a sua) */
export const CHAMADAS: Record<"terminei" | "lendo" | "mes", string[]> = {
  terminei: ["Leitura finalizada", "Terminei de ler", "Leitura concluída"],
  lendo: ["Leitura atual", "Lendo agora", "Minha leitura atual"],
  mes: ["Leituras do mês", "Meu mês de leitura", "O mês em livros"],
};
