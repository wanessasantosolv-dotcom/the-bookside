"use client";

import { createContext, forwardRef, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Capa, capaSegura } from "@/components/story/Stories";
import { corDoLivro } from "@/lib/cores";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { ALTURA, type Formato } from "@/components/compartilhar/Painel";
import type { Paleta } from "@/components/compartilhar/paletas";
import { bandeira } from "@/lib/destaques-leitura";
import type { FichaAno, GrupoDeCapas, Tela } from "./telas";
import styles from "./Celestial.module.css";
import mapaMundi from "./mapa-mundi.json";

const creme = "#f6f0e5";
const manteiga = "#f1dfa0";
const vinho = "#75132c";
const serif = "var(--font-fraunces), Georgia, serif";
const sans = "var(--font-manrope), sans-serif";
const n = (v: number) => v.toLocaleString("pt-BR");
const pares: Record<string, [string, string, string]> = {
  abertura: ["#59172a", creme, manteiga],
  livros: ["#f1dfa0", vinho, vinho],
  mosaico: ["#59172a", creme, manteiga], meses: ["#35466c", creme, manteiga],
  devorado: ["#f1dfa0", vinho, vinho], paises: ["#dbe1ec", "#35466c", "#35466c"], relogio: ["#e8d9bc", "#54202f", vinho], sequencia: ["#d4dba0", "#404b37", "#404b37"], frase: [creme, vinho, vinho],
  paginas: ["#dbe1ec", "#35466c", "#35466c"],
  mes: ["#d4dba0", "#404b37", "#404b37"],
  genero: ["#e6b9c3", vinho, vinho],
  autor: [creme, vinho, vinho],
  favorito: ["#35466c", creme, manteiga], menornota: ["#e6b9c3", vinho, vinho], favoritados: ["#e6b9c3", vinho, vinho], recorde: ["#f1dfa0", vinho, vinho],
  foco: ["#e8d9bc", "#54202f", vinho],
  formatos: ["#e1e4d3", "#404b37", "#404b37"],
  conquistas: ["#edcdd4", vinho, vinho],
  resumo: ["#59172a", creme, manteiga],
  meta: ["#e6b9c3", vinho, vinho], mulheres: ["#edcdd4", vinho, vinho],
  perfilgenero: ["#e6b9c3", vinho, vinho], perfilautor: [creme, vinho, vinho], perfilformato: ["#e1e4d3", "#404b37", "#404b37"],
  perfilmundo: ["#dbe1ec", "#35466c", "#35466c"], perfilhora: ["#e8d9bc", "#54202f", vinho], perfilvozes: ["#edcdd4", vinho, vinho],
  perfildescobertas: ["#dbe1ec", "#35466c", "#35466c"], novasvozes: ["#f1dfa0", vinho, vinho], perfiltempo: ["#dbe1ec", "#35466c", "#35466c"], decadas: ["#e8d9bc", "#54202f", vinho],
};
const noites: Record<string, [string, string]> = {
  abertura: ["#232b48", "#f6d17f"], livros: ["#482b40", "#f8d88d"], mosaico: ["#2b2140", "#f6d17f"], meses: ["#26314c", "#f8d98d"], devorado: ["#482b40", "#f8d88d"], paises: ["#293950", "#b9d5f3"], relogio: ["#46313c", "#f7cd82"], sequencia: ["#283f3d", "#d8e3a1"], frase: ["#3d304c", "#f2d08a"],
  paginas: ["#293950", "#b9d5f3"], mes: ["#283f3d", "#d8e3a1"],
  genero: ["#513346", "#f3bfd0"], autor: ["#3d304c", "#f2d08a"],
  favorito: ["#26314c", "#f8d98d"], menornota: ["#513346", "#f3bfd0"], favoritados: ["#482b40", "#f8d88d"], recorde: ["#46313c", "#f7cd82"], foco: ["#46313c", "#f7cd82"],
  formatos: ["#273d42", "#c5ded0"], conquistas: ["#4b3049", "#f8cf85"],
  resumo: ["#232b48", "#f7d78d"],
  meta: ["#482b40", "#f8d88d"], mulheres: ["#513346", "#f3bfd0"],
  perfilgenero: ["#513346", "#f3bfd0"], perfilautor: ["#3d304c", "#f2d08a"], perfilformato: ["#273d42", "#c5ded0"],
  perfilmundo: ["#293950", "#b9d5f3"], perfilhora: ["#26314c", "#f8d98d"], perfilvozes: ["#4b3049", "#f8cf85"],
  perfildescobertas: ["#26314c", "#f8d98d"], novasvozes: ["#482b40", "#f8d88d"], perfiltempo: ["#293950", "#b9d5f3"], decadas: ["#46313c", "#f7cd82"],
};
export function paletaCelestial(id: string, escuro = false): Paleta {
  if (escuro) { const [fundo, acento] = noites[id.replace(/\d+$/, "")] ?? noites.abertura; return { fundo, texto: "#fff1de", acento, escura: true }; }
  const [fundo, texto, acento] = pares[id.replace(/\d+$/, "")] ?? pares.abertura;
  return { fundo, texto, acento, escura: texto === creme };
}
/** Os fundos do resumo: a cor oficial da marca, azul noturno, preto e creme. */
const bordoDaMarca = "#711427";
export type FundoResumo = "vinho" | "azul" | "preto" | "creme";
export const FUNDOS_RESUMO: { id: FundoResumo; nome: string; cor: string }[] = [
  { id: "vinho", nome: "bordô", cor: bordoDaMarca },
  { id: "azul", nome: "azul", cor: "#26314c" },
  { id: "preto", nome: "preto", cor: "#16131a" },
  { id: "creme", nome: "creme", cor: creme },
];
export function paletaResumo(f: FundoResumo): Paleta {
  const cor = FUNDOS_RESUMO.find(x => x.id === f)?.cor ?? bordoDaMarca;
  if (f === "creme") return { fundo: cor, texto: bordoDaMarca, acento: bordoDaMarca, escura: false };
  return { fundo: cor, texto: "#fff1de", acento: f === "preto" ? "#f1d58a" : "#f7d78d", escura: true };
}
function Astro({ size, cor = "currentColor", style }: { size: number; cor?: string; style?: CSSProperties }) {
  return <span aria-hidden style={{ display: "inline-block", width: size, height: size, flex: "none", color: cor, ...style }}><Estrela cor={cor} className="block size-full" /></span>;
}
/** o fundo: uma chuva de estrelinhas, num desenho diferente a cada tela */
const ordemDasTelas = ["abertura", "livros", "meta", "mosaico", "meses", "devorado", "paginas", "mes", "relogio", "sequencia", "perfilgenero", "genero", "perfilmundo", "paises", "perfilautor", "autor", "perfilvozes", "mulheres", "perfildescobertas", "novasvozes", "perfiltempo", "decadas", "perfilhora", "perfilformato", "favorito", "frase", "foco", "formatos", "conquistas", "resumo"];
function Fundo({ pal, id }: { pal: Paleta; id: string }) {
  const pos = ordemDasTelas.indexOf(id.replace(/\d+$/, ""));
  const hash = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const v = (pos >= 0 ? pos : hash) % 6;
  const luz = pal.escura ? 1 : 0.62;
  const estrelas: { x: number; y: number; t: number; o: number }[] = [];
  const poe = (x: number, y: number, t: number, o: number) => { if (x > -2 && x < 102 && y > -2 && y < 102) estrelas.push({ x, y, t, o }); };
  if (v === 0) { // grade em losango, uniforme
    for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) poe((c + (r % 2 ? 0.5 : 0)) * 27 + 8, r * 12 + 6, (r + c) % 5 === 0 ? 11 : 7, 0.5 + (((r * 7 + c * 3) % 5) / 5));
  } else if (v === 1) { // chuva que se adensa no canto de cima e some embaixo
    for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) { const d = (r / 11) * 0.9 + (c / 5) * 0.35; poe(c * 19 + (r % 2) * 8 + 4, r * 9 + 4, d < 0.5 ? 10 : 6, Math.max(0, 1.1 - d * 1.1)); }
  } else if (v === 2) { // só as bordas: uma moldura de estrelas nas laterais
    for (let r = 0; r < 14; r++) { poe(5, r * 7.6 + 4, r % 3 === 0 ? 10 : 6, 0.8); poe(95, r * 7.6 + 7, r % 3 === 1 ? 10 : 6, 0.8); if (r % 2 === 0) { poe(14, r * 7.6 + 8, 5, 0.45); poe(86, r * 7.6 + 3, 5, 0.45); } }
  } else if (v === 3) { // faixas horizontais, mais cheias embaixo
    for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) { const y = 56 + r * 7.2; poe(c * 11.5 + (r % 2) * 5.5, y, r > 4 ? 9 : 6, 0.25 + r * 0.12); }
    for (let c = 0; c < 6; c++) poe(c * 19 + 8, 7, 6, 0.5);
  } else if (v === 4) { // faixa diagonal de estrelas, do canto de baixo ao de cima
    for (let i = 0; i < 26; i++) { const t = i / 25; poe(6 + t * 90 + ((i * 13) % 9) - 4, 92 - t * 84 + ((i * 17) % 11) - 5, i % 4 === 0 ? 12 : 7, 0.5 + ((i * 5) % 4) / 5); }
  } else { // onda: estrelas seguindo uma curva suave
    for (let i = 0; i < 20; i++) { const x = 4 + i * 5; poe(x, 18 + Math.sin(i / 2.2) * 9, i % 5 === 0 ? 11 : 6, 0.9); poe(x + 2.5, 82 + Math.sin(i / 2.2 + 2) * 8, i % 4 === 0 ? 10 : 6, 0.75); }
  }
  return <div aria-hidden style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", color: pal.acento }}>
    <Cadente n={hash} />
    {estrelas.map((e, i) => <span key={i} data-retro-estrela style={{ position: "absolute", left: `calc(${e.x}% - ${e.t / 2}px)`, top: `calc(${e.y}% - ${e.t / 2}px)`, opacity: (pal.escura ? 0.3 : 0.2) * e.o * luz + (pal.escura ? 0 : 0.04), animationDelay: `${(i % 11) * -0.45}s` }}><Astro size={e.t} /></span>)}
  </div>;
}
function Capas({ t, max = 4, largura = 70, leque = false }: { t: Tela; max?: number; largura?: number; leque?: boolean }) {
  const livros = (t.livros ?? []).slice(0, max);
  if (!livros.length) return null;
  return <div style={{ position: "relative", display: "flex", flexWrap: leque ? "nowrap" : "wrap", justifyContent: "center", alignItems: "center", gap: leque ? 0 : 7, flex: "none", maxWidth: 320 }}>
    {livros.map((l,i) => <span key={l.id + "-" + i} data-retro-capa style={{ display: "block", marginLeft: leque && i ? -12 : 0, animationDelay: `${450 + i * 120}ms` }}><Capa l={l} largura={largura} girar={leque ? (i - (livros.length - 1) / 2) * 8 : 0} sombra={false}/></span>)}
  </div>;
}
function OrbitaCapas({ t, compacta, favorito = false }: {t: Tela; compacta: boolean; favorito?: boolean}) {
  const qtd = t.livros?.length ?? 0;
  if (!qtd) return null;
  if (qtd > 3) return <Capas t={t} max={qtd} largura={qtd>8?(compacta?35:49):(compacta?48:65)}/>;
  const largura = favorito && qtd === 1 ? (compacta ? 104 : 158) : (compacta ? 62 : 82);
  return <div style={{ position: "relative", height: largura * 1.5 + 18, display: "grid", placeItems: "center", flex: "none" }}>
    <div aria-hidden style={{ position: "absolute", inset: "8% 8%", border: "1px solid currentColor", borderRadius: "50%", transform: "rotate(-20deg)", opacity: .35 }}><div style={{ position: "absolute", inset: 12, border: "1px solid currentColor", borderRadius: "50%" }}/></div>
    <Capas t={t} max={qtd} largura={largura} leque={qtd > 1}/>
    <Astro size={compacta ? 26 : 36} style={{ position: "absolute", right: 30, top: 3 }} />
  </div>;
}
function Texto({ children, size = 14, strength = 650 }: { children: ReactNode; size?: number; strength?: number }) {
  return <p style={{ margin: 0, fontSize: size, fontWeight: strength, lineHeight: 1.35, overflowWrap: "anywhere" }}>{children}</p>;
}
/** só a experiência (não o PNG de compartilhar) tem movimento */
const Anima = createContext(false);

