"use client";

import { forwardRef, type CSSProperties, type ReactNode } from "react";
import { Capa } from "@/components/story/Stories";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { ALTURA, type Formato } from "@/components/compartilhar/Painel";
import type { Paleta } from "@/components/compartilhar/paletas";
import type { Tela } from "./telas";
import styles from "./Celestial.module.css";

const creme = "#f6f0e5";
const manteiga = "#f1dfa0";
const vinho = "#75132c";
const serif = "var(--font-fraunces), Georgia, serif";
const n = (v: number) => v.toLocaleString("pt-BR");
const pares: Record<string, [string, string, string]> = {
  abertura: ["#59172a", creme, manteiga],
  livros: ["#f1dfa0", vinho, vinho],
  mosaico: ["#59172a", creme, manteiga],
  paginas: ["#dbe1ec", "#35466c", "#35466c"],
  mes: ["#d4dba0", "#404b37", "#404b37"],
  genero: ["#e6b9c3", vinho, vinho],
  autor: [creme, vinho, vinho],
  favorito: ["#35466c", creme, manteiga],
  foco: ["#e8d9bc", "#54202f", vinho],
  formatos: ["#e1e4d3", "#404b37", "#404b37"],
  conquistas: ["#edcdd4", vinho, vinho],
  resumo: ["#59172a", creme, manteiga],
};
const noites: Record<string, [string, string]> = {
  abertura: ["#232b48", "#f6d17f"], livros: ["#482b40", "#f8d88d"], mosaico: ["#2b2140", "#f6d17f"],
  paginas: ["#293950", "#b9d5f3"], mes: ["#283f3d", "#d8e3a1"],
  genero: ["#513346", "#f3bfd0"], autor: ["#3d304c", "#f2d08a"],
  favorito: ["#26314c", "#f8d98d"], foco: ["#46313c", "#f7cd82"],
  formatos: ["#273d42", "#c5ded0"], conquistas: ["#4b3049", "#f8cf85"],
  resumo: ["#232b48", "#f7d78d"],
};
export function paletaCelestial(id: string, escuro = false): Paleta {
  if (escuro) { const [fundo, acento] = noites[id] ?? noites.abertura; return { fundo, texto: "#fff1de", acento, escura: true }; }
  const [fundo, texto, acento] = pares[id] ?? pares.abertura;
  return { fundo, texto, acento, escura: texto === creme };
}
function Astro({ size, cor = "currentColor", style }: { size: number; cor?: string; style?: CSSProperties }) {
  return <span aria-hidden style={{ display: "inline-block", width: size, height: size, flex: "none", color: cor, ...style }}><Estrela cor={cor} className="block size-full" /></span>;
}
function Orbita({ pal, compacta }: { pal: Paleta; compacta: boolean }) {
  const pontos = [[8,17,7],[84,18,15],[15,41,8],[88,57,11],[8,75,10],[80,85,16],[30,91,6],[66,23,6]];
  return <div aria-hidden style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", color: pal.acento }}>
    <div style={{ position: "absolute", width: 430, height: compacta ? 180 : 260, left: -35, top: "30%", border: "1px solid currentColor", borderRadius: "50%", transform: "rotate(-31deg)", opacity: pal.escura ? .22 : .13 }}>
      <div style={{ position: "absolute", inset: 18, border: "1px solid currentColor", borderRadius: "50%" }} />
    </div>
    {pontos.map(([x,y,s],i) => <span key={i} data-retro-estrela style={{ position: "absolute", left: x + "%", top: y + "%", opacity: pal.escura ? .32 : .10, animationDelay: `${i * -.59}s` }}><Astro size={s} /></span>)}
  </div>;
}
function Capas({ t, max = 4, largura = 70, leque = false }: { t: Tela; max?: number; largura?: number; leque?: boolean }) {
  const livros = (t.livros ?? []).slice(0, max);
  if (!livros.length) return null;
  return <div style={{ position: "relative", display: "flex", justifyContent: "center", alignItems: "center", gap: leque ? 0 : 7, flex: "none" }}>
    {livros.map((l,i) => <span key={l.id + "-" + i} data-retro-capa style={{ display: "block", marginLeft: leque && i ? -12 : 0, animationDelay: `${450 + i * 120}ms` }}><Capa l={l} largura={largura} girar={leque ? (i - (livros.length - 1) / 2) * 8 : 0} sombra={false}/></span>)}
  </div>;
}
function OrbitaCapas({ t, compacta, favorito = false }: {t: Tela; compacta: boolean; favorito?: boolean}) {
  const qtd = Math.min(favorito ? 3 : 3, t.livros?.length ?? 0);
  if (!qtd) return null;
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
function Titulo({ children, compacta, size = 44, cor }: { children: string; compacta: boolean; size?: number; cor?: string }) {
  const tam = Math.max(compacta ? 21 : 26, Math.min(compacta ? size * .75 : size, children.length > 50 ? 28 : children.length > 33 ? 35 : size));
  return <h2 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: tam, lineHeight: 1.02, letterSpacing: "-.045em", color: cor, overflowWrap: "anywhere" }}>{children}</h2>;
}
function Numero({ valor, compacta, size = 100, cor }: { valor: string; compacta: boolean; size?: number; cor?: string }) {
  const tam = Math.min(compacta ? size * .74 : size, 495 / Math.max(1, valor.length));
  return <p style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: tam, lineHeight: .88, letterSpacing: "-.065em", color: cor, fontVariantNumeric: "lining-nums" }}>{valor}</p>;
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
function Generos({ dados, pal, compacta }: { dados: { nome: string; qtd: number }[]; pal: Paleta; compacta: boolean }) {
  const total = dados.reduce((s,d)=>s+d.qtd,0);
  if (!total) return null;
  const cores = pal.escura ? ["#ea98b6","#9ebded","#b9d39a","#f8d88d","#dcb7e7"] : ["#75132c","#506f9f","#59634f","#b98b35","#a86f7f"];
  let inicio = 0;
  const faixas = dados.map((d,i)=> {
    const fim = inicio + d.qtd / total * 100;
    const faixa = `${cores[i % cores.length]} ${inicio}% ${fim}%`;
    inicio = fim;
    return faixa;
  });
  const lider = dados[0]?.qtd > (dados[1]?.qtd ?? 0);
  const numero = lider ? dados[0].qtd : total;
  const lado = compacta ? 112 : 146;
  return <div style={{display:"flex", flexDirection:compacta?"row":"column", alignItems:"center", gap:compacta?12:18}}>
    <div data-retro-grafico role="img" aria-label={dados.map(d=>d.nome+": "+n(d.qtd)).join(", ")} style={{width:lado,height:lado,borderRadius:"50%",background:`conic-gradient(${faixas.join(",")})`,display:"grid",placeItems:"center",flex:"none"}}>
      <div style={{width:"70%",height:"70%",background:pal.fundo,borderRadius:"50%",display:"grid",placeContent:"center",textAlign:"center"}}>
        <span style={{fontFamily:serif,fontSize:compacta?34:46,lineHeight:1,letterSpacing:"-.06em",color:pal.acento}}>{n(numero)}</span>
        <span style={{fontSize:9,fontWeight:600}}>{lider?"mais lidos":"registros"}</span>
      </div>
    </div>
    <div style={{width:"100%",minWidth:0,display:"grid",gap:compacta?6:7}}>
      {dados.map((d,i)=><div key={d.nome} style={{display:"flex",alignItems:"center",gap:8,fontSize:compacta?10:13,fontWeight:650}}><span aria-hidden style={{width:10,height:10,borderRadius:"50%",background:cores[i%cores.length],flex:"none"}}/><span style={{minWidth:0,flex:1,overflowWrap:"anywhere"}}>{d.nome}</span><b>{n(d.qtd)}</b></div>)}
    </div>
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
function Resumo({ t, pal, compacta }: { t: Tela; pal: Paleta; compacta: boolean }) {
  const r = t.resumo!;
  return <>
    <Texto size={compacta ? 12 : 15}>meu ano em livros</Texto>
    <Numero valor={t.titulo ?? ""} compacta={compacta} size={79} cor={pal.acento}/>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: compacta ? 7 : 13, padding: compacta ? "8px 0" : "14px 0", borderBlock: "1px solid " + pal.texto + "50" }}>
      {r.indicadores.slice(0,4).map(d=><div key={d.rotulo} style={{ minWidth: 0 }}>
        <p style={{ margin: 0, font: "500 " + Math.min(compacta ? 27 : 36, 217 / Math.max(1,d.valor.length)) + "px/1 " + serif, letterSpacing: "-.04em", color: pal.acento, overflowWrap: "anywhere" }}>{d.valor}</p>
        <Texto size={compacta ? 10 : 12}>{d.rotulo}</Texto>
      </div>)}
    </div>
    <div style={{ display: "grid", gap: compacta ? 5 : 9 }}>
      {r.destaques.slice(0,3).map(d=><div key={d.rotulo} style={{ display: "flex", justifyContent: "space-between", gap: 10, borderBottom: "1px solid " + pal.texto + "40", paddingBottom: compacta ? 4 : 7, fontSize: compacta ? 10 : 12 }}>
        <span style={{ flex: "0 0 95px" }}>{d.rotulo}</span><b style={{ textAlign: "right", overflowWrap: "anywhere", minWidth: 0 }}>{d.valor.length > 55 ? d.valor.slice(0,52) + "…" : d.valor}</b>
      </div>)}
    </div>
    <div style={{ paddingBottom: compacta ? 4 : 12 }}><Capas t={t} max={5} largura={compacta ? 44 : 64} leque/></div>
    {!compacta ? <Texto size={12}>que venha o próximo capítulo. ✦</Texto> : null}
  </>;
}
function Conteudo({ t, pal, compacta }: { t: Tela; pal: Paleta; compacta: boolean }) {
  const d = t.celeste ?? {};
  const kicker = (s = t.sobre) => <Texto size={compacta ? 12 : 14} strength={750}>{s}</Texto>;
  const detalhe = t.texto ? <Texto size={compacta ? 12 : 14}>{t.texto}</Texto> : null;
  switch (t.id) {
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
    case "paginas": return <>{kicker("página por página")}<Numero valor={n(d.paginas ?? 0)} compacta={compacta} size={106} cor={pal.acento}/><Titulo compacta={compacta} size={59}>{d.paginas===1?"página lida.":"páginas lidas."}</Titulo>{detalhe}</>;
    case "mes": return <>{kicker("a sua órbita de leitura")}<Titulo compacta={compacta} size={47}>{t.titulo ?? ""}</Titulo>{detalhe}{d.meses?.length ? <Meses dados={d.meses} pal={pal} compacta={compacta}/> : null}{d.meses && d.meses.reduce((a,b)=>a+b.livros,0)<(d.total??0) ? <Texto size={10}>apenas livros com mês registrado</Texto> : null}</>;
    case "genero": return <>{kicker("as histórias que mais apareceram")}<Titulo compacta={compacta} size={47}>{t.titulo ?? "seus gêneros"}</Titulo>{detalhe}{d.generos?.length ? <Generos dados={d.generos} pal={pal} compacta={compacta}/> : null}</>;
    case "autor": return <>{kicker()}<Titulo compacta={compacta} size={49}>{t.titulo ?? ""}</Titulo><Capas t={t} max={4} largura={compacta ? 52 : 67}/>{d.total ? <Numero valor={n(d.total)} compacta={compacta} size={85}/> : null}{detalhe}</>;
    case "favorito": return <>{kicker()}<OrbitaCapas t={t} compacta={compacta} favorito/><Titulo compacta={compacta} size={40}>{t.titulo ?? ""}</Titulo>{t.nota ? <div style={{ display: "flex", gap: 5, alignItems: "center" }} aria-label={t.nota.toLocaleString("pt-BR") + " de 5 estrelas"}>{[1,2,3,4,5].map(i=><span key={i} style={{ position: "relative", width: 20, height: 20 }}><Astro size={20} style={{ opacity: .22 }}/><span aria-hidden style={{ position: "absolute", inset: 0, overflow: "hidden", width: Math.max(0,Math.min(1,t.nota!-i+1))*100+"%" }}><Astro size={20} cor={pal.acento}/></span></span>)}<Texto size={13}>{t.nota.toLocaleString("pt-BR",{maximumFractionDigits:1})}</Texto></div> : null}{detalhe}</>;
    case "foco": return <>{kicker("o tempo que você guardou para ler")}<Numero valor={t.titulo ?? ""} compacta={compacta} size={118} cor={pal.acento}/><Titulo compacta={compacta} size={59}>em foco.</Titulo>{detalhe}</>;
    case "formatos": return <>{kicker("de todos os jeitos, você leu")}<Titulo compacta={compacta} size={47}>histórias em todo formato.</Titulo>{d.formatos?.length ? <Linhas dados={d.formatos} pal={pal} compacta={compacta}/> : null}{detalhe}</>;
    case "conquistas": return <>{kicker("pequenas grandes vitórias")}<Titulo compacta={compacta} size={54}>suas conquistas.</Titulo><div style={{ display: "grid", gridTemplateColumns: compacta ? "repeat(2,minmax(0,1fr))" : "1fr", gap: compacta ? 12 : 20, borderBlock: "1px solid "+pal.texto+"55", padding: compacta ? "10px 0" : "17px 0" }}>{d.selos ? <div><Numero valor={n(d.selos)} compacta={compacta} size={86} cor={pal.acento}/><Texto size={compacta?11:14}>{d.selos===1?"selo conquistado":"selos conquistados"}</Texto></div> : null}{d.desafios ? <div><Numero valor={n(d.desafios)} compacta={compacta} size={86} cor={pal.acento}/><Texto size={compacta?11:14}>{d.desafios===1?"desafio concluído":"desafios concluídos"}</Texto></div> : null}</div></>;
    case "resumo": if (t.resumo) return <Resumo t={t} pal={pal} compacta={compacta}/>; break;
  }
  return <>{kicker()}<Titulo compacta={compacta}>{t.titulo ?? t.escrito ?? ""}</Titulo>{detalhe}<Capas t={t} largura={compacta?38:58}/></>;
}

