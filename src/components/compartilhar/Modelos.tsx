"use client";

import { forwardRef, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Estrela, tituloLimpo } from "@/components/numeros/jornada/Pecas";
import { Capa } from "@/components/story/Stories";
import type { LivroSalvo } from "@/lib/perfil-store";
import { ALTURA, type Formato } from "./Painel";
import type { Paleta } from "./paletas";

/*
 * As artes de leitura: 360 px de largura (o PNG sai em 3×), em story ou post.
 * Só mostram o que está registrado; a resenha só entra no modelo dela.
 */

export type Tipo = "lendo" | "terminei" | "mes";
export type IdModelo = "minima" | "destaque" | "resenha" | "calendario" | "capas" | "revista" | "foto" | "adesivo" | "semfundo";
export const MODELOS: Record<Tipo, [IdModelo, string][]> = {
  lendo: [["minima", "Mínima"], ["destaque", "Destaque"], ["foto", "Foto"], ["adesivo", "Adesivo"], ["semfundo", "Sem fundo"]],
  terminei: [["minima", "Mínima"], ["destaque", "Destaque"], ["resenha", "Resenha"], ["foto", "Foto"], ["adesivo", "Adesivo"], ["semfundo", "Sem fundo"]],
  mes: [["capas", "Capas"], ["revista", "Revista"], ["calendario", "Calendário"], ["foto", "Foto"], ["adesivo", "Adesivo"], ["semfundo", "Sem fundo"]],
};

