"use client";

import { forwardRef, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Estrela, tituloLimpo } from "@/components/numeros/jornada/Pecas";
import { Capa } from "@/components/story/Stories";
import { coresVivas } from "@/lib/corDaCapa";
import { formatoDe } from "@/lib/formatos";
import type { LivroSalvo } from "@/lib/perfil-store";
import { ALTURA, type Formato } from "./Painel";
import { CORES, paletaDe, type IdCor, type Modo, type Paleta } from "./paletas";

/*
 * As artes de leitura: 360 px de largura (o PNG sai em 3×), em story ou post.
 * Cada modelo é um desenho; o fundo (foto, capa, cor ou nenhum) e o que aparece são escolhas à parte.
 */

export type Tipo = "lendo" | "terminei" | "mes";
export type IdModelo = "foto" | "capa" | "numero" | "trecho" | "nota" | "resenha" | "ficha" | "capas" | "calendario" | "numeros" | "favorito" | "adesivo";
export const MODELOS: Record<Tipo, [IdModelo, string][]> = {
  lendo: [["foto", "na sua foto"], ["capa", "capa"], ["numero", "número"], ["trecho", "trecho"], ["adesivo", "só o adesivo"]],
  terminei: [["foto", "na sua foto"], ["capa", "capa"], ["nota", "nota"], ["resenha", "resenha"], ["ficha", "ficha"], ["adesivo", "só o adesivo"]],
  mes: [["foto", "na sua foto"], ["capas", "capas"], ["calendario", "calendário"], ["numeros", "números"], ["favorito", "favorito"], ["adesivo", "só o adesivo"]],
};
export type Item = "nota" | "autoria" | "progresso" | "dias" | "paginas" | "media" | "trecho" | "arroba";
export const NOME_DO_ITEM: Record<Item, string> = { nota: "nota", autoria: "autoria", progresso: "progresso", dias: "dias", paginas: "páginas", media: "nota média", trecho: "trecho", arroba: "seu @" };
/** o que dá para ligar e desligar em cada modelo */
export function itensDo(tipo: Tipo, m: IdModelo): Item[] {
  const vidro = m === "foto" || m === "adesivo";
  if (tipo === "mes") return m === "favorito" ? ["nota", "autoria", "arroba"] : m === "calendario" ? ["arroba"] : ["paginas", "media", "arroba"];
  if (tipo === "lendo") return m === "numero" || m === "trecho" ? ["autoria", "arroba"] : ["progresso", "autoria", ...(vidro ? ["trecho" as const] : []), "arroba"];
  if (m === "ficha") return ["autoria", "arroba"];
  if (m === "resenha") return ["nota", "autoria", "arroba"];
  return [...(m === "nota" ? [] : ["nota" as const]), "autoria", "dias", "paginas", ...(vidro ? ["trecho" as const] : []), "arroba"];
}

export type Fundo = { tipo: "foto" | "capa" | "nenhum" } | { tipo: "cor"; cor: Exclude<IdCor, "capa" | "transparente"> };
/** onde o adesivo está na arte: o centro, o tamanho e a inclinação */
export type Lugar = { x: number; y: number; s: number; r: number };
export const LUGAR: Lugar = { x: 180, y: 430, s: 1, r: -3 };

export type Mes = { total?: number; ano: number; numero: number; nome: string; livros: LivroSalvo[]; paginas: string; media: string; /** o mês ainda não terminou */ parcial?: boolean };
export type Dados = {
  livro?: LivroSalvo;
  /** 0 a 100, quando há página e total */
  progresso?: number;
  pagina?: string;
  dias?: string;
  paginas?: string;
  resenha: string;
  trecho: string;
  /** a mesma foto, já desfocada: o vidro do adesivo mostra um pedaço dela */
  foto?: { inteira: string; borrada: string };
  posicao: number;
  mes?: Mes;
  arroba?: string;
};
type Olhar = Paleta & { css: string };
type P = { d: Dados; modo: Modo; olhar: Olhar; tem: (i: Item) => boolean; story: boolean };