/** o título entra palavra por palavra, subindo e saindo do desfoque */
function Titulo({ children, compacta, size = 44, cor }: { children: string; compacta: boolean; size?: number; cor?: string }) {
  const anima = useContext(Anima);
  const base = Math.max(compacta ? 21 : 26, Math.min(compacta ? size * .75 : size, children.length > 50 ? 28 : children.length > 33 ? 35 : size));
  // a maior palavra tem que caber na linha: se for grande, a letra diminui (nunca quebra no meio)
  const maior = Math.max(1, ...children.split(/\s+/).map((w) => w.length));
  const tam = Math.max(compacta ? 17 : 20, Math.min(base, Math.floor((compacta ? 286 : 306) / (maior * 0.56))));
  return <h2 aria-label={children} style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: tam, lineHeight: 1.02, letterSpacing: "-.045em", color: cor, overflowWrap: "normal", wordBreak: "keep-all" }}>
    {anima ? children.split(" ").map((w, i) => <span key={i} aria-hidden data-retro-palavra style={{ display: "inline-block", marginRight: ".24em", animationDelay: `${180 + i * 95}ms` }}>{w}</span>) : children}
  </h2>;
}
/** o número sobe de zero até o valor, desacelerando no fim */
function Contagem({ valor }: { valor: string }) {
  const anima = useContext(Anima);
  const alvo = /^[\d.]+$/.test(valor) ? Number(valor.replace(/\./g, "")) : NaN;
  const [atual, setAtual] = useState(anima && !Number.isNaN(alvo) ? 0 : alvo);
  useEffect(() => {
    if (!anima || Number.isNaN(alvo) || alvo < 2) return;
    let raf = 0;
    const ini = performance.now() + 250, dur = Math.min(1500, 600 + alvo * 12);
    const passo = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - ini) / dur));
      setAtual(Math.round(alvo * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [anima, alvo]);
  if (Number.isNaN(alvo)) return <>{valor}</>;
  const v = anima ? atual : alvo;
  return <>{valor.includes(".") ? v.toLocaleString("pt-BR") : String(v)}</>;
}
function Numero({ valor, compacta, size = 100, cor }: { valor: string; compacta: boolean; size?: number; cor?: string }) {
  const tam = Math.min(compacta ? size * .74 : size, 495 / Math.max(1, valor.length));
  return <p aria-label={valor} style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: tam, lineHeight: .88, letterSpacing: "-.065em", color: cor, fontVariantNumeric: "lining-nums" }}><Contagem valor={valor} /></p>;
}
/** a ilustração do perfil: flutua, tem um halo que pulsa e estrelinhas que nascem em volta */
function Ilustracao({ arte, largura, pal }: { arte: string; largura: number; pal: Paleta }) {
  const anima = useContext(Anima);
  const alt = Math.round(largura * 0.94);
  const faiscas = [[8, 18, 15], [92, 12, 11], [96, 58, 9], [4, 70, 10], [50, 2, 8], [78, 92, 8]];
  return <div aria-hidden style={{ position: "relative", width: largura, height: alt, alignSelf: "center", flex: "none" }}>
    <span data-retro-halo style={{ position: "absolute", inset: "-14%", borderRadius: "50%", background: `radial-gradient(circle, ${pal.acento}${pal.escura ? "40" : "30"}, transparent 66%)` }} />
    <span data-retro-flutua style={{ position: "absolute", inset: 0, display: "block" }}>
      <span data-retro-surge style={{ position: "absolute", inset: 0, display: "block" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/retro/${arte}.webp`} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block", filter: pal.escura ? "drop-shadow(0 10px 22px rgba(0,0,0,.35))" : "drop-shadow(0 8px 14px rgba(90,40,50,.22))" }} />
      </span>
    </span>
    {faiscas.map(([x, y, t], i) => <span key={i} data-retro-faisca={anima ? "" : undefined} style={{ position: "absolute", left: x + "%", top: y + "%", color: pal.acento, marginLeft: -t / 2, marginTop: -t / 2, animationDelay: `${500 + i * 160}ms` }}><Astro size={t} /></span>)}
  </div>;
}
/** uma estrela cadente atravessa o fundo de tempos em tempos */
function Cadente({ n: hash }: { n: number }) {
  const anima = useContext(Anima);
  if (!anima) return null;
  return <span aria-hidden data-retro-cadente style={{ position: "absolute", top: `${10 + hash % 30}%`, left: "-30%", width: 90, height: 1.5, borderRadius: 2, background: "linear-gradient(90deg, transparent, currentColor)", transform: "rotate(18deg)", animationDelay: `${1400 + (hash % 5) * 700}ms`, pointerEvents: "none" }} />;
}
/** a tela de perfil: o que vem antes, a arte e o nome do perfil */
function Perfil({ t, pal, compacta }: { t: Tela; pal: Paleta; compacta: boolean }) {
  const p = t.celeste!.perfil!;
  return <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: compacta ? 6 : 14 }}>
    <Texto size={compacta ? 12 : 15} strength={700}>{p.antes}</Texto>
    <Ilustracao arte={p.arte} largura={compacta ? 150 : 236} pal={pal} />
    <Titulo compacta={compacta} size={50} cor={pal.acento}>{t.titulo ?? ""}</Titulo>
    {t.texto ? <Texto size={compacta ? 11 : 13}>{t.texto}</Texto> : null}
  </div>;
}
/** a meta: um anel que se fecha, e passa de uma volta quando foi além */
function Anel({ pct, pal, compacta }: { pct: number; pal: Paleta; compacta: boolean }) {
  const r = 52, c = 2 * Math.PI * r;
  const lado = compacta ? 150 : 215;
  const um = Math.min(100, pct), extra = Math.max(0, Math.min(100, pct - 100));
  return <div style={{ position: "relative", width: lado, height: lado, alignSelf: "center" }}>
    <svg viewBox="0 0 120 120" width={lado} height={lado} style={{ transform: "rotate(-90deg)", overflow: "visible" }} aria-hidden>
      <circle cx="60" cy="60" r={r} fill="none" stroke={pal.texto} strokeOpacity=".16" strokeWidth="9" />
      <circle data-retro-anel-meta cx="60" cy="60" r={r} fill="none" stroke={pal.acento} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - um / 100)} style={{ ["--c" as string]: c }} />
      {extra > 0 ? <circle data-retro-anel-extra cx="60" cy="60" r={r} fill="none" stroke={pal.texto} strokeOpacity=".85" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - extra / 100)} style={{ ["--c" as string]: c }} /> : null}
    </svg>
    <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: pal.acento }}><Astro size={compacta ? 34 : 50} /></span>
  </div>;
}

/** o mapa-múndi: os países das suas autorias acesos, o resto só no contorno */
function Mapa({ paises, pal, compacta }: { paises: { nome: string; qtd: number; codigo?: string }[]; pal: Paleta; compacta: boolean }) {
  const por = new Map(paises.filter(p => p.codigo).map(p => [p.codigo!, p.qtd]));
  const maior = Math.max(1, ...paises.map(p => p.qtd));
  const acesos = mapaMundi.paises.filter(p => por.has(p.c));
  return <svg role="img" aria-label={`mapa com ${paises.length} países`} viewBox={`0 0 ${mapaMundi.w} ${mapaMundi.h}`} style={{ width: "100%", height: "auto", display: "block", maxHeight: compacta ? 150 : 190 }}>
    {mapaMundi.paises.filter(p => !por.has(p.c)).map((p, i) => <path key={i} d={p.d} fill={pal.texto} fillOpacity={0.13} stroke={pal.fundo} strokeWidth={0.4} />)}
    {acesos.map((p) => <path key={p.c} d={p.d} fill={pal.acento} fillOpacity={0.72 + 0.28 * ((por.get(p.c) ?? 1) / maior)} stroke={pal.fundo} strokeWidth={0.5} />)}
  </svg>;
}
/** todas as autorias descobertas, como um céu de nomes */
function Nomes({ nomes, pal, compacta }: { nomes: string[]; pal: Paleta; compacta: boolean }) {
  const anima = useContext(Anima);
  const base = nomes.length <= 8 ? 21 : nomes.length <= 16 ? 17 : nomes.length <= 28 ? 14.5 : nomes.length <= 44 ? 12.5 : 11;
  const tam = compacta ? base * 0.85 : base;
  return <p aria-label={nomes.join(", ")} style={{ margin: 0, fontFamily: serif, fontStyle: "italic", fontSize: tam, lineHeight: 1.5, letterSpacing: "-.01em", textAlign: "left" }}>
    {nomes.map((nome, i) => <span key={nome + i} aria-hidden data-retro-palavra={anima ? "" : undefined} style={{ display: "inline-block", marginRight: ".35em", animationDelay: `${300 + Math.min(i, 30) * 45}ms`, color: i % 5 === 0 ? pal.acento : undefined }}>{nome}<span style={{ opacity: .55, marginLeft: ".35em", color: pal.acento }}>✦</span></span>)}
  </p>;
}
/** uma citação guardada, com o livro de onde veio */
function Frase({ t, pal, compacta, kicker, alturaUtil }: { t: Tela; pal: Paleta; compacta: boolean; kicker: ReactNode; alturaUtil: number }) {
  const texto = (t.escrito ?? "").replace(/^[“]|[”]$/g, "");
  // Estima as linhas pela largura real da arte e reserva espaço para a capa e autoria.
  const linhas = (tam: number) => {
    const largura = compacta ? 310 : 305;
    let usadas = 1, ocupada = 0;
    for (const palavra of texto.split(/\s+/)) {
      const w = (palavra.length + .7) * tam * .59;
      if (ocupada && ocupada + w > largura) { usadas++; ocupada = 0; }
      if (w > largura) { usadas += Math.ceil(w / largura) - 1; ocupada = w % largura; } else ocupada += w;
    }
    return usadas + (texto.match(/\n/g)?.length ?? 0);
  };
  const limite = Math.max(55, alturaUtil - (compacta ? 91 : 127));
  let tam = Math.min(compacta ? 26 : 34, texto.length < 100 ? 34 : texto.length < 180 ? 28 : 22);
  while (tam > 8 && linhas(tam) * tam * 1.25 > limite) tam -= .5;
  const l = t.livros?.[0];
  return <div style={{ display: "flex", flexDirection: "column", gap: compacta ? 7 : 12, minHeight: 0 }}>
    {kicker}
    <p style={{ margin: 0, fontFamily: serif, fontStyle: "italic", fontSize: tam, lineHeight: 1.25, letterSpacing: "-.015em", color: pal.acento, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>“{texto}”</p>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 2, flex: "none" }}>
      {l ? <span data-retro-capa style={{ display: "block", flex: "none" }}><Capa l={l} largura={compacta ? 28 : 38} sombra={false} /></span> : null}
      <Texto size={compacta ? 11 : 12} strength={700}>{t.texto}</Texto>
    </div>
  </div>;
}
function Linhas({ dados, pal, compacta }: { dados: { nome: string; qtd: number }[]; pal: Paleta; compacta: boolean }) {
  const total = Math.max(1, dados.reduce((s,d)=>s+d.qtd,0));
  return <div style={{ display: "grid", gap: compacta ? 8 : 14 }}>
    {dados.map(d => <div key={d.nome} style={{ display: "grid", gap: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, fontSize: compacta ? 12 : 14, fontWeight: 650 }}><span style={{ overflowWrap: "anywhere" }}>{d.nome}</span><b>{n(d.qtd)}</b></div>
      <div style={{ height: compacta ? 5 : 8, background: pal.texto + "25", borderRadius: 99, overflow: "hidden" }}><div data-retro-barra-h style={{ height: "100%", width: d.qtd / total * 100 + "%", background: pal.acento, borderRadius: 99 }}/></div>
    </div>)}
  </div>;
}
/** Pequenas estantes: cada fileira mostra os livros reais, com contagem completa. */
function EstantesDeGrupos({ dados, pal, compacta, genero = false }: { dados: GrupoDeCapas[]; pal: Paleta; compacta: boolean; genero?: boolean }) {
  const cores = ["#ECAABB", "#8297D1", "#D5DD76", "#F1DFA0", "#C9B9D9"];
  const maior = Math.max(0, ...dados.map(d => d.qtd));
  const destacado = genero ? (dados[0] && dados[0].nome !== "outros gêneros" && dados[0].qtd > (dados[1]?.nome === "outros gêneros" ? 0 : dados[1]?.qtd ?? 0) ? dados[0].nome : undefined) : dados.find(d => d.qtd === maior)?.nome;
  const largura = compacta ? 23 : 29;
  const limite = compacta ? 5 : 6;
  return <div data-retro-grafico style={{ display: "grid", gap: compacta ? 5 : 8, width: "100%", flex: "none" }}>
    {dados.map((d, i) => {
      const forte = d.nome === destacado;
      const cor = genero ? cores[i % cores.length] : pal.escura ? pal.acento : manteiga;
      const fundo = forte ? cor : pal.escura ? "#ffffff0d" : "#ffffff60";
      const tinta = forte ? "#35202c" : pal.texto;
      const capas = d.livros.slice(0, limite);
      const restantes = Math.max(0, d.qtd - capas.length);
      return <div key={d.nome} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 158px", alignItems: "center", gap: 6, minHeight: compacta ? 39 : 52, borderRadius: 8, border: "1px solid " + (forte ? cor : pal.texto + "28"), background: fundo, padding: compacta ? "3px 6px 3px 9px" : "4px 7px 4px 10px", color: tinta, boxSizing: "border-box" }}>
        <div style={{ minWidth: 0, borderLeft: "3px solid " + (forte ? "#35202c80" : cor), paddingLeft: 7 }}>
          <div style={{ fontSize: compacta ? 10 : 11, lineHeight: 1.1, fontWeight: 750, overflowWrap: "anywhere" }}>{d.nome}</div>
          <div style={{ display: "flex", gap: 4, alignItems: "baseline", marginTop: 2 }}><b style={{ fontFamily: serif, fontWeight: 500, fontSize: compacta ? 17 : 23, lineHeight: 1, letterSpacing: "-.045em" }}>{n(d.qtd)}</b><span style={{ fontSize: 9, fontWeight: 650 }}>{d.qtd === 1 ? "livro" : "livros"}</span>{forte ? <Astro size={compacta ? 9 : 11} cor={tinta}/> : null}</div>
        </div>
        <div aria-label={capas.map(l => l.titulo).join(", ") + (restantes ? ` e mais ${restantes} livros` : "")} style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", minWidth: 0 }}>
          {capas.map((l,j) => <span key={l.id + "-" + j} data-retro-capa title={l.titulo} style={{ display: "block", position: "relative", marginLeft: j ? -(compacta ? 6 : 9) : 0, animationDelay: `${300 + i * 75 + j * 35}ms` }}><Capa l={l} largura={largura} sombra={false}/></span>)}
          {restantes ? <span style={{ zIndex: 1, marginLeft: 3, flex: "none", padding: "3px 4px", borderRadius: 4, background: forte ? "#35202c" : pal.texto, color: forte ? cor : pal.fundo, fontWeight: 750, fontSize: 10, lineHeight: 1.2 }}>+{n(restantes)}</span> : null}
        </div>
      </div>;
    })}
  </div>;
}
function Meses({ dados, pal, compacta }: { dados: { mes: string; livros: number }[]; pal: Paleta; compacta: boolean }) {
  const max = Math.max(1, ...dados.map(d=>d.livros));
  return <div role="img" aria-label={dados.map(d=>d.mes+": "+d.livros).join(", ")} style={{ display: "flex", gap: 4, alignItems: "end", height: compacta ? 92 : 140, paddingTop: 15 }}>
    {dados.map(d=><div key={d.mes} style={{ display: "flex", flex: 1, height: "100%", minWidth: 0, flexDirection: "column", justifyContent: "end", alignItems: "center", gap: 3 }}>
      {d.livros === max ? <Astro size={11} cor={pal.acento}/> : null}
      <span style={{ fontSize: 9, fontWeight: 700 }}>{n(d.livros)}</span>
      <div data-retro-barra-v style={{ width: "85%", height: Math.max(d.livros ? 2 : 0, d.livros / max * (compacta ? 45 : 91)), background: d.livros === max && pal.escura ? "#f8d88d" : pal.acento, opacity: d.livros === max ? 1 : .45, borderRadius: "8px 8px 0 0" }}/>
      <span style={{ fontSize: 9 }}>{d.mes.slice(0,3)}</span>
    </div>)}
  </div>;
}
function Mosaico({ t, pal, compacta }: { t: Tela; pal: Paleta; compacta: boolean }) {
  const livros = (t.livros ?? []).slice(0, compacta ? 24 : 40);
  const colunas = livros.length <= 12 ? 4 : livros.length <= 24 ? 5 : 8;
  const vao = compacta ? 4 : 5;
  const largura = Math.floor(((compacta ? 314 : 310) - vao * (colunas - 1)) / colunas);
  return <div aria-label={`${livros.length} capas`} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: vao }}>
    {livros.map((l, i) => <span key={l.id + i} data-retro-capa style={{ display: "block", animationDelay: `${250 + i * 35}ms` }}><Capa l={l} largura={largura} sombra={false}/></span>)}
  </div>;
}
function Relogio({ horas, pal, compacta }: { horas: number[]; pal: Paleta; compacta: boolean }) {
  const max = Math.max(1, ...horas), pico = horas.indexOf(Math.max(...horas));
  return <div role="img" aria-label="sessões de leitura por hora do dia" style={{ display: "grid", gap: 4 }}>
    <div style={{ display: "flex", alignItems: "end", gap: 3, height: compacta ? 70 : 120 }}>
      {horas.map((q, h) => <div key={h} data-retro-barra-v style={{ flex: 1, height: Math.max(3, q / max * 100) + "%", background: h === pico ? (pal.escura ? "#f8d88d" : pal.acento) : pal.acento, opacity: h === pico ? 1 : .35, borderRadius: "4px 4px 0 0" }} />)}
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 700 }}><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>
  </div>;
}
function Pontos({ n: qtd, pal, compacta }: { n: number; pal: Paleta; compacta: boolean }) {
  const mostra = Math.min(qtd, 42);
  return <div aria-hidden style={{ display: "flex", flexWrap: "wrap", gap: compacta ? 4 : 6 }}>{Array.from({ length: mostra }, (_, i) => <span key={i} data-retro-meta style={{ width: compacta ? 12 : 18, height: compacta ? 12 : 18, borderRadius: "50%", background: pal.acento, animationDelay: `${250 + i * 30}ms` }} />)}</div>;
}
function MiniCapa({ l, altura }: { l: { id: string; titulo: string; capa?: string }; altura: number }) {
  const [falhou, setFalhou] = useState<string>();
  const segura = capaSegura(l.capa);
  const src = segura !== falhou ? segura : undefined;
  return <span style={{ display: "block", position: "relative", height: altura, flex: "1 1 0", minWidth: 0, background: corDoLivro(l.id), overflow: "hidden", boxShadow: "inset -1px 0 0 rgba(0,0,0,.28)" }}>
    {src
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={src} alt="" crossOrigin="anonymous" onError={() => setFalhou(src)} style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
      : null}
  </span>;
}
function MesesCapas({ meses, pal, compacta }: { meses: { mes: string; livros: { id: string; titulo: string; capa?: string }[] }[]; pal: Paleta; compacta: boolean }) {
  const max = Math.max(1, ...meses.map(m => m.livros.length));
  const eixo = Math.max(5, Math.ceil(max / 5) * 5);
  const alt = compacta ? 11 : meses.length > 9 ? 22 : 30;
  const forte = meses.findIndex(m => m.livros.length === max);
  const animar = useContext(Anima);
  return <div role={animar ? undefined : "img"} aria-label={meses.map(m => `${m.mes}: ${m.livros.length}`).join(", ")} style={{ display: "grid", gap: compacta ? 3 : 5 }}>
    {meses.map((m, i) => <div key={m.mes} data-retro-mes={animar && m.livros.length ? i : undefined} role={animar && m.livros.length ? "button" : undefined} tabIndex={animar && m.livros.length ? 0 : undefined} aria-label={animar ? `Abrir ${m.mes}: ${m.livros.length} livros` : undefined} style={{ display: "grid", gridTemplateColumns: "30px 1fr 22px", alignItems: "center", gap: 8, cursor:animar&&m.livros.length?"pointer":undefined }}>
      <span style={{ fontSize: compacta ? 10 : 12, fontWeight: 750, color: i === forte ? pal.acento : undefined }}>{m.mes.slice(0, 3).toLowerCase()}</span>
      <span style={{ display: "block", height: alt, background: pal.texto + "18", borderRadius: 5, overflow: "hidden" }}>
        <span data-retro-revela style={{ display: "flex", width: `${m.livros.length / eixo * 100}%`, height: "100%", borderRadius: 5, overflow: "hidden", borderTop: `2px solid ${pal.acento}`, animationDelay: `${300 + i * 70}ms` }}>
          {m.livros.map(l => <MiniCapa key={l.id} l={l} altura={alt} />)}
        </span>
      </span>
      <b style={{ fontSize: compacta ? 10 : 13, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{m.livros.length}</b>
    </div>)}
    <div style={{ display: "grid", gridTemplateColumns: "30px 1fr 22px", gap: 8, fontSize: 9, fontWeight: 700, opacity: .7 }}>
      <span />
      <span style={{ position: "relative", height: 12, borderTop: `1px solid ${pal.texto}55` }}>
        {Array.from({ length: eixo / 5 + 1 }, (_, k) => <span key={k} style={{ position: "absolute", top: 2, left: `${(k * 5) / eixo * 100}%`, transform: k === 0 ? "none" : k === eixo / 5 ? "translateX(-100%)" : "translateX(-50%)" }}>{k * 5}</span>)}
      </span>
      <span />
    </div>
  </div>;
}
/** o resumo: um sumário de livro, com pontilhado, e a estante do ano em lombadas */
function Lombadas({ itens, pal, compacta }: { itens: { id: string; titulo: string; paginas?: number }[]; pal: Paleta; compacta: boolean }) {
  const limite = 310;
  const lista: { id: string; titulo: string; w: number; h: number; cor: string; claro: boolean }[] = [];
  let usado = 0;
  for (const l of itens) {
    const hash = [...l.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const w = Math.round((compacta ? 11 : 15) + (l.paginas ? Math.min(l.paginas, 700) / 700 * (compacta ? 8 : 11) : hash % 8));
    if (usado + w + 3 > limite) break;
    usado += w + 3;
    const cor = corDoLivro(l.id);
    const rgb = cor.replace("#", "").match(/.{2}/g)?.map(x => parseInt(x, 16)) ?? [90, 90, 90];
    const claro = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000 > 150;
    lista.push({ id: l.id, titulo: l.titulo, w, h: (compacta ? 50 : 86) + (hash % (compacta ? 18 : 34)), cor, claro });
  }
  return <div aria-hidden style={{ display: "flex", alignItems: "flex-end", gap: 3, borderBottom: `2px solid ${pal.acento}`, paddingBottom: 0 }}>
    {lista.map((l, i) => <span key={l.id} data-retro-capa style={{ width: l.w, height: l.h, flex: "none", background: l.cor, borderRadius: "2px 2px 0 0", display: "flex", justifyContent: "center", paddingTop: 5, overflow: "hidden", animationDelay: `${350 + i * 60}ms`, boxShadow: "inset 1px 0 0 rgba(255,255,255,.18), inset -1px 0 0 rgba(0,0,0,.25)" }}>
      <span style={{ writingMode: "vertical-rl", fontFamily: serif, fontSize: compacta ? 6.5 : 8.5, lineHeight: 1, letterSpacing: ".02em", color: l.claro ? "#2a1219" : "#f6f0e5", opacity: .88, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxHeight: l.h - 8 }}>{l.titulo.length > 26 ? l.titulo.slice(0, 24) + "…" : l.titulo}</span>
    </span>)}
  </div>;
}
/** o resumo do ano como uma ficha editorial: números, melhores leituras, recordes e destaques */
function FichaDoAno({ f, pal, compacta, alturaUtil }: { f: FichaAno; pal: Paleta; compacta: boolean; alturaUtil: number }) {
  // o desenho natural pede uns 520px de altura; se a tela for mais baixa, tudo encolhe junto
  const k = Math.max(0.55, Math.min(compacta ? 0.74 : 1, alturaUtil / 520));
  const nota = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const rotulo = (txt: string) => <p style={{ margin: 0, fontSize: 12 * k, fontWeight: 750, color: pal.acento }}>{txt}</p>;
  const linha = { borderTop: `1px solid ${pal.texto}38` };
  return <div data-h={Math.round(alturaUtil)} style={{ display: "grid", gap: 9 * k, width: "100%", fontFamily: sans }}>
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8, paddingBottom: 8 * k, borderBottom: `1px solid ${pal.texto}38` }}>
      <span style={{ display: "grid", gap: 2 * k, fontSize: 15 * k, fontWeight: 700, lineHeight: 1.1 }}><span style={{ fontSize: 9 * k, letterSpacing: ".24em", textTransform: "uppercase", opacity: .75 }}>retrospectiva</span>meu ano<br />literário</span>
      <span style={{ fontSize: 64 * k, fontWeight: 800, lineHeight: .82, letterSpacing: "-.07em", color: pal.acento }}>{f.ano}</span>
    </div>
    {(() => { const tam = (f.metricas.some((m) => m.valor.length > 5) ? 22 : 27) * k, col = `repeat(${f.metricas.length}, minmax(0, 1fr))`; return <div style={{ display: "grid" }}>
      <div style={{ display: "grid", gridTemplateColumns: col, alignItems: "end" }}>{f.metricas.map((m, i) => <b key={m.rotulo} style={{ display: "block", padding: `0 ${6 * k}px`, borderLeft: i ? `1px solid ${pal.texto}38` : undefined, fontFamily: sans, fontVariantNumeric: "tabular-nums", fontSize: tam, fontWeight: 500, lineHeight: 1.1, letterSpacing: "-.05em", color: pal.acento, whiteSpace: "nowrap" }}>{m.valor}</b>)}</div>
      <div style={{ display: "grid", gridTemplateColumns: col, alignItems: "start" }}>{f.metricas.map((m, i) => <span key={m.rotulo} style={{ display: "block", padding: `0 ${6 * k}px`, borderLeft: i ? `1px solid ${pal.texto}38` : undefined, fontSize: 10.5 * k, fontWeight: 650, marginTop: 3, whiteSpace: "nowrap" }}>{m.rotulo}</span>)}</div>
    </div>; })()}
    {f.melhores.length ? <div style={{ ...linha, paddingTop: 7 * k, display: "grid", gap: 6 * k }}>
      {rotulo("Melhores leituras")}
      {f.totalMelhores && f.totalMelhores > f.melhores.length ? <p style={{ margin: 0, fontSize: 10 * k, opacity: .85 }}>{f.totalMelhores} livros empatados na maior nota · {f.melhores.length} capas</p> : null}
      <div style={{ display: "flex", justifyContent: "space-evenly", alignItems: "flex-start", flexWrap:"wrap", gap: 3 }}>
        {f.melhores.map(({ livro, nota: nt }) => <div key={livro.id} style={{ display: "grid", justifyItems: "center", gap: 4 * k }}>
          <Capa l={livro} largura={Math.max(12, Math.round(Math.min(54*k, (290-3*Math.ceil(Math.sqrt(f.melhores.length*2)))/Math.max(1,Math.ceil(Math.sqrt(f.melhores.length*2))))))} sombra={false} />
          <span style={{ fontSize: 10.5 * k, fontWeight: 750, color: pal.acento }}>★ {nota(nt)}</span>
        </div>)}
      </div>
    </div> : null}
    {f.destaques.length ? <div style={{ ...linha, paddingTop: 7 * k, display: "grid", gridTemplateColumns: "1fr 1fr", gap: `${8 * k}px ${14 * k}px` }}>
      {f.destaques.map(d => <div key={d.rotulo} style={{ minWidth: 0, borderBottom: `1px solid ${pal.texto}22`, paddingBottom: 5 * k }}>
        <span style={{ display: "block", fontSize: 9.5 * k, fontWeight: 650, opacity: .85 }}>{d.rotulo}</span>
        <b style={{ display: "block", fontFamily: sans, fontSize: (d.valor.length > 14 ? 15 : 19) * k, fontWeight: 500, lineHeight: 1.05, letterSpacing: "-.03em", marginTop: 2 }}>{d.valor}</b>
        {d.sub ? <span style={{ display: "block", fontSize: 9.5 * k, fontWeight: 650, opacity: .8, marginTop: 1 }}>{d.sub}</span> : null}
      </div>)}
    </div> : null}
  </div>;
}
function Resumo({ t, pal, compacta, alturaUtil }: { t: Tela; pal: Paleta; compacta: boolean; alturaUtil: number }) {
  if (t.celeste?.ficha) return <FichaDoAno f={t.celeste.ficha} pal={pal} compacta={compacta} alturaUtil={alturaUtil} />;
  const r = t.resumo!;
  const linhas = [...r.indicadores.slice(0, 4), ...r.destaques.slice(0, 3)];
  const curto = (v: string) => (v.length > 26 ? v.slice(0, 24) + "…" : v);
  return <>
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
      <Texto size={compacta ? 11 : 13} strength={750}>{t.sobre}</Texto>
      <Astro size={compacta ? 12 : 16} cor={pal.acento} />
    </div>
    <p style={{ margin: 0, fontFamily: serif, fontStyle: "italic", fontWeight: 400, fontSize: compacta ? 56 : 88, lineHeight: .86, letterSpacing: "-.06em", color: pal.acento }}>{t.titulo}</p>
    <div style={{ display: "grid", gap: compacta ? 4 : 8, paddingTop: compacta ? 6 : 12, borderTop: `1px solid ${pal.texto}55` }}>
      {linhas.map((d, i) => {
        const numerico = i < r.indicadores.slice(0, 4).length;
        return <div key={d.rotulo + i} style={{ display: "flex", alignItems: "baseline", gap: 6, minWidth: 0 }}>
          <span style={{ fontSize: compacta ? 10.5 : 13, fontWeight: 650, flex: "none" }}>{d.rotulo}</span>
          <span aria-hidden style={{ flex: 1, minWidth: 12, borderBottom: `1.5px dotted ${pal.texto}66`, transform: "translateY(-3px)" }} />
          <span style={{ fontFamily: numerico ? serif : undefined, fontSize: numerico ? (compacta ? 15 : 21) : (compacta ? 10.5 : 13), fontWeight: numerico ? 500 : 700, letterSpacing: numerico ? "-.03em" : undefined, color: numerico ? pal.acento : undefined, textAlign: "right", minWidth: 0 }}>{curto(d.valor)}</span>
        </div>;
      })}
    </div>
    {t.celeste?.lombadas?.length ? <Lombadas itens={t.celeste.lombadas} pal={pal} compacta={compacta} /> : <Capas t={t} max={5} largura={compacta ? 44 : 64} leque/>}
    {!compacta ? <p style={{ margin: 0, fontFamily: serif, fontStyle: "italic", fontSize: 14, opacity: .85 }}>fim de ano. o próximo capítulo já começou. ✦</p> : null}
  </>;
}
function Conteudo({ t, pal, compacta, alturaUtil }: { t: Tela; pal: Paleta; compacta: boolean; alturaUtil: number }) {
  const d = t.celeste ?? {};
  const kicker = (s = t.sobre) => <Texto size={compacta ? 12 : 14} strength={750}>{s}</Texto>;
  const detalhe = t.texto ? <Texto size={compacta ? 12 : 14}>{t.texto}</Texto> : null;
  switch (t.id.replace(/\d+$/, "")) {
    case "abertura": return <>{kicker("o almanaque de suas leituras")}<Numero valor={String(d.ano ?? t.titulo ?? "")} compacta={compacta} size={137} cor={pal.acento}/><Titulo compacta={compacta} size={63}>um ano de histórias.</Titulo>{!compacta ? <Texto>cada livro, uma nova estrela.</Texto> : null}</>;
    case "livros": {
      const total = d.total ?? 0, meta = d.meta ?? 0;
      const estrelas = total <= (compacta ? 40 : 64);
      const extra = pal.escura ? "#b8d4c7" : "#52664e";
      const tam = compacta ? 13 : 19;
      return <>{kicker("o seu ano, em livros")}<Numero valor={n(total)} compacta={compacta} size={120} cor={pal.acento}/><Titulo compacta={compacta} size={44}>{total === 1 ? "livro lido." : "livros lidos."}</Titulo>
        {estrelas ? <div aria-label={n(total) + " livros"} style={{ display: "grid", gridTemplateColumns: "repeat(8,1fr)", gap: compacta ? 3 : 5, justifyItems: "center" }}>{Array.from({length: total},(_,i)=><span key={i} data-retro-meta style={{display:"flex",animationDelay:`${300+i*22}ms`}}><Astro size={tam} cor={meta && i >= meta ? extra : pal.acento}/></span>)}</div> : <Capas t={t} max={5} largura={compacta ? 37 : 49}/>}
        {meta > 0 ? <><div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", fontSize: 11, fontWeight: 700 }}>{estrelas ? <><Astro size={12}/><span>{n(Math.min(total,meta))} da meta</span>{total>meta ? <><Astro size={12} cor={extra}/><span>{n(total-meta)} a mais</span></> : null}</> : <span>meta: {n(meta)} livros</span>}</div><div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: "1px solid "+pal.texto+"55", paddingTop: 9 }}><Texto size={12}>da meta anual</Texto><Numero valor={n(Math.round(total/meta*100))+"%"} compacta={compacta} size={36}/></div></> : null}
      </>;
    }
    case "mosaico": return <>{kicker(t.sobre)}<Titulo compacta={compacta} size={40}>{t.titulo ?? ""}</Titulo><Mosaico t={t} pal={pal} compacta={compacta}/></>;
    case "meses": return <>{kicker(t.sobre)}<Titulo compacta={compacta} size={36}>{t.titulo ?? ""}</Titulo>{d.mesesCapas ? <MesesCapas meses={d.mesesCapas} pal={pal} compacta={compacta}/> : null}</>;
    case "perfilgenero": case "perfilautor": case "perfilformato": case "perfilmundo": case "perfilhora": case "perfilvozes": case "perfildescobertas": case "perfiltempo": return <Perfil t={t} pal={pal} compacta={compacta}/>;
    case "meta": return <>{kicker(t.sobre)}<Anel pct={d.pct ?? 0} pal={pal} compacta={compacta}/><Numero valor={t.titulo ?? ""} compacta={compacta} size={84} cor={pal.acento}/>{detalhe}</>;
    case "mulheres": return <>{kicker(t.sobre)}<Numero valor={String(d.mulheres ?? "")} compacta={compacta} size={128} cor={pal.acento}/><Titulo compacta={compacta} size={38}>{d.mulheres === 1 ? "livro escrito por mulheres." : "livros escritos por mulheres."}</Titulo><div aria-hidden style={{ height: 14, borderRadius: 9, background: pal.texto + "22", overflow: "hidden" }}><div data-retro-barra-h style={{ width: `${d.pct ?? 0}%`, height: "100%", background: pal.acento, borderRadius: 9 }}/></div>{detalhe}</>;
    case "novasvozes": return <>{kicker(t.sobre)}<Numero valor={String(d.novas ?? "")} compacta={compacta} size={(d.nomes?.length ?? 0) > 12 ? 92 : 120} cor={pal.acento}/><Titulo compacta={compacta} size={38}>{d.novas === 1 ? "nova voz." : "novas vozes."}</Titulo><Nomes nomes={d.nomes ?? []} pal={pal} compacta={compacta}/>{detalhe}</>;
    case "decadas": return <><Titulo compacta={compacta} size={38}>suas épocas favoritas.</Titulo>{d.decadas ? <EstantesDeGrupos dados={d.decadas} pal={pal} compacta={compacta}/> : null}{detalhe}</>;
    case "relogio": return <>{kicker(t.sobre)}<Titulo compacta={compacta} size={47}>{t.titulo ?? ""}</Titulo>{detalhe}{d.horas ? <Relogio horas={d.horas} pal={pal} compacta={compacta}/> : null}</>;
    case "sequencia": return <>{kicker(t.sobre)}<Numero valor={String(d.sequencia ?? "")} compacta={compacta} size={130} cor={pal.acento}/><Titulo compacta={compacta} size={50}>dias seguidos lendo.</Titulo><Pontos n={d.sequencia ?? 0} pal={pal} compacta={compacta}/>{detalhe}</>;
    case "devorado": return <>{kicker(t.sobre)}<OrbitaCapas t={t} compacta={compacta}/>{(d.dias ?? 0) <= 1 ? <Titulo compacta={compacta} size={46}>lido de uma só vez.</Titulo> : <><Numero valor={String(d.dias)} compacta={compacta} size={96} cor={pal.acento}/><Titulo compacta={compacta} size={44}>dias sem soltar o livro.</Titulo></>}<Texto size={compacta ? 13 : 16} strength={750}>{(d.dias ?? 0) <= 1 ? `Você abriu ${t.titulo ?? ""} e só voltou à tona na última página.` : `${t.titulo ?? ""} foi companhia até a última página.`}</Texto>{detalhe}</>;
    case "paises": return <>{kicker(t.sobre)}<Titulo compacta={compacta} size={52}>{t.titulo ?? ""}</Titulo>{detalhe}<Mapa paises={d.paises ?? []} pal={pal} compacta={compacta}/><div style={{ display: "flex", flexWrap: "wrap", gap: compacta ? 5 : 7 }}>{(d.paises ?? []).slice(0, 8).map(x => <span key={x.nome} style={{ border: "1px solid " + pal.texto + "55", borderRadius: 99, padding: compacta ? "3px 8px" : "5px 11px", fontSize: compacta ? 10 : 12, fontWeight: 650 }}>{bandeira(x.codigo)} {x.nome}{x.qtd > 1 ? ` · ${x.qtd}` : ""}</span>)}</div></>;
    case "frase": return <Frase t={t} pal={pal} compacta={compacta} kicker={kicker(t.sobre)} alturaUtil={alturaUtil} />;
    case "paginas": return <>{kicker("página por página")}<Numero valor={n(d.paginas ?? 0)} compacta={compacta} size={106} cor={pal.acento}/><Titulo compacta={compacta} size={59}>{d.paginas===1?"página lida.":"páginas lidas."}</Titulo>{detalhe}</>;
    case "mes": return <>{kicker("a sua órbita de leitura")}<Titulo compacta={compacta} size={47}>{t.titulo ?? ""}</Titulo>{detalhe}{d.meses?.length ? <Meses dados={d.meses} pal={pal} compacta={compacta}/> : null}{d.meses && d.meses.reduce((a,b)=>a+b.livros,0)<(d.total??0) ? <Texto size={10}>apenas livros com mês registrado</Texto> : null}</>;
    case "genero": return <><Titulo compacta={compacta} size={37}>os gêneros do ano.</Titulo>{d.generos?.length ? <EstantesDeGrupos dados={d.generos} pal={pal} compacta={compacta} genero/> : null}</>;
    case "autor": return <>{kicker()}<Titulo compacta={compacta} size={49}>{t.titulo ?? ""}</Titulo><Capas t={t} max={12} largura={(t.livros?.length ?? 0) > 8 ? (compacta ? 36 : 46) : (t.livros?.length ?? 0) > 6 ? (compacta ? 42 : 54) : (t.livros?.length ?? 0) > 4 ? (compacta ? 46 : 60) : (compacta ? 52 : 67)}/>{d.total ? <Numero valor={n(d.total)} compacta={compacta} size={85}/> : null}{detalhe}</>;
    case "recorde": case "favoritados": case "menornota": case "favorito": return <>{kicker()}<OrbitaCapas t={t} compacta={compacta} favorito/><div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: compacta ? 8 : 14 }}><Titulo compacta={compacta} size={40}>{t.titulo ?? ""}</Titulo>{t.nota ? <div style={{ display: "flex", gap: 5, alignItems: "center" }} aria-label={t.nota.toLocaleString("pt-BR") + " de 5 estrelas"}>{[1,2,3,4,5].map(i=><span key={i} style={{ position: "relative", width: 20, height: 20 }}><Astro size={20} style={{ opacity: .22 }}/><span aria-hidden style={{ position: "absolute", inset: 0, overflow: "hidden", width: Math.max(0,Math.min(1,t.nota!-i+1))*100+"%" }}><Astro size={20} cor={pal.acento}/></span></span>)}<Texto size={13}>{t.nota.toLocaleString("pt-BR",{maximumFractionDigits:1})}</Texto></div> : null}{detalhe}</div></>;
    case "foco": return <>{kicker("o tempo que você guardou para ler")}<Numero valor={t.titulo ?? ""} compacta={compacta} size={118} cor={pal.acento}/><Titulo compacta={compacta} size={59}>em foco.</Titulo>{detalhe}</>;
    case "formatos": return <>{kicker("de todos os jeitos, você leu")}<Titulo compacta={compacta} size={47}>histórias em todo formato.</Titulo>{d.formatos?.length ? <Linhas dados={d.formatos} pal={pal} compacta={compacta}/> : null}{detalhe}</>;
    case "conquistas": return <>{kicker("pequenas grandes vitórias")}<Titulo compacta={compacta} size={54}>suas conquistas.</Titulo><div style={{ display: "grid", gridTemplateColumns: compacta ? "repeat(2,minmax(0,1fr))" : "1fr", gap: compacta ? 12 : 20, borderBlock: "1px solid "+pal.texto+"55", padding: compacta ? "10px 0" : "17px 0" }}>{d.selos ? <div><Numero valor={n(d.selos)} compacta={compacta} size={86} cor={pal.acento}/><Texto size={compacta?11:14}>{d.selos===1?"selo conquistado":"selos conquistados"}</Texto></div> : null}{d.desafios ? <div><Numero valor={n(d.desafios)} compacta={compacta} size={86} cor={pal.acento}/><Texto size={compacta?11:14}>{d.desafios===1?"desafio concluído":"desafios concluídos"}</Texto></div> : null}</div></>;
    case "resumo": if (t.resumo) return <Resumo t={t} pal={pal} compacta={compacta} alturaUtil={alturaUtil}/>; break;
  }
  return <>{kicker()}<Titulo compacta={compacta}>{t.titulo ?? t.escrito ?? ""}</Titulo>{detalhe}<Capas t={t} largura={compacta?38:58}/></>;
}

/** Mesma arte na experiência anual e no PNG, sem dados fictícios. */
export const ArteCelestial = forwardRef<HTMLDivElement, { t: Tela; pal: Paleta; formato: Formato; periodo: string; animar?: boolean; altura?: number; reservaTopo?: number; reservaBase?: number}>(function ArteCelestial({ t, pal, formato, periodo, animar = false, altura, reservaTopo, reservaBase }, ref) {
  const grupos = t.id === "genero" || t.id === "decadas";
  const frase = /^frase\d*$/.test(t.id);
  const alturaUtil = (altura ?? ALTURA[formato]) - (reservaTopo ?? (formato === "post" ? 18 : 29)) - (reservaBase ?? (formato === "post" ? 18 : 29)) - 65;
  const compacta = formato === "post" || ((grupos || frase) && altura !== undefined && alturaUtil < 335);
  return <Anima.Provider value={animar}><div ref={ref} className={animar ? styles.movimento : undefined} style={{ width: 360, height: altura ?? ALTURA[formato], background: pal.escura && !(t.id === "resumo" && pal.fundo === bordoDaMarca) ? `radial-gradient(ellipse at 50% 55%, ${pal.acento}13 0, transparent 70%), ${pal.fundo}` : pal.fundo, color: pal.texto, position: "relative", overflow: "hidden", boxSizing: "border-box", fontFamily: "var(--font-manrope), sans-serif", padding: reservaTopo !== undefined ? `${reservaTopo}px 25px ${reservaBase ?? 29}px` : compacta ? "18px 23px" : "29px 25px", display: "flex", flexDirection: "column" }}>
    {t.id === "resumo" ? null : <Fundo pal={pal} id={t.id}/>}
    {t.id === "resumo" || reservaTopo !== undefined ? null : <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 9, paddingBottom: 9, borderBottom: "1px solid "+pal.texto+"55", flex: "none", fontSize: 11, fontWeight: 750 }}><span>{periodo}</span><Astro size={19}/></div>}
    <div data-retro-conteudo style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: compacta ? 8 : (t.id === "livros" || t.id === "resumo" || grupos ? 12 : 18), padding: compacta ? "10px 0" : grupos ? "10px 0" : "17px 0" }}><Conteudo t={t} pal={pal} compacta={compacta} alturaUtil={alturaUtil - (compacta || grupos ? 20 : 34)}/></div>
    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 9, paddingTop: 9, borderTop: "1px solid "+pal.texto+"55", flex: "none", fontSize: 10, fontWeight: 650 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img data-fixa src={pal.escura ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="bookside" style={{ height: 19, width: "auto", maxWidth: 120 }}/>
      <span>um ano de histórias</span>
    </div>
  </div></Anima.Provider>;
});
