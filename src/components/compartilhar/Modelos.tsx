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
export type IdModelo = "foto" | "capa" | "numero" | "trecho" | "nota" | "resenha" | "ficha" | "capas" | "calendario" | "numeros" | "favorito" | "adesivo" | "minima" | "destaque" | "revista" | "cartaofoto" | "cartao" | "semfundo";
export const MODELOS: Record<Tipo, [IdModelo, string][]> = {
  lendo: [["foto", "na sua foto"], ["cartaofoto", "foto com cartão"], ["minima", "mínima"], ["destaque", "destaque"], ["capa", "capa"], ["numero", "número"], ["trecho", "trecho"], ["adesivo", "adesivo de vidro"], ["cartao", "adesivo cartão"], ["semfundo", "sem fundo"]],
  terminei: [["foto", "na sua foto"], ["cartaofoto", "foto com cartão"], ["minima", "mínima"], ["destaque", "destaque"], ["capa", "capa"], ["nota", "nota"], ["resenha", "resenha"], ["ficha", "ficha"], ["adesivo", "adesivo de vidro"], ["cartao", "adesivo cartão"], ["semfundo", "sem fundo"]],
  mes: [["foto", "na sua foto"], ["cartaofoto", "foto com cartão"], ["capas", "capas"], ["revista", "revista"], ["calendario", "calendário"], ["numeros", "números"], ["favorito", "favorito"], ["adesivo", "adesivo de vidro"], ["cartao", "adesivo cartão"], ["semfundo", "sem fundo"]],
};
/** sai só o recorte, com o fundo transparente, para colar num story */
export const ehAdesivo = (m: IdModelo) => m === "adesivo" || m === "cartao" || m === "semfundo";
/** os clássicos abrem no fundo neutro, como sempre foram */
export const fundoInicial = (m: IdModelo): Fundo => (m === "adesivo" || m === "semfundo" ? { tipo: "nenhum" } : m === "foto" || m === "cartaofoto" ? { tipo: "foto" } : ["minima", "destaque", "resenha", "capas", "revista", "calendario", "cartao"].includes(m) ? { tipo: "cor", cor: "neutro" } : { tipo: "capa" });
export type Item = "nota" | "autoria" | "progresso" | "dias" | "paginas" | "media" | "trecho" | "arroba";
export const NOME_DO_ITEM: Record<Item, string> = { nota: "nota", autoria: "autoria", progresso: "progresso", dias: "dias", paginas: "páginas", media: "nota média", trecho: "trecho", arroba: "seu @" };
/** o que dá para ligar e desligar em cada modelo */
export function itensDo(tipo: Tipo, m: IdModelo): Item[] {
  const vidro = m === "foto" || m === "adesivo";
  if (m === "minima") return tipo === "lendo" ? ["arroba"] : ["nota", "arroba"];
  if (m === "destaque") return tipo === "lendo" ? ["autoria", "arroba"] : ["nota", "autoria", "dias", "paginas", "arroba"];
  if (m === "semfundo") return tipo === "terminei" ? ["nota"] : [];
  if (m === "cartao" || m === "cartaofoto") return tipo === "mes" ? ["paginas"] : tipo === "lendo" ? [] : ["nota", "dias", "paginas"];
  if (m === "resenha") return ["nota", "arroba"];
  if (m === "capas") return ["nota", "arroba"];
  if (tipo === "mes") return m === "favorito" ? ["nota", "autoria", "arroba"] : m === "calendario" ? ["arroba"] : ["paginas", "media", "arroba"];
  if (tipo === "lendo") return m === "numero" || m === "trecho" ? ["autoria", "arroba"] : ["progresso", "autoria", ...(vidro ? ["trecho" as const] : []), "arroba"];
  if (m === "ficha") return ["autoria", "arroba"];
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

/** o que já vem ligado em cada modelo */
export const ligadosNo = (tipo: Tipo, m: IdModelo): Item[] => itensDo(tipo, m).filter((i) => i === "nota" || i === "autoria" || i === "progresso" || (tipo === "mes" ? i === "paginas" || (m === "revista" && i === "media") : ["destaque", "cartao", "cartaofoto"].includes(m) && (i === "dias" || i === "paginas")));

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
    if (largura >= melhor.largura) melhor = { largura: Math.floor(largura), cols };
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
const detalhe = ({ d, tem }: Pick<P, "d" | "tem">) => [tem("dias") ? d.dias : "", tem("paginas") ? d.paginas : ""].filter(Boolean).join(" · ");
const doMes = ({ d, tem }: P) => [tem("paginas") && d.mes!.paginas ? `${d.mes!.paginas} páginas` : "", tem("media") && d.mes!.media ? `média ${d.mes!.media}` : ""].filter(Boolean).join(" · ");
const Autoria = ({ p, t = 14 }: { p: P; t?: number }) => (p.tem("autoria") && p.d.livro?.autor ? <p style={{ margin: "5px 0 0", fontSize: t, fontWeight: 500, opacity: 0.85 }}>{p.d.livro.autor}</p> : null);
const Detalhe = ({ texto }: { texto: string }) => (texto ? <p style={{ margin: "14px 0 0", fontSize: 13, fontWeight: 600 }}>{texto}</p> : null);
const nome = (l: LivroSalvo, tam: number, cima: number) => <Titulo3Linhas texto={tituloLimpo(l.titulo)} tam={tam} style={{ margin: `${cima}px 0 0`, fontWeight: 600, letterSpacing: "-.02em", flexShrink: 0, width: "100%" }} />;

function DaCapa(p: P) {
  const l = p.d.livro!;
  return (
    <Pagina p={p}>
      <Capa l={l} largura={118} />
      {nome(l, 20, 24)}
      <Autoria p={p} />
      {l.status !== "lido" ? (p.tem("progresso") ? <>{p.d.progresso !== undefined ? <div style={{ marginTop: 22 }}><Fio p={p.d.progresso} cor={p.olhar.acento} w={190} t={18} /></div> : null}{p.d.pagina ? <Detalhe texto={p.d.pagina} /> : null}</> : null) : p.tem("nota") && l.nota ? <div style={{ marginTop: 18 }}><Nota n={l.nota} cor={p.olhar.acento} t={20} /></div> : null}
      <Detalhe texto={detalhe(p)} />
    </Pagina>
  );
}

const grande: CSSProperties = { margin: 0, fontSize: 64, lineHeight: 1, fontWeight: 300, letterSpacing: "-.05em" };

/** lendo: quanto já foi */
function Numero(p: P) {
  const l = p.d.livro!;
  return (
    <Pagina p={p}>
      {p.d.progresso !== undefined ? <p style={grande}>{p.d.progresso}<span style={{ fontSize: 27 }}>%</span></p> : <p style={{ margin: 0, fontSize: 34, fontWeight: 300 }}>{p.d.pagina ?? "lendo"}</p>}
      <div style={{ marginTop: 26 }}><Capa l={l} largura={78} /></div>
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
      <div style={{ marginTop: 14 }}><Nota n={l.nota} cor={p.olhar.acento} t={18} /></div>
      <div style={{ marginTop: 30 }}><Capa l={l} largura={78} /></div>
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


function Numeros(p: P) {
  const m = p.d.mes!;
  return (
    <Pagina p={p}>
      <p style={{ margin: "0 0 14px", fontFamily: serif, fontStyle: "italic", fontSize: 24, lineHeight: 1 }}>{m.nome}</p>
      <p style={grande}>{total(m)}</p>
      <p style={{ margin: "6px 0 0", fontSize: 15, fontWeight: 600 }}>{total(m) === 1 ? "livro" : "livros"}<Parcial m={m} /></p>
      <div style={{ marginTop: 28 }}><Capas livros={m.livros.slice(0, 14)} w={250} h={130} vao={7} max={38} pal={p.olhar} /></div>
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
      <Capa l={l} largura={118} />
      {nome(l, 19, 22)}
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

// ───────── os modelos clássicos: chapados, com a letra de revista ─────────

/** como os clássicos recebem as escolhas: `solto` é o cartão sozinho, com a cor do fundo escolhido */
type V = { d: Dados; pal: Paleta; css: string; story: boolean; tem: P["tem"]; naFoto?: boolean; solto?: boolean };
const revista = "var(--font-revista), Georgia, serif";

/** moldura com a área útil no meio e a marca no pé */
function Base({ p, children, marca = "centro" }: { p: V; children: ReactNode; marca?: "centro" | "esquerda" }) {
  return (
    <div style={{ position: "absolute", inset: 0, boxSizing: "border-box", padding: p.story ? "58px 30px 54px" : "26px 28px 24px", display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, minHeight: 0, position: "relative" }}>{children}</div>
      <div style={{ display: "flex", justifyContent: marca === "centro" ? "center" : "flex-start", paddingTop: p.story ? 18 : 12 }}><div style={{ display: "flex", flexDirection: "column", alignItems: marca === "centro" ? "center" : "flex-start", gap: 6 }}><Marca pal={p.pal} />{p.tem("arroba") && p.d.arroba ? <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.8 }}>@{p.d.arroba}</span> : null}</div></div>
    </div>
  );
}

function Minima(p: V) {
  const { d, pal, story } = p;
  const lendo = d.livro!.status !== "lido";
  const w = story ? 144 : 120;
  return (
    <Base p={p}>
      <div style={{ ...centro, height: "100%" }}>
        <Capa l={d.livro!} largura={w} />
        {lendo && d.progresso !== undefined ? <div style={{ width: w, height: 3, marginTop: 24, background: `${pal.texto}2b` }}><div style={{ width: `${d.progresso}%`, height: 3, background: pal.acento }} /></div> : null}
        {!lendo && d.livro!.nota && p.tem("nota") ? <div style={{ marginTop: 24 }}><Nota n={d.livro!.nota} cor={pal.acento} t={21} /></div> : null}
        <p style={{ margin: "14px 0 0", fontSize: 17, fontWeight: 600 }}>{lendo ? (d.progresso !== undefined ? `Lendo, ${d.progresso}%` : d.pagina ? `Lendo, ${d.pagina}` : "Lendo") : "Lido"}</p>
      </div>
    </Base>
  );
}

function Resenha(p: V) {
  const { d, pal, story } = p;
  const limite = (story ? LIMITE_TEXTO : 230);
  const texto = d.resenha.trim();
  const curto = texto.length > limite ? `${texto.slice(0, limite).replace(/\s+\S*$/, "")}…` : texto;
  const tam = story ? (curto.length < 110 ? 27 : curto.length < 240 ? 22 : curto.length < 350 ? 19 : 17) : curto.length < 110 ? 20 : 16;
  return (
    <Base p={p} marca="esquerda">
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16 }}>
        <Capa l={d.livro!} largura={story ? 92 : 68} />
        <div style={{ minWidth: 0 }}>
          <Titulo3Linhas texto={tituloLimpo(d.livro!.titulo)} tam={17} style={{ margin: "0 0 10px", fontWeight: 700 }} />
          <Nota n={p.tem("nota") ? d.livro!.nota : undefined} cor={pal.acento} t={20} />
        </div>
      </div>
      <p style={{ margin: story ? "28px 0 0" : "18px 0 0", fontFamily: revista, fontSize: tam, lineHeight: 1.38, whiteSpace: "pre-line", maxHeight: story ? 338 : 226, overflow: "hidden", overflowWrap: "anywhere" }}>{curto || "Sua resenha aparece aqui."}</p>
    </Base>
  );
}

const rotuloMini: CSSProperties = { margin: 0, fontSize: 11, fontWeight: 700, letterSpacing: ".18em", textTransform: "uppercase" };

/** capa grande no meio, com o título em letra de revista */
function Destaque(p: V) {
  const { d, pal, story } = p;
  const l = d.livro!;
  const lendo = l.status !== "lido";
  const w = story ? 168 : 112;
  const linha = lendo ? [d.progresso !== undefined ? `${d.progresso}%` : "", d.pagina].filter(Boolean).join(" · ") : detalhe(p);
  return (
    <Base p={p}>
      <div style={{ ...centro, height: "100%", justifyContent: story ? "flex-start" : "center", paddingTop: story ? 8 : 0 }}>
        <p style={{ ...rotuloMini, color: pal.acento }}>{lendo ? "lendo agora" : "terminei"}</p>
        <div style={{ marginTop: story ? 30 : 16 }}><Capa l={l} largura={w} /></div>
        {lendo ? (
          d.progresso !== undefined ? <div style={{ width: "100%", height: 5, marginTop: story ? 26 : 16, borderRadius: 3, background: `${pal.texto}2b` }}><div style={{ width: `${d.progresso}%`, height: 5, borderRadius: 3, background: pal.acento }} /></div> : null
        ) : l.nota && p.tem("nota") ? <div style={{ marginTop: story ? 26 : 16 }}><Nota n={l.nota} cor={pal.acento} t={story ? 22 : 18} /></div> : null}
        <Titulo3Linhas texto={tituloLimpo(l.titulo)} tam={story ? 30 : 22} style={{ margin: story ? "16px 0 0" : "10px 0 0", fontFamily: revista, fontWeight: 500, letterSpacing: "-.02em", textAlign: "center", color: pal.acento, flexShrink: 0, width: "100%" }} />
        {l.autor && p.tem("autoria") ? <p style={{ margin: "6px 0 0", fontSize: 14 }}>{l.autor}</p> : null}
        {linha ? <p style={{ margin: story ? "14px 0 0" : "8px 0 0", fontSize: 13, opacity: 0.85 }}>{linha}</p> : null}
      </div>
    </Base>
  );
}

/** o mês em letra grande, as capas e os números do mês */
function Revista(p: V) {
  const { d, pal, story } = p;
  const m = d.mes!;
  const fav = [...m.livros].filter((l) => l.nota).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0))[0];
  const numeros = [{ v: String(m.total ?? m.livros.length), r: (m.total ?? m.livros.length) === 1 ? "livro" : "livros" }, ...(p.tem("paginas") && m.paginas ? [{ v: m.paginas, r: "páginas" }] : []), ...(p.tem("media") && m.media ? [{ v: m.media, r: "nota média" }] : [])];
  return (
    <Base p={p} marca="esquerda">
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <p style={{ ...rotuloMini, color: pal.acento }}>{m.parcial ? "meu mês até agora" : "meu mês"}</p>
        <p style={{ margin: "2px 0 0", fontFamily: revista, fontStyle: "italic", fontWeight: 500, fontSize: story ? 58 : 44, lineHeight: 1.02, letterSpacing: "-.03em", color: pal.acento }}>{m.nome}</p>
        <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", padding: "8px 0" }}><Capas livros={m.livros} w={300} h={story ? 330 : 170} vao={10} max={story ? 132 : 92} pal={pal} /></div>
        <div style={{ display: "flex", borderTop: `1px solid ${pal.texto}`, paddingTop: 12 }}>
          {numeros.map((n, i) => <div key={n.r} style={{ flex: 1, minWidth: 0, paddingLeft: i ? 10 : 0, borderLeft: i ? `1px solid ${pal.texto}33` : "none" }}><p style={{ margin: 0, fontFamily: revista, fontSize: 26, lineHeight: 1, color: pal.acento }}>{n.v}</p><p style={{ margin: "3px 0 0", fontSize: 11, opacity: 0.8 }}>{n.r}</p></div>)}
        </div>
        {fav ? <p style={{ margin: "12px 0 0", fontSize: 12, opacity: 0.85, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>favorito do mês: <b>{tituloLimpo(fav.titulo)}</b></p> : null}
      </div>
    </Base>
  );
}

function Calendario(p: V) {
  const m = p.d.mes!;
  return (
    <Base p={p} marca="esquerda">
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", height: p.story ? 66 : 46 }}>
        <span style={{ fontSize: p.story ? 48 : 34, lineHeight: 1, fontWeight: 500, letterSpacing: "-.05em", color: p.pal.acento }}>{m.nome}</span><b style={{ fontSize: 15 }}>{contar(m.total ?? m.livros.length)}{m.parcial ? " até agora" : ""}</b>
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

function SoCapas(p: V) {
  const m = p.d.mes!;
  return (
    <Base p={p}>
      <div style={{ ...centro, height: "100%", justifyContent: "flex-start" }}>
        <p style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{m.nome}{m.parcial ? " · até agora" : ""}</p>
        <div style={{ flex: 1, display: "flex", alignItems: "center" }}><Capas livros={m.livros} w={300} h={p.story ? 430 : 310} vao={14} max={150} notas={p.tem("nota")} pal={p.pal} /></div>
      </div>
    </Base>
  );
}

/** o cartão sozinho é o adesivo; com a foto atrás, é o modelo Foto */
function Cartao(p: V) {
  const { d, pal, story } = p;
  const m = d.mes;
  const l = d.livro;
  const lido = l?.status === "lido";
  const pe = m ? (p.tem("paginas") && m.paginas ? `${m.paginas} páginas` : "") : lido ? detalhe(p) : d.pagina;
  return (
      <div style={{ boxSizing: "border-box", padding: 18, borderRadius: 22, background: p.solto ? p.css : pal.fundo, color: pal.texto }}>
        {m ? (
          <>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 14 }}><span style={{ fontSize: 36, lineHeight: 1, fontWeight: 500, letterSpacing: "-.05em", color: pal.acento }}>{m.nome}</span><b style={{ fontSize: 15 }}>{contar(m.total ?? m.livros.length)}{m.parcial ? " até agora" : ""}</b></div>
            <Capas livros={m.livros} w={280} h={story ? 150 : 110} vao={8} max={64} pal={pal} />
          </>
        ) : l ? (
          <div style={{ display: "flex", gap: 16, alignItems: "flex-end" }}>
            <Capa l={l} largura={story ? 78 : 68} sombra={false} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <b style={{ fontSize: 15 }}>{lido ? "Lido" : "Lendo"}</b>
              <Titulo3Linhas texto={tituloLimpo(l.titulo)} tam={18} style={{ margin: "4px 0 10px", fontFamily: "var(--font-sans)", fontWeight: 600, letterSpacing: "-.02em" }} />
              {lido ? <Nota n={p.tem("nota") ? l.nota : undefined} cor={pal.acento} t={22} /> : d.progresso !== undefined ? <span style={{ fontSize: 36, lineHeight: 1, fontWeight: 500, letterSpacing: "-.04em", color: pal.acento }}>{d.progresso}%</span> : null}
            </div>
          </div>
        ) : null}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 15, fontSize: 13, fontWeight: 500 }}><span>{pe}</span><Marca pal={pal} alto={16} /></div>
      </div>
  );
}

