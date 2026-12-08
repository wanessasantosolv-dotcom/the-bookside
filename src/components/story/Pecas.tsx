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

const paletasCompartilhar = [
  P("claro", "creme", "#F8F2EB", "#721426", "#75555A", "#721426", "#E5D6CA", "#F8F2EB"),
  P("escuro", "bordô escuro", "#390913", "#FFF3E5", "#E6C7C5", "#FFF3E5", "#75424B", "#390913"),
  P("rosa", "rosa", "#F6DCE5", "#721426", "#80515F", "#721426", "#DAB7C5", "#F6DCE5"),
  P("oliva", "oliva", "#444B37", "#F4EEDB", "#D9D9BD", "#F4EEDB", "#747A62", "#444B37"),
  P("manteiga", "manteiga", "#F4E9BB", "#51472C", "#746746", "#51472C", "#D8C990", "#F4E9BB"),
  P("grafite", "grafite", "#282625", "#F8F2EB", "#D4CAC3", "#F8F2EB", "#595553", "#282625"),
];
const modelosLivro: typeof MODELOS = [
  { id: "editorial", nome: "Minimalista", descricao: "Capa em destaque", paletas: paletasCompartilhar },
  { id: "memorias", nome: "Completo", descricao: "Detalhes da leitura", paletas: paletasCompartilhar },
  { id: "exlibris", nome: "Fotográfico", descricao: "Sua foto e informações discretas", paletas: paletasCompartilhar },
  { id: "contracapa", nome: "Adesivo", descricao: "Cartão compacto", paletas: paletasCompartilhar },
];
export const MODELOS_LEITURA = modelosLivro;
export const MODELOS_FINALIZADA = modelosLivro;
export const MODELOS_MES: typeof MODELOS = [
  { id: "editorial", nome: "Edição mensal", descricao: "Grade de capas e avaliações", paletas: paletasCompartilhar },
  { id: "contracapa", nome: "Calendário literário", descricao: "Agenda de leitura", paletas: paletasCompartilhar },
  { id: "exlibris", nome: "Balanço literário", descricao: "Números e destaque do mês", paletas: paletasCompartilhar },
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
  fotoZoom?: number;
  fotoX?: number;
  fotoY?: number;
  posicaoArte?: number;
  tamanhoAdesivo?: number;
  textoFoto?: "claro" | "escuro";
  mostrarChamada?: boolean;
  mostrarLogo?: boolean;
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
/* A mesma linguagem gráfica em todas as peças de compartilhamento. */
const tituloArte = (p: Paleta, tamanho: number): CSSProperties => ({fontFamily:serif,fontWeight:500,fontSize:tamanho,lineHeight:1.12,color:p.texto,letterSpacing:"-.025em",margin:0});
const textoArte = (p: Paleta, tamanho = 11): CSSProperties => ({fontFamily:sans,fontWeight:400,fontSize:tamanho,lineHeight:1.3,color:p.suave,margin:0});
function CabecalhoArte({c,p,formato}: {c:Conteudo;p:Paleta;formato:Formato}) {
  if(c.mostrarChamada===false)return null;
  return <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:8,flexShrink:0,textAlign:"center"}}>
    <p style={{...tituloArte(p,formato==="story"?21:17),...clamp(2)}}>{c.chamada}</p>
    <span style={{width:22,height:1,background:p.destaque}}/>
  </div>;
}
function RodapeArte({c,p,pagina,central=false}: {c:Conteudo;p:Paleta;pagina?:string;central?:boolean}) {
  return <div style={{display:"flex",justifyContent:central?"center":"space-between",alignItems:"center",gap:8,marginTop:8,flexShrink:0}}>
    {c.mostrarLogo!==false?<Assinatura cor={p.texto} claro={ehEscura(p.fundo)} />:null}
    {pagina ? <span style={textoArte(p,9)}>{pagina}</span> : null}
    {c.leitor ? <span style={textoArte(p,9)}>@{c.leitor}</span> : null}
  </div>;
}
function BarraLeitura({c,p,compacta=false}: {c:Conteudo;p:Paleta;compacta?:boolean}) {
  if(c.progresso===undefined)return null;
  const valor=Math.max(0,Math.min(100,c.progresso));
  const paginas=c.dados.some(d=>d.rotulo==="páginas")&&c.livro?.paginas;
  return <div style={{width:"100%",display:"flex",flexDirection:"column",gap:4}}>
    <div style={{height:3,borderRadius:3,background:p.bloco,overflow:"hidden"}}><div style={{height:"100%",width:`${valor}%`,background:p.destaque}}/></div>
    <p style={textoArte(p,compacta?9:10)}>{valor}% lido{!compacta&&paginas&&c.livro?.paginaAtual!==undefined?` · ${c.livro.paginaAtual}/${paginas} páginas`:""}</p>
  </div>;
}
function NomeLivro({c,p,tamanho,linhas=3}: {c:Conteudo;p:Paleta;tamanho:number;linhas?:number}) {
  const titulo=c.livro?.titulo??"";
  return <div style={{display:"flex",flexDirection:"column",gap:4,minWidth:0}}>
    {c.mostrarTitulo&&titulo?<p style={{...tituloArte(p,tamTitulo(titulo,tamanho)),...clamp(linhas)}}>{titulo}</p>:null}
    {c.mostrarAutor&&c.livro?.autor?<p style={{...textoArte(p,10),...clamp(1)}}>{c.livro.autor}</p>:null}
  </div>;
}
function ResenhaArte({c,p,linhas}: {c:Conteudo;p:Paleta;linhas:number}) {
  return c.trecho?<div style={{borderTop:`1px solid ${p.bloco}`,paddingTop:7,textAlign:"left"}}>
    <p style={{...textoArte(p,9),fontWeight:600,marginBottom:3}}>{c.trecho.tipo==="resenha"?"Minha resenha":"Trecho favorito"}</p>
    <p style={{...textoArte(p,11),color:p.texto,...clamp(linhas)}}>{c.trecho.texto}</p>
  </div>:null;
}
function EstatisticasArte({dados,p,compacto=false}: {dados:Conteudo["dados"];p:Paleta;compacto?:boolean}) {
  return dados.length?<div style={{display:"grid",gridTemplateColumns:`repeat(${Math.min(3,dados.length)},minmax(0,1fr))`,gap:compacto?"5px 8px":"9px 12px",flexShrink:0}}>
    {dados.map(d=><div key={d.rotulo} style={{minWidth:0}}>
      <p style={{...tituloArte(p,d.valor.length>12?12:compacto?17:22),...clamp(1)}}>{d.valor}</p>
      <p style={{...textoArte(p,9),...clamp(2)}}>{d.rotulo}</p>
    </div>)}
  </div>:null;
}
function FotoFundo({c}: {c:Conteudo}) {
  return c.foto?<img src={c.foto} alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover",objectPosition:`${c.fotoX??50}% ${c.fotoY??50}%`,transform:`scale(${c.fotoZoom??1})`,transformOrigin:`${c.fotoX??50}% ${c.fotoY??50}%`}}/>:null;
}
function posicao(c:Conteudo):CSSProperties {
  const i=Math.max(0,Math.min(8,c.posicaoArte??6)), x=i%3,y=Math.floor(i/3);
  return {position:"absolute",left:x===0?22:x===1?"50%":undefined,right:x===2?22:undefined,top:y===0?36:y===1?"50%":undefined,bottom:y===2?42:undefined,transform:`translate(${x===1?"-50%":"0"},${y===1?"-50%":"0"})`,textAlign:x===1?"center":x===2?"right":"left",alignItems:x===1?"center":x===2?"flex-end":"flex-start"};
}
const FotoArte = forwardRef<HTMLDivElement,Props>(function FotoArte({c,formato,paleta:p},ref) {
  const story=formato==="story",claro=c.textoFoto!=="escuro";
  const q=c.foto?{...p,fundo:claro?"#282625":"#F8F2EB",texto:claro?"#FFFFFF":"#282625",suave:claro?"#FFFFFF":"#282625",destaque:claro?"#FFFFFF":"#282625",bloco:claro?"#FFFFFF66":"#28262566"}:p;
  return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{padding:0}}>
    <FotoFundo c={c}/>
    {!c.foto&&c.mostrarCapa&&c.livro?<div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center"}}><Capa l={c.livro} largura={story?140:90} sombra={false}/></div>:null}
    <div style={{...posicao(c),width:200,display:"flex",flexDirection:"column",gap:5,textShadow:c.foto?(claro?"0 1px 5px #0009":"0 1px 5px #fff9"):undefined}}>
      {c.mostrarChamada!==false?<p style={{...tituloArte(q,story?15:13),...clamp(2)}}>{c.chamada}</p>:null}
      <NomeLivro c={c} p={q} tamanho={story?17:15} linhas={2}/>
      {c.tipo==="lendo"&&c.progresso!==undefined?<p style={textoArte(q,10)}>{c.progresso}% lido{c.dados.some(d=>d.rotulo==="páginas")&&c.livro?.paginaAtual!==undefined&&c.livro.paginas?` · ${c.livro.paginaAtual}/${c.livro.paginas}`:""}</p>:c.tipo==="terminei"?<NotaMensal nota={c.nota} cor={q.destaque} tamanho={14}/>:null}
      {c.mostrarLogo!==false?<Assinatura cor={q.texto} claro={ehEscura(q.fundo)}/>:null}
      {c.leitor?<p style={textoArte(q,8)}>@{c.leitor}</p>:null}
    </div>
  </Base>;
});
function CartaoAdesivo({c,p}: {c:Conteudo;p:Paleta}) {
  return <div style={{width:336,height:124,background:p.fundo,borderRadius:12,padding:12,display:"flex",alignItems:"center",gap:12,overflow:"hidden",boxSizing:"border-box",fontFamily:sans}}>
    {c.mostrarCapa&&c.livro?<Capa l={c.livro} largura={60} sombra={false}/>:null}
    <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",gap:4}}>
      {c.mostrarChamada!==false?<p style={{...tituloArte(p,13),...clamp(1)}}>{c.chamada}</p>:null}
      <NomeLivro c={c} p={p} tamanho={16} linhas={2}/>
      {c.tipo==="lendo"?<BarraLeitura c={c} p={p} compacta/>:<div style={{alignSelf:"flex-start"}}><NotaMensal nota={c.nota} cor={p.destaque} tamanho={13}/></div>}
      <RodapeArte c={c} p={p}/>
    </div>
  </div>;
}
const LeituraIndividual = forwardRef<HTMLDivElement,Props & {modelo:Modelo}>(function LeituraIndividual({c,formato,paleta:p,modelo},ref) {
  const story=formato==="story",quadrado=formato==="quadrado",lendo=c.tipo==="lendo",completo=modelo==="memorias";
  if(modelo==="exlibris")return <FotoArte ref={ref} c={c} formato={formato} paleta={p}/>;
  if(modelo==="contracapa"){
    if(!c.foto)return <div ref={ref} style={{width:360,height:140,background:"transparent",padding:"8px 12px",boxSizing:"border-box"}}><CartaoAdesivo c={c} p={p}/></div>;
    const escala=c.tamanhoAdesivo??.76, i=c.posicaoArte??6, x=i%3,y=Math.floor(i/3);
    return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{padding:0}}>
      <FotoFundo c={c}/>
      <div style={{...posicao(c),left:x===0?12:x===1?"50%":undefined,right:x===2?12:undefined,width:336*escala,height:124*escala,top:y===0?24:y===1?"50%":undefined,bottom:y===2?32:undefined}}>
        <div style={{width:336,height:124,transform:`scale(${escala})`,transformOrigin:"top left"}}><CartaoAdesivo c={c} p={p}/></div>
      </div>
    </Base>;
  }
  return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{paddingTop:story?38:18,paddingBottom:story?38:16,textAlign:"center",boxSizing:"border-box"}}>
    <CabecalhoArte c={c} p={p} formato={formato}/>
    <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:story?12:7}}>
      {c.mostrarCapa&&c.livro?<Capa l={c.livro} largura={story?(completo?145:175):quadrado?(completo?72:110):(completo?94:135)} sombra={false}/>:null}
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:7,minWidth:0,width:"100%"}}>
        <NomeLivro c={c} p={p} tamanho={story?24:18}/>
        {lendo?<div style={{width:155}}><BarraLeitura c={c} p={p}/></div>:<NotaMensal nota={c.nota} cor={p.destaque} tamanho={story?17:14}/>}
      </div>
    </div>
    {completo?<div style={{display:"flex",flexDirection:"column",gap:8,textAlign:"left",flexShrink:0}}><ResenhaArte c={c} p={p} linhas={story?3:1}/><EstatisticasArte dados={c.dados} p={p} compacto={!story}/></div>:null}
    <RodapeArte c={c} p={p} central={!completo}/>
  </Base>;
});