/** Mesma arte na experiência anual e no PNG, sem dados fictícios. */
export const ArteCelestial = forwardRef<HTMLDivElement, { t: Tela; pal: Paleta; formato: Formato; periodo: string; animar?: boolean }>(function ArteCelestial({ t, pal, formato, periodo, animar = false }, ref) {
  const compacta = formato === "post";
  return <div ref={ref} className={animar ? styles.movimento : undefined} style={{ width: 360, height: ALTURA[formato], background: pal.escura ? `radial-gradient(ellipse at 50% 55%, ${pal.acento}13 0, transparent 70%), ${pal.fundo}` : pal.fundo, color: pal.texto, position: "relative", overflow: "hidden", boxSizing: "border-box", fontFamily: "var(--font-manrope), sans-serif", padding: compacta ? "18px 23px" : "29px 25px", display: "flex", flexDirection: "column" }}>
    <Orbita pal={pal} compacta={compacta}/>
    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 9, paddingBottom: 9, borderBottom: "1px solid "+pal.texto+"55", flex: "none", fontSize: 11, fontWeight: 750 }}><span>{periodo}</span><Astro size={19}/></div>
    <div data-retro-conteudo style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: compacta ? 8 : (t.id === "livros" || t.id === "resumo" || t.id === "genero" ? 12 : 18), padding: compacta ? "10px 0" : "17px 0" }}><Conteudo t={t} pal={pal} compacta={compacta}/></div>
    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 9, paddingTop: 9, borderTop: "1px solid "+pal.texto+"55", flex: "none", fontSize: 10, fontWeight: 650 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img data-fixa src={pal.escura ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="bookside" style={{ height: 19, width: "auto", maxWidth: 120 }}/>
      <span>um ano de histórias</span>
    </div>
  </div>;
});