const T = "#38101a";
const C = "#fbf4ea";
const M = "#f6d98a";

/** duas cores misturadas: 0 é só a primeira, 1 é só a segunda */
const juntar = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;

/** o fundo da arte e as cores de texto que dão leitura nele */
export function olharDe(fundo: Fundo, modo: Modo, cores: string | null): Olhar {
  const liso = (p: Paleta): Olhar => ({ ...p, css: p.fundo });
  if (fundo.tipo === "cor") return liso(paletaDe(fundo.cor, modo));
  if (fundo.tipo === "foto") return modo === "claro" ? { fundo: "#fbf4ea", css: "transparent", texto: T, acento: "#75132c", escura: false } : { fundo: "#1b0c11", css: "transparent", texto: C, acento: M, escura: true };
  if (fundo.tipo === "nenhum") return liso(CORES.transparente[modo]);
  if (modo === "claro") {
    const v = coresVivas(cores ?? "#75132c", true) ?? coresVivas("#75132c", true)!;
    return { fundo: v.base, css: v.fundo, texto: v.tinta, acento: v.tinta, escura: false };
  }
  // a cor da capa entra misturada a um vinho quase preto: escurecida direto, capa amarela vira lama
  const base = (cores ?? "#75132c").split(",")[0];
  const chao = juntar(base, "#1d0d12", 0.9);
  return { fundo: chao, css: `radial-gradient(110% 60% at 90% 0, ${juntar(base, "#241015", 0.62)}, transparent), radial-gradient(90% 60% at 0 100%, #4a1a28, transparent), ${chao}`, texto: C, acento: M, escura: true };
}

const serif = "var(--font-accent), Georgia, serif";
const centro: CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" };
const contar = (n: number) => `${n} ${n === 1 ? "livro" : "livros"}`;
const total = (m: Mes) => m.total ?? m.livros.length;
const vg = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function Marca({ pal, alto = 18 }: { pal: Pick<Paleta, "escura">; alto?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img data-fixa src={pal.escura ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="bookside" style={{ display: "block", height: alto, width: "auto", flex: "none" }} />;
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

/**
 * Título em até três linhas, com "…" escrito no próprio texto: o corte por CSS
 * aparece na prévia, mas some na imagem gerada.
 */
function Titulo3Linhas({ texto, tam, style }: { texto: string; tam: number; style: CSSProperties }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const max = tam * 1.2 * 3 + 2;
    const ajustar = () => {
      el.textContent = texto;
      const palavras = texto.split(" ");
      while (palavras.length > 1 && el.scrollHeight > max) {
        palavras.pop();
        el.textContent = `${palavras.join(" ").replace(/[,;:.–-]+$/, "")}…`;
      }
    };
    ajustar();
    // a fonte do app pode chegar depois e mudar a quebra das linhas
    void document.fonts?.ready.then(ajustar);
  }, [texto, tam]);
  return <p ref={ref} style={{ ...style, fontSize: tam, lineHeight: 1.2, maxHeight: tam * 1.2 * 3, overflow: "hidden", overflowWrap: "anywhere" }} />;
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

/** o fio com a estrela no ponto em que a pessoa está */
function Fio({ p, cor, w, t = 14 }: { p: number; cor: string; w: number; t?: number }) {
  return (
    <span style={{ position: "relative", display: "block", width: w, height: 3, borderRadius: 3, background: `color-mix(in srgb, ${cor} 26%, transparent)` }}>
      <span style={{ display: "block", width: `${p}%`, height: 3, borderRadius: 3, background: cor }} />
      <span style={{ position: "absolute", left: `${p}%`, top: 1.5 - t / 2, marginLeft: -t / 2, width: t, height: t, color: cor }}><Estrela className="block size-full" /></span>
    </span>
  );
}

/** a página do modelo: o conteúdo no meio, a marca e o @ no pé. No post, o mesmo desenho encolhe para caber */
function Pagina({ p, children, alto = false }: { p: P; children: ReactNode; /** o conteúdo começa em cima */ alto?: boolean }) {
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 360, height: ALTURA.story, boxSizing: "border-box", padding: "58px 32px 44px", display: "flex", flexDirection: "column", ...(p.story ? {} : { left: 180, marginLeft: -180, transform: `scale(${ALTURA.post / ALTURA.story})`, transformOrigin: "top center" }) }}>
      <div style={{ ...centro, flex: 1, minHeight: 0, justifyContent: alto ? "flex-start" : "center" }}>{children}</div>
      <div style={{ ...centro, gap: 7, paddingTop: 18 }}>
        <Marca pal={p.olhar} />
        {p.tem("arroba") && p.d.arroba ? <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.8 }}>@{p.d.arroba}</span> : null}
      </div>
    </div>
  );
}

