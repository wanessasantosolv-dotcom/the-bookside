"use client";

import { forwardRef, type CSSProperties, type ReactNode } from "react";
import { MapaPaises } from "@/components/numeros/MapaPaises";
import { Capa } from "@/components/story/Stories";
import { MESES } from "@/lib/jornada";
import { numero, type Numeros } from "@/lib/numeros";
import type { LivroSalvo } from "@/lib/perfil-store";
import { DESENHO, marcantesDoAno, type GeneroLido, type PaisLido } from "./Detalhes";
import { contar, Estrela, juntar, mesDe, nota, tituloLimpo } from "./Pecas";

/*
 * As telas da jornada como imagem para compartilhar: 360 px de largura (o PNG
 * sai em 3×), sempre nas cores claras. Só entram os dados do ano, nunca
 * resenhas, anotações ou citações.
 */

export type IdArte = "ano" | "meses" | "generos" | "marcantes" | "paises" | "formatos";
export type FormatoArte = "story" | "post";
export const ALTURA: Record<FormatoArte, number> = { story: 640, post: 450 };

const BORDO = "#75132c";
const TINTA = "#272725";
const FUNDO: Record<IdArte, string> = { ano: "#f1dfa0", meses: "#c9d3ee", generos: "#ecaabb", marcantes: "#e8d1ae", paises: "#d5dd76", formatos: "#c9d2b8" };

export type DadosArte = { n: Numeros; generos: GeneroLido[]; paises: PaisLido[] };
type Props = DadosArte & { id: IdArte; formato: FormatoArte };

/** a maior largura em que `q` capas cabem numa área */
function larguraQueCabe(q: number, w: number, h: number, vao: number, max: number) {
  let melhor = 8;
  for (let cols = 1; cols <= q; cols++) {
    const linhas = Math.ceil(q / cols);
    melhor = Math.max(melhor, Math.min((w - vao * (cols - 1)) / cols, ((h - vao * (linhas - 1)) / linhas) * (2 / 3)));
  }
  return Math.floor(Math.min(max, melhor));
}

function Parede({ livros, w, h, vao = 6, max = 120 }: { livros: LivroSalvo[]; w: number; h: number; vao?: number; max?: number }) {
  const largura = larguraQueCabe(livros.length, w, h, vao, max);
  return (
    <div style={{ width: w, display: "flex", flexWrap: "wrap", gap: vao }}>
      {livros.map((l, i) => <Capa key={`${l.id}-${i}`} l={l} largura={largura} sombra={false} />)}
    </div>
  );
}

const grande: CSSProperties = { color: BORDO, fontWeight: 500, letterSpacing: "-.04em", lineHeight: 1 };

function Ano({ n, h }: DadosArte & { h: number }) {
  const resumo = [n.paginasConhecidas === n.total && n.paginas ? `${numero(n.paginas)} páginas` : "", n.media != null ? `nota média ${nota(n.media)}` : ""].filter(Boolean);
  return (
    <>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 96 }}>
        <span style={{ ...grande, fontSize: 104, letterSpacing: "-.06em", lineHeight: 0.86 }}>{numero(n.total)}</span>
        <span style={{ fontSize: 15, lineHeight: 1.3, fontWeight: 500 }}><b style={{ fontSize: 18 }}>{n.total === 1 ? "livro" : "livros"}</b>{resumo.map((x) => <span key={x} style={{ display: "block", whiteSpace: "nowrap" }}>{x}</span>)}</span>
      </div>
      <div style={{ marginTop: 20 }}><Parede livros={n.lidos} w={308} h={h - 116} /></div>
    </>
  );
}