export type Mes = { total?: number; ano: number; numero: number; nome: string; livros: LivroSalvo[]; paginas: string; media: string; /** o mês ainda não terminou */ parcial?: boolean };
export type Dados = {
  livro?: LivroSalvo;
  /** 0 a 100, quando há página e total */
  progresso?: number;
  pagina?: string;
  /** "em 9 dias, 264 páginas" */
  detalhe?: string;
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
  const w = story ? 144 : 120;
  return (
    <Base p={p}>
      <div style={{ ...centro, height: "100%" }}>
        <Capa l={d.livro!} largura={w} />
        {lendo && d.progresso !== undefined ? <div style={{ width: w, height: 3, marginTop: 24, background: `${pal.texto}2b` }}><div style={{ width: `${d.progresso}%`, height: 3, background: pal.acento }} /></div> : null}
        {!lendo && d.livro!.nota ? <div style={{ marginTop: 24 }}><Nota n={d.livro!.nota} cor={pal.acento} t={21} /></div> : null}
        <p style={{ margin: "14px 0 0", fontSize: 17, fontWeight: 600 }}>{lendo ? (d.progresso !== undefined ? `Lendo, ${d.progresso}%` : d.pagina ? `Lendo, ${d.pagina}` : "Lendo") : "Lido"}</p>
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
          <Titulo3Linhas texto={tituloLimpo(d.livro!.titulo)} tam={17} style={{ margin: "0 0 10px", fontWeight: 700 }} />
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


const rotuloMini: CSSProperties = { margin: 0, fontSize: 11, fontWeight: 700, letterSpacing: ".18em", textTransform: "uppercase" };

/** capa grande no meio, com o título em letra de revista */
function Destaque(p: P) {
  const { d, pal, story } = p;
  const l = d.livro!;
  const lendo = l.status !== "lido";
  const w = story ? 168 : 112;
  const linha = lendo ? [d.progresso !== undefined ? `${d.progresso}%` : "", d.pagina].filter(Boolean).join(" · ") : d.detalhe ?? "";
  return (
    <Base p={p}>
      <div style={{ ...centro, height: "100%", justifyContent: story ? "flex-start" : "center", paddingTop: story ? 8 : 0 }}>
        <p style={{ ...rotuloMini, color: pal.acento }}>{lendo ? "lendo agora" : "terminei"}</p>
        <div style={{ marginTop: story ? 30 : 16 }}><Capa l={l} largura={w} /></div>
        {lendo ? (
          d.progresso !== undefined ? <div style={{ width: "100%", height: 5, marginTop: story ? 26 : 16, borderRadius: 3, background: `${pal.texto}2b` }}><div style={{ width: `${d.progresso}%`, height: 5, borderRadius: 3, background: pal.acento }} /></div> : null
        ) : l.nota ? <div style={{ marginTop: story ? 26 : 16 }}><Nota n={l.nota} cor={pal.acento} t={story ? 22 : 18} /></div> : null}
        <Titulo3Linhas texto={tituloLimpo(l.titulo)} tam={story ? 30 : 22} style={{ margin: story ? "16px 0 0" : "10px 0 0", fontFamily: serif, fontWeight: 500, letterSpacing: "-.02em", textAlign: "center", color: pal.acento, flexShrink: 0, width: "100%" }} />
        {l.autor ? <p style={{ margin: "6px 0 0", fontSize: 14 }}>{l.autor}</p> : null}
        {linha ? <p style={{ margin: story ? "14px 0 0" : "8px 0 0", fontSize: 13, opacity: 0.85 }}>{linha}</p> : null}
      </div>
    </Base>
  );
}

/** o mês em letra grande, as capas e os números do mês */
function Revista(p: P) {
  const { d, pal, story } = p;
  const m = d.mes!;
  const fav = [...m.livros].filter((l) => l.nota).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0))[0];
  const numeros = [{ v: String(m.total ?? m.livros.length), r: (m.total ?? m.livros.length) === 1 ? "livro" : "livros" }, ...(m.paginas ? [{ v: m.paginas, r: "páginas" }] : []), ...(m.media ? [{ v: m.media, r: "nota média" }] : [])];
  return (
    <Base p={p} marca="esquerda">
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <p style={{ ...rotuloMini, color: pal.acento }}>{m.parcial ? "meu mês até agora" : "meu mês"}</p>
        <p style={{ margin: "2px 0 0", fontFamily: serif, fontStyle: "italic", fontWeight: 500, fontSize: story ? 58 : 44, lineHeight: 1.02, letterSpacing: "-.03em", color: pal.acento }}>{m.nome}</p>
        <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", padding: "8px 0" }}><Capas livros={m.livros} w={300} h={story ? 330 : 170} vao={10} max={story ? 132 : 92} pal={pal} /></div>
        <div style={{ display: "flex", borderTop: `1px solid ${pal.texto}`, paddingTop: 12 }}>
          {numeros.map((n, i) => <div key={n.r} style={{ flex: 1, minWidth: 0, paddingLeft: i ? 10 : 0, borderLeft: i ? `1px solid ${pal.texto}33` : "none" }}><p style={{ margin: 0, fontFamily: serif, fontSize: 26, lineHeight: 1, color: pal.acento }}>{n.v}</p><p style={{ margin: "3px 0 0", fontSize: 11, opacity: 0.8 }}>{n.r}</p></div>)}
        </div>
        {fav ? <p style={{ margin: "12px 0 0", fontSize: 12, opacity: 0.85, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>favorito do mês: <b>{tituloLimpo(fav.titulo)}</b></p> : null}
      </div>
    </Base>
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

function SoCapas(p: P) {
  const m = p.d.mes!;
  return (
    <Base p={p}>
      <div style={{ ...centro, height: "100%", justifyContent: "flex-start" }}>
        <p style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{m.nome}{m.parcial ? " · até agora" : ""}</p>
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
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 14 }}><span style={{ fontSize: 36, lineHeight: 1, fontWeight: 500, letterSpacing: "-.05em", color: pal.acento }}>{m.nome}</span><b style={{ fontSize: 15 }}>{contar(m.total ?? m.livros.length)}{m.parcial ? " até agora" : ""}</b></div>
            <Capas livros={m.livros} w={280} h={story ? 150 : 110} vao={8} max={64} pal={pal} />
          </>
        ) : l ? (
          <div style={{ display: "flex", gap: 16, alignItems: "flex-end" }}>
            <Capa l={l} largura={story ? 78 : 68} sombra={false} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <b style={{ fontSize: 15 }}>{lido ? "Lido" : "Lendo"}</b>
              <Titulo3Linhas texto={tituloLimpo(l.titulo)} tam={18} style={{ margin: "4px 0 10px", fontFamily: "var(--font-sans)", fontWeight: 600, letterSpacing: "-.02em" }} />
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

/** sem cartão nenhum: só a capa e o texto, para colar em cima da própria foto */
function SemFundo(p: P) {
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
          {lido ? <Nota n={l.nota} cor={pal.acento} t={22} /> : d.progresso !== undefined ? <span style={{ fontSize: 30, lineHeight: 1, fontWeight: 600, letterSpacing: "-.04em", color: pal.acento }}>{d.progresso}%</span> : <b style={{ fontSize: 15 }}>lendo</b>}
        </>
      ) : null}
      <div style={{ marginTop: 14 }}><Marca pal={pal} alto={16} /></div>
    </div>
  );
}

const ARTES: Record<IdModelo, (p: P) => ReactNode> = { minima: Minima, destaque: Destaque, resenha: Resenha, calendario: Calendario, capas: SoCapas, revista: Revista, foto: Foto, adesivo: Cartao, semfundo: SemFundo };

export const ArteLeitura = forwardRef<HTMLDivElement, { modelo: IdModelo; d: Dados; pal: Paleta; formato: Formato }>(function ArteLeitura({ modelo, ...p }, ref) {
  const Conteudo = ARTES[modelo];
  // o adesivo é só o cartão, com fundo transparente
  if (modelo === "adesivo" || modelo === "semfundo") return <div ref={ref} style={{ width: 316, fontFamily: "var(--font-sans)", textAlign: "left" }}><Conteudo {...p} alto={ALTURA.story} story /></div>;
  return (
    <div ref={ref} style={{ position: "relative", width: 360, height: ALTURA[p.formato], overflow: "hidden", background: p.pal.fundo, color: p.pal.texto, fontFamily: "var(--font-sans)", textAlign: "left" }}>
      <Conteudo {...p} alto={ALTURA[p.formato]} story={p.formato === "story"} />
    </div>
  );
});