/** "9 dias · 352 páginas", só com o que está ligado */
const detalhe = ({ d, tem }: P) => [tem("dias") ? d.dias : "", tem("paginas") ? d.paginas : ""].filter(Boolean).join(" · ");
const doMes = ({ d, tem }: P) => [tem("paginas") && d.mes!.paginas ? `${d.mes!.paginas} páginas` : "", tem("media") && d.mes!.media ? `média ${d.mes!.media}` : ""].filter(Boolean).join(" · ");
const Autoria = ({ p, t = 14 }: { p: P; t?: number }) => (p.tem("autoria") && p.d.livro?.autor ? <p style={{ margin: "5px 0 0", fontSize: t, fontWeight: 500, opacity: 0.85 }}>{p.d.livro.autor}</p> : null);
const Detalhe = ({ texto }: { texto: string }) => (texto ? <p style={{ margin: "14px 0 0", fontSize: 13, fontWeight: 600 }}>{texto}</p> : null);
const nome = (l: LivroSalvo, tam: number, cima: number) => <Titulo3Linhas texto={tituloLimpo(l.titulo)} tam={tam} style={{ margin: `${cima}px 0 0`, fontWeight: 600, letterSpacing: "-.02em", flexShrink: 0, width: "100%" }} />;

function DaCapa(p: P) {
  const l = p.d.livro!;
  return (
    <Pagina p={p}>
      <Capa l={l} largura={142} />
      {nome(l, 23, 28)}
      <Autoria p={p} />
      {l.status !== "lido" ? (p.tem("progresso") ? <>{p.d.progresso !== undefined ? <div style={{ marginTop: 22 }}><Fio p={p.d.progresso} cor={p.olhar.acento} w={190} t={18} /></div> : null}{p.d.pagina ? <Detalhe texto={p.d.pagina} /> : null}</> : null) : p.tem("nota") && l.nota ? <div style={{ marginTop: 18 }}><Nota n={l.nota} cor={p.olhar.acento} t={20} /></div> : null}
      <Detalhe texto={detalhe(p)} />
    </Pagina>
  );
}

const grande: CSSProperties = { margin: 0, fontSize: 84, lineHeight: 1, fontWeight: 300, letterSpacing: "-.05em" };

/** lendo: quanto já foi */
function Numero(p: P) {
  const l = p.d.livro!;
  return (
    <Pagina p={p}>
      {p.d.progresso !== undefined ? <p style={grande}>{p.d.progresso}<span style={{ fontSize: 34 }}>%</span></p> : <p style={{ margin: 0, fontSize: 34, fontWeight: 300 }}>{p.d.pagina ?? "lendo"}</p>}
      <div style={{ marginTop: 26 }}><Capa l={l} largura={88} /></div>
      {nome(l, 18, 22)}
      <Autoria p={p} t={13} />
    </Pagina>
  );
}