function Caminho({ n, h }: DadosArte & { h: number }) {
  const meses = MESES.map((nome, m) => ({ nome: nome.toLowerCase(), livros: n.lidos.filter((l) => mesDe(l) === m).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0)) })).filter((x) => x.livros.length);
  const passo = h / meses.length;
  const capa = Math.min(58, Math.max(20, (passo * 1.18) / 1.5));
  const px = (i: number) => (i % 2 ? 198 : 110);
  const py = (i: number) => passo * (i + 0.5);
  const trilha = meses.slice(1).reduce((d, _, i) => `${d}C${px(i)} ${py(i) + passo * 0.55} ${px(i + 1)} ${py(i + 1) - passo * 0.55} ${px(i + 1)} ${py(i + 1)}`, `M${px(0)} ${py(0)}`);
  return (
    <div style={{ position: "relative", height: h }}>
      <svg width={308} height={h} style={{ position: "absolute", inset: 0 }} fill="none" stroke={BORDO} strokeWidth={7} strokeLinecap="round"><path d={trilha} /></svg>
      {meses.map((x, i) => (
        <div key={x.nome}>
          <div style={{ position: "absolute", left: px(i) - capa / 2, top: py(i) - capa * 0.75 }}><Capa l={x.livros[0]} largura={capa} girar={i % 2 ? 4 : -4} sombra={false} /></div>
          {/* os nomes ficam do lado de fora, longe da fita */}
          <div style={{ position: "absolute", top: py(i), transform: "translateY(-50%)", ...(i % 2 ? { left: px(i) + capa / 2 + 12 } : { right: 308 - px(i) + capa / 2 + 12, textAlign: "right" }), lineHeight: 1.15, whiteSpace: "nowrap" }}>
            <b style={{ fontSize: passo < 34 ? 13 : 15 }}>{x.nome}</b>{passo < 34 ? <span style={{ fontSize: 12 }}> {x.livros.length}</span> : <><br /><span style={{ fontSize: 12 }}>{contar(x.livros.length)}</span></>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Generos({ generos, h }: DadosArte & { h: number }) {
  const lista = generos.slice(0, h > 400 ? 5 : 3);
  const bloco = (h - 14 * (lista.length - 1)) / lista.length;
  const capa = Math.min(62, (bloco - 30) / 1.5);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {lista.map((g, i) => {
        const passo = Math.min(capa * 0.62, (308 - capa) / Math.max(1, g.livros.length - 1));
        return (
          <div key={g.nome}>
            <p style={{ margin: "0 0 5px", fontSize: i ? 18 : 24, lineHeight: "25px", fontWeight: 500, letterSpacing: "-.02em", whiteSpace: "nowrap", color: i ? TINTA : BORDO }}>{g.nome} <b style={{ fontSize: 13, letterSpacing: 0 }}>{g.livros.length}</b></p>
            <div style={{ display: "flex" }}>{g.livros.map((l, k) => <div key={`${l.id}-${k}`} style={{ marginLeft: k ? passo - capa : 0 }}><Capa l={l} largura={capa} sombra={false} /></div>)}</div>
          </div>
        );
      })}
    </div>
  );
}

function Marcantes({ n, h }: DadosArte & { h: number }) {
  const todos = marcantesDoAno(n);
  const [d, ...outros] = todos;
  const menores = outros.filter((x) => x.rotulo !== "menor nota").slice(0, 3);
  const alto = h > 400;
  const capa = alto ? 150 : 112;
  const principal = (
    <div style={{ textAlign: alto ? "center" : "left", minWidth: 0 }}>
      <p style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{d.rotulo} · <span style={{ color: BORDO }}>{d.valor}</span></p>
      <p className="font-revista" style={{ margin: "4px 0 0", fontSize: 22, lineHeight: 1.12 }}>{tituloLimpo(d.livro.titulo)}</p>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: h }}>
      <div style={{ display: "flex", flexDirection: alto ? "column" : "row", alignItems: "center", gap: 14 }}>
        <div style={{ flex: "none" }}><Capa l={d.livro} largura={capa} girar={-2} /></div>
        {principal}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        {menores.map((x) => (
          <div key={x.rotulo} style={{ fontSize: 11.5, lineHeight: 1.25 }}>
            <Capa l={x.livro} largura={alto ? 52 : 46} sombra={false} />
            <b style={{ display: "block", marginTop: 5, whiteSpace: "nowrap" }}>{x.rotulo}</b><span style={{ whiteSpace: "nowrap" }}>{x.valor}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Paises({ paises, h }: DadosArte & { h: number }) {
  return (
    <div style={{ height: h }}>
      <p style={{ ...grande, margin: 0, fontSize: 46 }}>{paises.length === 1 ? paises[0].pais.nome : `${paises.length} países`}</p>
      <div style={{ margin: h > 400 ? "16px -26px 14px" : "10px 0 10px 4px", width: h > 400 ? 360 : 300, ["--color-bege" as string]: TINTA, ["--color-papel" as string]: FUNDO.paises }}>
        <MapaPaises lista={paises} semMoldura corDoPais={() => BORDO} />
      </div>
      <p style={{ margin: 0, fontSize: h > 400 ? 17 : 13, lineHeight: 1.4, fontWeight: 500 }}>{juntar([...paises.slice(0, h > 400 ? 24 : 12).map((p) => p.pais.nome), ...(paises.length > (h > 400 ? 24 : 12) ? ["outros"] : [])])}</p>
    </div>
  );
}

function Formatos({ n, h }: DadosArte & { h: number }) {
  const lista = n.porFormato.filter((f) => f.qtd).sort((a, b) => b.qtd - a.qtd);
  const topo = h > 400 ? 48 : 38;
  const vao = h > 400 ? 16 : 9;
  const util = h - lista.length * topo - (lista.length - 1) * vao;
  // os menores têm um mínimo; o maior fica com o que sobra
  const menores = lista.slice(1).map((f) => Math.max(h > 400 ? 46 : 34, (util * f.qtd) / lista.reduce((t, x) => t + x.qtd, 0)));
  const alturas = [util - menores.reduce((t, x) => t + x, 0), ...menores];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: vao }}>
      {lista.map((f, i) => (
        <div key={f.id}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, height: topo - 8, marginBottom: 8 }}>
            <svg viewBox="0 0 48 60" height={topo - 10}><path d={DESENHO[f.id][0]} fill={BORDO} /><path d={DESENHO[f.id][1]} fill="none" stroke={FUNDO.formatos} strokeWidth={2} strokeLinecap="round" /></svg>
            <span style={{ fontSize: 17, fontWeight: 700 }}>{f.nome} <span style={{ color: BORDO, fontWeight: 500 }}>{contar(f.qtd)}</span></span>
          </div>
          <Parede livros={n.lidos.filter((l) => l.formato === f.id)} w={308} h={alturas[i]} vao={5} max={64} />
        </div>
      ))}
    </div>
  );
}

const TITULO: Record<IdArte, string> = { ano: "meu ano em livros", meses: "meu ano, mês a mês", generos: "o que eu mais li", marcantes: "os que marcaram", paises: "por onde eu li", formatos: "meu jeito de ler" };
const MIOLO: Record<IdArte, (p: DadosArte & { h: number }) => ReactNode> = { ano: Ano, meses: Caminho, generos: Generos, marcantes: Marcantes, paises: Paises, formatos: Formatos };

export const Arte = forwardRef<HTMLDivElement, Props>(function Arte({ id, formato, ...dados }, ref) {
  const story = formato === "story";
  // respiro maior no story, onde o aplicativo cobre o topo e o pé
  const topo = story ? 58 : 24;
  const pe = story ? 56 : 22;
  const Miolo = MIOLO[id];
  return (
    <div ref={ref} style={{ position: "relative", width: 360, height: ALTURA[formato], boxSizing: "border-box", padding: `${topo}px 26px ${pe}px`, overflow: "hidden", background: FUNDO[id], color: TINTA, fontFamily: "var(--font-sans)", textAlign: "left" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 24, marginBottom: 18, fontSize: 18, fontWeight: 700, letterSpacing: "-.02em" }}>
        <span>{TITULO[id]}</span><span style={{ color: BORDO }}>{dados.n.ano}</span>
      </div>
      <Miolo {...dados} h={ALTURA[formato] - topo - pe - 42 - 40} />
      <div style={{ position: "absolute", left: 26, right: 26, bottom: pe, display: "flex", alignItems: "center", justifyContent: "space-between", height: 22, color: BORDO }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/wordmark-bordo.png" alt="bookside" style={{ height: 20, width: "auto" }} />
        <Estrela className="size-4" />
      </div>
    </div>
  );
});