function CartaoNaFoto(p: V) {
  const { d, story, naFoto } = p;
  return (
    <>
      {naFoto ? (d.foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={d.foto.inteira} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${d.posicao}% ${d.posicao}%` }} />
      ) : <div style={{ position: "absolute", inset: 0, background: "linear-gradient(200deg, #c9b3a6, #8d6c66)", color: "#fff", ...centro, paddingBottom: 160, fontSize: 17, fontWeight: 600 }}>sua foto</div>) : null}
      <div style={{ position: "absolute", left: 22, right: 22, bottom: story ? 56 : 22 }}><Cartao {...p} /></div>
    </>
  );
}

/** sem cartão nenhum: só a capa e o texto, para colar em cima da própria foto */
function SemFundo(p: V) {
  const { d, pal } = p;
  const m = d.mes;
  const l = d.livro;
  const lido = l?.status === "lido";
  return (
    <div style={{ ...centro, padding: "6px 10px", color: pal.texto }}>
      {m ? (
        <>
          <span style={{ fontSize: 40, lineHeight: 1, fontWeight: 500, letterSpacing: "-.05em", color: pal.acento }}>{m.nome}</span>
          <div style={{ marginTop: 14, width: 296 }}><Capas livros={m.livros} w={296} h={170} vao={8} max={70} pal={pal} /></div>
          <b style={{ marginTop: 12, fontSize: 15 }}>{contar(m.total ?? m.livros.length)}{m.parcial ? " até agora" : ""}</b>
        </>
      ) : l ? (
        <>
          <Capa l={l} largura={150} />
          <Titulo3Linhas texto={tituloLimpo(l.titulo)} tam={20} style={{ margin: "18px 0 8px", fontWeight: 700, letterSpacing: "-.02em", textAlign: "center", maxWidth: 280 }} />
          {lido ? <Nota n={p.tem("nota") ? l.nota : undefined} cor={pal.acento} t={22} /> : d.progresso !== undefined ? <span style={{ fontSize: 30, lineHeight: 1, fontWeight: 600, letterSpacing: "-.04em", color: pal.acento }}>{d.progresso}%</span> : <b style={{ fontSize: 15 }}>lendo</b>}
        </>
      ) : null}
      <div style={{ marginTop: 14 }}><Marca pal={pal} alto={16} /></div>
    </div>
  );
}

const ARTES: Partial<Record<IdModelo, (p: P) => ReactNode>> = { capa: DaCapa, numero: Numero, trecho: Trecho, nota: DaNota, ficha: Ficha, numeros: Numeros, favorito: Favorito };
const CLASSICOS: Partial<Record<IdModelo, (p: V) => ReactNode>> = { minima: Minima, destaque: Destaque, resenha: Resenha, capas: SoCapas, revista: Revista, calendario: Calendario, cartaofoto: CartaoNaFoto, cartao: Cartao, semfundo: SemFundo };

type Arte = { modelo: IdModelo; d: Dados; modo: Modo; fundo: Fundo; cores: string | null; mostra: Item[]; formato: Formato; lugar?: Lugar };
export const ArteLeitura = forwardRef<HTMLDivElement, Arte>(function ArteLeitura({ modelo, d, modo, fundo, cores, mostra, formato, lugar = LUGAR }, ref) {
  const olhar = olharDe(fundo, modo, cores);
  const p: P = { d, modo, olhar, tem: (i) => mostra.includes(i), story: formato === "story" };
  const letra: CSSProperties = { fontFamily: "var(--font-sans)", lineHeight: 1.2 };
  // só o cartão, com o fundo transparente
  const Classico = CLASSICOS[modelo];
  const v: V = { d, pal: olhar, css: olhar.css, story: p.story, tem: p.tem, naFoto: fundo.tipo === "foto" };
  if (Classico && ehAdesivo(modelo)) return <div ref={ref} style={{ ...letra, width: 316, textAlign: "left" }}><Classico {...v} story solto /></div>;
  if (modelo === "adesivo") return <div ref={ref} style={{ ...letra, width: "max-content" }}><Vidro p={p} /></div>;
  const alto = ALTURA[formato];
  const foto = (src: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" style={{ position: "absolute", left: 0, top: 0, width: 360, maxWidth: "none", height: alto, objectFit: "cover", objectPosition: `${d.posicao}% ${d.posicao}%` }} />
  );
  const naFoto = fundo.tipo === "foto";
  // fora do story o adesivo se aproxima do meio na mesma proporção
  const onde = { ...lugar, y: (lugar.y * alto) / ALTURA.story };
  const Conteudo = ARTES[modelo];
  return (
    <div ref={ref} style={{ ...letra, position: "relative", width: 360, height: alto, overflow: "hidden", background: olhar.css, color: olhar.texto, textAlign: "left" }}>
      {naFoto ? (d.foto ? foto(d.foto.inteira) : <div style={{ position: "absolute", inset: 0, background: "linear-gradient(200deg, #c9b3a6, #8d6c66)" }} />) : null}
      {Classico ? <>
        {naFoto && modelo !== "cartaofoto" ? <div aria-hidden style={{ position: "absolute", inset: 0, background: modo === "claro" ? "rgba(251,244,234,.74)" : "rgba(24,9,14,.6)" }} /> : null}
        <Classico {...v} />
      </> : Conteudo ? <>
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