function DaNota(p: P) {
  const l = p.d.livro!;
  return (
    <Pagina p={p}>
      <p style={grande}>{vg(l.nota ?? 0)}</p>
      <div style={{ marginTop: 14 }}><Nota n={l.nota} cor={p.olhar.acento} t={22} /></div>
      <div style={{ marginTop: 30 }}><Capa l={l} largura={88} /></div>
      {nome(l, 18, 22)}
      <Autoria p={p} t={13} />
      <Detalhe texto={detalhe(p)} />
    </Pagina>
  );
}

export const LIMITE_TEXTO = 460;
const cortar = (t: string, limite: number) => (t.length > limite ? `${t.slice(0, limite).replace(/\s+\S*$/, "")}…` : t);
const semAspas = (t: string) => t.trim().replace(/^["“”«]+|["“”»]+$/g, "");

function Trecho(p: P) {
  const l = p.d.livro!;
  const t = cortar(semAspas(p.d.trecho), LIMITE_TEXTO);
  return (
    <Pagina p={p}>
      <p style={{ margin: 0, fontFamily: serif, fontStyle: "italic", fontWeight: 400, fontSize: t.length < 90 ? 27 : t.length < 200 ? 22 : t.length < 330 ? 18 : 16, lineHeight: 1.4, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>“{t || "seu trecho aparece aqui"}”</p>
      <div style={{ marginTop: 34 }}><Capa l={l} largura={70} /></div>
      {nome(l, 15, 18)}
      <Autoria p={p} t={12} />
    </Pagina>
  );
}

function Resenha(p: P) {
  const l = p.d.livro!;
  const t = cortar(p.d.resenha.trim(), LIMITE_TEXTO);
  return (
    <Pagina p={p}>
      <div style={{ width: "100%", textAlign: "left" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Capa l={l} largura={60} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <Titulo3Linhas texto={tituloLimpo(l.titulo)} tam={17} style={{ margin: 0, fontWeight: 700, letterSpacing: "-.01em" }} />
            <Autoria p={p} t={12} />
            {p.tem("nota") ? <div style={{ marginTop: 8 }}><Nota n={l.nota} cor={p.olhar.acento} t={15} /></div> : null}
          </div>
        </div>
        <p style={{ margin: "26px 0 0", fontSize: t.length < 110 ? 23 : t.length < 240 ? 19 : t.length < 350 ? 17 : 15, lineHeight: 1.45, fontWeight: 500, whiteSpace: "pre-line", maxHeight: 340, overflow: "hidden", overflowWrap: "anywhere" }}>{t || "sua resenha aparece aqui."}</p>
      </div>
    </Pagina>
  );
}

function Ficha(p: P) {
  const l = p.d.livro!;
  const fim = l.lidoEm && !l.lidoSoAno ? new Date(l.lidoEm) : null;
  const linhas = [
    ["nota", l.nota ? vg(l.nota) : ""],
    ["leitura", p.d.dias ?? ""],
    ["páginas", l.paginas ? String(l.paginas) : ""],
    ["formato", formatoDe(l.formato)?.curto ?? ""],
    ["terminou em", fim ? fim.toLocaleDateString("pt-BR", l.lidoSoMes ? { month: "long" } : { day: "numeric", month: "long" }) : ""],
  ].filter(([, v]) => v);
  return (
    <Pagina p={p}>
      <Capa l={l} largura={92} />
      {nome(l, 20, 22)}
      <Autoria p={p} t={13} />
      <div style={{ width: "100%", marginTop: 20 }}>
        {linhas.map(([r, v]) => <div key={r} style={{ display: "flex", justifyContent: "space-between", padding: "11px 0", fontSize: 14, borderBottom: `1px solid color-mix(in srgb, ${p.olhar.texto} 16%, transparent)` }}><span style={{ opacity: 0.8 }}>{r}</span><b style={{ fontWeight: 700 }}>{v}</b></div>)}
      </div>
    </Pagina>
  );
}

const Parcial = ({ m }: { m: Mes }) => (m.parcial ? <span style={{ opacity: 0.8 }}> até agora</span> : null);

function DasCapas(p: P) {
  const m = p.d.mes!;
  return (
    <Pagina p={p}>
      <p style={{ margin: "0 0 22px", fontSize: 32, fontWeight: 600, letterSpacing: "-.03em", lineHeight: 1 }}>{m.nome}</p>
      <Capas livros={m.livros} w={280} h={330} vao={10} max={m.livros.length < 3 ? 130 : 88} pal={p.olhar} />
      <p style={{ margin: "22px 0 0", fontSize: 14, fontWeight: 600 }}>{contar(total(m))}<Parcial m={m} /></p>
      {doMes(p) ? <p style={{ margin: "5px 0 0", fontSize: 13, fontWeight: 500, opacity: 0.85 }}>{doMes(p)}</p> : null}
    </Pagina>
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
    <Pagina p={p}>
      <p style={{ margin: "0 0 18px", fontSize: 32, fontWeight: 600, letterSpacing: "-.03em", lineHeight: 1 }}>{m.nome}</p>
      <div style={{ width: "100%" }}>
        <Grade m={m} alto={380} cel={(dia, h) => {
          const fins = m.livros.filter((l) => diaDoFim(l) === dia);
          if (!fins.length) return <span style={{ opacity: 0.6 }}>{dia}</span>;
          return <span style={{ position: "relative", display: "block" }}><Capa l={fins[0]} largura={Math.min(36, (h - 5) / 1.5)} sombra={false} />{fins.length > 1 ? <b style={{ position: "absolute", right: -4, bottom: -3, padding: "0 4px", borderRadius: 8, fontSize: 10, lineHeight: "15px", background: p.olhar.acento, color: p.olhar.escura ? "#38101a" : "#fffaf0" }}>+{fins.length - 1}</b> : null}</span>;
        }} />
      </div>
      <p style={{ margin: "14px 0 0", fontSize: 14, fontWeight: 600 }}>{contar(total(m))}<Parcial m={m} /></p>
    </Pagina>
  );
}

function Numeros(p: P) {
  const m = p.d.mes!;
  return (
    <Pagina p={p}>
      <p style={{ margin: "0 0 14px", fontFamily: serif, fontStyle: "italic", fontSize: 24, lineHeight: 1 }}>{m.nome}</p>
      <p style={grande}>{total(m)}</p>
      <p style={{ margin: "6px 0 0", fontSize: 15, fontWeight: 600 }}>{total(m) === 1 ? "livro" : "livros"}<Parcial m={m} /></p>
      <div style={{ marginTop: 28 }}><Capas livros={m.livros.slice(0, 14)} w={250} h={130} vao={7} max={44} pal={p.olhar} /></div>
      {doMes(p) ? <p style={{ margin: "22px 0 0", fontSize: 13, fontWeight: 600 }}>{doMes(p)}</p> : null}
    </Pagina>
  );
}

export const favoritoDo = (m?: Mes) => [...(m?.livros ?? [])].filter((l) => l.nota).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0))[0];
function Favorito(p: P) {
  const l = favoritoDo(p.d.mes) ?? p.d.mes!.livros[0];
  const com = { ...p, d: { ...p.d, livro: l } };
  return (
    <Pagina p={p}>
      <p style={{ margin: "0 0 26px", fontFamily: serif, fontStyle: "italic", fontSize: 22, lineHeight: 1.1 }}>o favorito de {p.d.mes!.nome}</p>
      <Capa l={l} largura={142} />
      {nome(l, 22, 26)}
      <Autoria p={com} />
      {p.tem("nota") && l.nota ? <div style={{ marginTop: 16 }}><Nota n={l.nota} cor={p.olhar.acento} t={20} /></div> : null}
    </Pagina>
  );
}

/** as capas do mês, uma por cima da outra */
function Leque({ livros }: { livros: LivroSalvo[] }) {
  return <span style={{ display: "flex", flex: "none" }}>{livros.slice(0, 3).map((l, i) => <span key={l.id} style={{ width: 48, height: 72, flex: "none", borderRadius: 10, overflow: "hidden", marginLeft: i ? -20 : 0, position: "relative" }}><Capa l={l} largura={48} sombra={false} /></span>)}</span>;
}

/** o que vai dentro do vidro */
function DentroDoVidro({ p }: { p: P }) {
  const { d, tem } = p;
  const branco = "#ffffff";
  const linha: CSSProperties = { display: "block", marginTop: 2, fontSize: 13, lineHeight: 1.35, fontWeight: 500, opacity: 0.88 };
  const cola = (t: string) => (t ? <span style={linha}>{t}</span> : null);
  const pe = tem("arroba") && d.arroba ? `@${d.arroba} no bookside` : "";
  if (d.mes) return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "9px 20px 9px 9px" }}>
      <Leque livros={d.mes.livros} />
      <div style={{ whiteSpace: "nowrap" }}><b style={{ display: "block", fontSize: 18, lineHeight: 1.2, fontWeight: 700 }}>{d.mes.nome}</b>{cola(contar(total(d.mes)))}{cola(doMes(p))}{cola(pe)}</div>
    </div>
  );
  const l = d.livro!;
  const lido = l.status === "lido";
  const medida = lido ? (tem("nota") && l.nota ? <span style={{ display: "block", marginTop: 7 }}><Nota n={l.nota} cor={branco} t={14} /></span> : null)
    : tem("progresso") ? (d.progresso !== undefined ? <span style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 9, fontSize: 12, fontWeight: 700 }}><Fio p={d.progresso} cor={branco} w={118} />{d.progresso}%</span> : d.pagina ? cola(d.pagina) : null) : null;
  const curto = <Titulo3Linhas texto={tituloLimpo(l.titulo)} tam={17} style={{ margin: 0, fontWeight: 700 }} />;
  const trecho = tem("trecho") ? cortar(semAspas(d.trecho), 240) : "";
  if (trecho) return (
    <div style={{ width: 280, padding: "18px 20px" }}>
      <p style={{ margin: 0, fontFamily: serif, fontStyle: "italic", fontSize: trecho.length < 90 ? 20 : 16, lineHeight: 1.35, overflowWrap: "anywhere" }}>“{trecho}”</p>
      <div style={{ display: "flex", alignItems: "center", gap: 11, marginTop: 14 }}>
        <span style={{ width: 30, height: 45, flex: "none", borderRadius: 7, overflow: "hidden" }}><Capa l={l} largura={30} sombra={false} /></span>
        <div style={{ minWidth: 0 }}><b style={{ display: "block", fontSize: 13, lineHeight: 1.25, fontWeight: 700 }}>{tituloLimpo(l.titulo)}</b>{tem("autoria") ? <span style={{ fontSize: 12, opacity: 0.88 }}>{l.autor}</span> : null}{pe ? <span style={{ display: "block", fontSize: 12, opacity: 0.88 }}>{pe}</span> : null}</div>
      </div>
    </div>
  );
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 13, padding: "9px 20px 9px 9px" }}>
      <span style={{ width: 54, height: 80, flex: "none", borderRadius: 13, overflow: "hidden" }}><Capa l={l} largura={54} sombra={false} /></span>
      <div style={{ minWidth: 120, maxWidth: 186 }}>{curto}{tem("autoria") ? cola(l.autor) : null}{medida}{cola(detalhe(p))}{cola(pe)}</div>
    </div>
  );
}