function NotaMensal({ nota, cor, tamanho = 11 }: { nota?: number; cor: string; tamanho?: number }) {
  if (!nota || nota < 0 || nota > 5) return null;
  return <div aria-label={`${nota} de 5 estrelas`} style={{ display: "flex", justifyContent: "center", gap: 1, lineHeight: 1, color: cor, fontSize: tamanho }}>
    {Array.from({ length: 5 }, (_, i) => <span key={i} style={{ position: "relative", display: "inline-block" }}>☆<span style={{ position: "absolute", top: 0, left: 0, width: `${Math.max(0, Math.min(1, nota - i)) * 100}%`, overflow: "hidden" }}>★</span></span>)}
  </div>;
}

const RetrospectivaMensal = forwardRef<HTMLDivElement, Props & { modelo: Modelo }>(function RetrospectivaMensal({c,formato,paleta:p,modelo},ref) {
  const story=formato==="story", quadrado=formato==="quadrado", calendario=modelo==="contracapa",balanco=modelo==="exlibris";
  const livros=c.livros??[],max=capacidadeMes(modelo,formato);
  const paginas=modelo==="editorial"?Math.max(1,Math.ceil(livros.length/max)):1;
  const pagina=Math.min(paginas-1,Math.max(0,c.paginaMes??0)),itens=livros.slice(pagina*max,(pagina+1)*max);
  const colunas=Math.min(quadrado?2:3,Math.max(1,itens.length)),linhas=Math.max(1,Math.ceil(itens.length/colunas));
  const alto=FORMATOS.find(f=>f.id===formato)!.alto;
  const pad=story?34:18;
  const headerH=story?76:60,footerH=24;
  const dados=c.dados, colsStats=Math.min(story?3:4,Math.max(1,dados.length)), statsH=dados.length?Math.ceil(dados.length/colsStats)*(story?43:36)+10:0;
  const meioH=alto-pad*2-headerH-footerH-statsH-16;
  const alturaTexto=(c.mostrarNotasMes!==false?16:0)+(c.mostrarTitulo?25:0)+(c.mostrarAutor?13:0)+5;
  const largura=Math.max(18,Math.min((308-(colunas-1)*12)/colunas-6,((meioH-(linhas-1)*8)/linhas-alturaTexto)/1.5,story?132:95));
  const primeiro=c.mes?(new Date(c.mes.ano,c.mes.numero-1,1).getDay()+6)%7:0;
  const dias=c.mes?new Date(c.mes.ano,c.mes.numero,0).getDate():0;
  const semanas=Math.max(1,Math.ceil((primeiro+dias)/7));
  const alturaDia=Math.max(12,Math.floor((meioH-31)/semanas));
  const compactoDia=alturaDia<35;
  const escuro=ehEscura(p.fundo);
  const cores={inicio:escuro?"#F4D8E7":"#A65479",leitura:escuro?"#DDD99D":"#8C842D",fim:escuro?"#B9D4C3":"#457A62"};
  const f=c.favoritoMes;
  return <Base ref={ref} formato={formato} fundo={p.fundo} estilo={{paddingTop:pad,paddingBottom:pad,boxSizing:"border-box",display:"grid",gridTemplateRows:`${headerH}px minmax(0,1fr) ${statsH}px ${footerH}px`,rowGap:4,textAlign:"center"}}>
    <div style={{display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",gap:story?4:2,overflow:"hidden"}}>
      <p style={{...textoArte(p,10),fontWeight:600,letterSpacing:".06em"}}>{calendario?"Calendário de leitura":balanco?"Balanço literário":c.chamada}</p>
      <p style={tituloArte(p,story?30:23)}>{c.mes?.nome??c.contexto}</p>
      <p style={textoArte(p,11)}>{c.mes?.ano}</p>
    </div>
    {calendario?<div style={{minHeight:0,display:"flex",flexDirection:"column",justifyContent:"center",gap:5,overflow:"hidden"}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gridTemplateRows:`12px repeat(${semanas},${alturaDia}px)`,alignItems:"stretch",flexShrink:0}}>
        {["seg","ter","qua","qui","sex","sáb","dom"].map(d=><span key={d} style={{...textoArte(p,9),fontWeight:600}}>{d}</span>)}
        {Array.from({length:semanas*7},(_,i)=>{
          const dia=i-primeiro+1, eventos=c.calendario?.[dia]??[],tipos=[...new Set(eventos.map(e=>e.tipo))],capas=[...new Map(eventos.map(e=>[e.livro.id,e.livro])).values()];
          return <div key={i} style={{borderTop:`1px solid ${p.bloco}`,minWidth:0,minHeight:0,overflow:"hidden",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-start",gap:compactoDia?1:2,paddingTop:compactoDia?1:3,position:"relative",boxSizing:"border-box"}}>
            {dia>=1&&dia<=dias?<><span style={{...textoArte(p,compactoDia?8:9),color:p.texto,lineHeight:1,...(compactoDia?{position:"absolute",left:3,top:2}: {})}}>{dia}</span>
              {c.mostrarCapa&&capas.length>0&&alturaDia>=18?<div style={compactoDia?{position:"absolute",right:3,top:2}:undefined}><Capa l={capas[0]} largura={Math.min(24,Math.floor((alturaDia-(compactoDia?5:21))/1.5))} sombra={false}/></div>:null}
              {tipos.length>0?<div style={{display:"flex",alignItems:"center",gap:2,flexShrink:0,...(compactoDia?{position:"absolute",left:3,bottom:2}:{})}}>{tipos.map(t=><span key={t} style={{width:4,height:4,borderRadius:4,background:cores[t]}}/>)}{capas.length>1?<span style={textoArte(p,7)}>+{capas.length-1}</span>:null}</div>:null}
            </>:null}
          </div>;
        })}
      </div>
      <div style={{display:"flex",justifyContent:"center",gap:14,flexShrink:0}}>{([["inicio","Início"],["leitura","Leitura"],["fim","Conclusão"]] as const).map(([t,n])=><span key={t} style={{...textoArte(p,9),display:"flex",alignItems:"center",gap:4}}><span style={{width:5,height:5,borderRadius:5,background:cores[t]}}/>{n}</span>)}</div>
    </div>:balanco?<div style={{minHeight:0,display:"flex",flexDirection:"column",justifyContent:"center",gap:10,overflow:"hidden"}}>
      {f?<><p style={{...textoArte(p,10),fontWeight:600}}>{c.destaqueMes??"Favorito do mês"}</p>
        <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:15,textAlign:"left"}}>
          {c.mostrarCapa?<Capa l={f} largura={Math.max(34,Math.min(story?120:80,(meioH-42)/1.5))} sombra={false}/>:null}
          <div style={{maxWidth:150,display:"flex",flexDirection:"column",alignItems:"flex-start",gap:5}}>
            {c.mostrarTitulo?<p style={{...tituloArte(p,story?23:17),...clamp(3)}}>{f.titulo}</p>:null}
            {c.mostrarAutor?<p style={textoArte(p,10)}>{f.autor}</p>:null}
            {c.mostrarNotasMes!==false?<NotaMensal nota={f.nota} cor={p.destaque} tamanho={15}/>:null}
          </div>
        </div>
      </>:<div style={{...tituloArte(p,story?44:30)}}>{livros.length}<p style={textoArte(p,12)}>livros concluídos</p></div>}
    </div>:<div style={{minHeight:0,display:"flex",flexDirection:"column",justifyContent:"center",gap:8,overflow:"hidden"}}>
      {Array.from({length:linhas},(_,i)=><div key={i} style={{display:"flex",justifyContent:"center",gap:12,flexShrink:0}}>
        {itens.slice(i*colunas,(i+1)*colunas).map((l,j)=><div key={`${l.id}-${i}-${j}`} style={{width:(308-(colunas-1)*12)/colunas,minWidth:0,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
          {c.mostrarCapa?<Capa l={l} largura={largura} sombra={false}/>:null}
          {c.mostrarNotasMes!==false?<NotaMensal nota={l.nota} cor={p.destaque} tamanho={12}/>:null}
          {c.mostrarTitulo?<p style={{...tituloArte(p,10),...clamp(2)}}>{l.titulo}</p>:null}
          {c.mostrarAutor?<p style={{...textoArte(p,9),...clamp(1)}}>{l.autor}</p>:null}
        </div>)}
      </div>)}
    </div>}
    <div style={{minHeight:0,overflow:"hidden",paddingTop:dados.length?7:0,borderTop:dados.length?`1px solid ${p.bloco}`:undefined,textAlign:"center"}}><div style={{display:"grid",gridTemplateColumns:`repeat(${colsStats},minmax(0,1fr))`,gap:story?"6px 10px":"4px 5px"}}>{dados.map(d=><div key={d.rotulo} style={{minWidth:0}}><p style={{...tituloArte(p,d.valor.length>12?10:story?20:14),...clamp(1)}}>{d.valor}</p><p style={{...textoArte(p,story?9:8),...clamp(2)}}>{d.rotulo}</p></div>)}</div></div>
    <RodapeArte c={c} p={p} central={!c.leitor&&paginas===1} pagina={paginas>1?`${pagina+1}/${paginas}`:undefined}/>
  </Base>;
});

export const Peca = forwardRef<HTMLDivElement, Props & { modelo: Modelo }>(function Peca({ modelo, ...props }, ref) {
  if (props.c.tipo === "mes") return <RetrospectivaMensal ref={ref} modelo={modelo} {...props} />;
  if (props.c.tipo === "terminei" || props.c.tipo === "lendo") return <LeituraIndividual ref={ref} modelo={modelo} {...props} />;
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