/**
 * O adesivo de vidro. O desfoque não é filtro do navegador (some na imagem salva em alguns iPhones):
 * é a mesma foto, já desfocada, vista só por dentro do cartão e no mesmo lugar da foto de trás.
 */
function Vidro({ p, lugar, atras }: { p: P; lugar?: Lugar; atras?: ReactNode }) {
  const escuro = p.modo === "escuro";
  return (
    <div style={{ position: "relative", overflow: "hidden", width: "max-content", borderRadius: 22, color: "#fff", textAlign: "left", background: atras ? "transparent" : escuro ? "rgba(43,26,31,.78)" : "rgba(150,118,112,.62)" }}>
      {atras && lugar ? <div aria-hidden style={{ position: "absolute", left: "50%", top: "50%", width: 360, height: "100%", transformOrigin: "0 0", transform: `scale(${1 / lugar.s}) rotate(${-lugar.r}deg) translate(${-lugar.x}px, ${-lugar.y}px)` }}>{atras}</div> : null}
      {atras ? <div aria-hidden style={{ position: "absolute", inset: 0, background: escuro ? "rgba(30,14,19,.6)" : "linear-gradient(rgba(60,30,34,.2), rgba(60,30,34,.2)), rgba(255,255,255,.2)" }} /> : null}
      <div aria-hidden style={{ position: "absolute", inset: 0, borderRadius: 22, border: "1px solid rgba(255,255,255,.24)" }} />
      <div style={{ position: "relative" }}><DentroDoVidro p={p} /></div>
    </div>
  );
}

const ARTES: Record<Exclude<IdModelo, "foto" | "adesivo">, (p: P) => ReactNode> = { capa: DaCapa, numero: Numero, trecho: Trecho, nota: DaNota, resenha: Resenha, ficha: Ficha, capas: DasCapas, calendario: Calendario, numeros: Numeros, favorito: Favorito };

type Arte = { modelo: IdModelo; d: Dados; modo: Modo; fundo: Fundo; cores: string | null; mostra: Item[]; formato: Formato; lugar?: Lugar };
export const ArteLeitura = forwardRef<HTMLDivElement, Arte>(function ArteLeitura({ modelo, d, modo, fundo, cores, mostra, formato, lugar = LUGAR }, ref) {
  const adesivo = modelo === "adesivo";
  const olhar = olharDe(fundo, modo, cores);
  const p: P = { d, modo, olhar, tem: (i) => mostra.includes(i), story: formato === "story" };
  const letra: CSSProperties = { fontFamily: "var(--font-sans)", lineHeight: 1.2 };
  // só o cartão, com o fundo transparente
  if (adesivo) return <div ref={ref} style={{ ...letra, width: "max-content" }}><Vidro p={p} /></div>;
  const alto = ALTURA[formato];
  const foto = (src: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" style={{ position: "absolute", left: 0, top: 0, width: 360, maxWidth: "none", height: alto, objectFit: "cover", objectPosition: `${d.posicao}% ${d.posicao}%` }} />
  );
  const naFoto = fundo.tipo === "foto";
  // fora do story o adesivo se aproxima do meio na mesma proporção
  const onde = { ...lugar, y: (lugar.y * alto) / ALTURA.story };
  const Conteudo = modelo === "foto" ? null : ARTES[modelo];
  return (
    <div ref={ref} style={{ ...letra, position: "relative", width: 360, height: alto, overflow: "hidden", background: olhar.css, color: olhar.texto, textAlign: "left" }}>
      {naFoto ? (d.foto ? foto(d.foto.inteira) : <div style={{ position: "absolute", inset: 0, background: "linear-gradient(200deg, #c9b3a6, #8d6c66)" }} />) : null}
      {Conteudo ? <>
        {naFoto ? <div aria-hidden style={{ position: "absolute", inset: 0, background: modo === "claro" ? "rgba(251,244,234,.74)" : "rgba(24,9,14,.6)" }} /> : null}
        <Conteudo {...p} />
      </> : (
        <div style={{ position: "absolute", left: onde.x, top: onde.y, width: "max-content", transform: `translate(-50%, -50%) rotate(${onde.r}deg) scale(${onde.s})` }}>
          <Vidro p={p} lugar={onde} atras={naFoto ? (d.foto ? foto(d.foto.borrada) : <div style={{ position: "absolute", left: 0, top: 0, width: 360, height: alto, background: "linear-gradient(200deg, #c9b3a6, #8d6c66)" }} />) : <div style={{ position: "absolute", left: 0, top: 0, width: 360, height: alto, background: olhar.css }} />} />
        </div>
      )}
    </div>
  );
});
