"use client";

import localFont from "next/font/local";
import { memo, type CSSProperties, type ReactNode } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { MESES, dataAMao, diaDe, diasDoMes, sugestaoDoMes, type Colado, type Folha, type Leitura, type PreferenciasCaderno } from "@/lib/caderno";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";
import css from "./caderno.module.css";

/* As folhas do journal. O impresso usa a letra do app; o que é da pessoa vem à mão, colado ou pintado. */

const mao = localFont({ src: "../../fonts/la-belle-aurore-latin-400-normal.woff2", variable: "--mao", display: "swap" });
export const FONTE_MAO = mao.variable;

const PONTAS = Array.from({ length: 14 }, (_, i) => {
  const r = i % 2 ? 6.1 : 11;
  return `${(12 + r * Math.sin((i * Math.PI) / 7)).toFixed(2)},${(12 - r * Math.cos((i * Math.PI) / 7)).toFixed(2)}`;
}).join(" ");
const RISCO = "M6 9L14 4M5 13L18 6M5 16.5L20 8.5M7 18.5L20 12M11 19.5L18 16";
const FUNDOS = ["#a8927a", "#6f7a68", "#8a7486", "#7c8494", "#a57f6c"];
const soma = (t: string) => [...t].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7);
const torto = (t: string, max: number) => ((soma(t) % 100) / 50 - 1) * max;

export function Adesivo({ cor }: { cor: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <polygon points={PONTAS} fill={cor} stroke="#fffdf8" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

/** estrelas a lápis; com `pintar`, tocar pinta, e tocar de novo na última tira meia */
function Estrelas({ nota = 0, pintar, tamanho }: { nota?: number; pintar?: (n: number) => void; tamanho?: string }) {
  return (
    <span className={css.estrelas} style={tamanho ? ({ "--t": tamanho, gap: ".3cqw" } as CSSProperties) : undefined} role={pintar ? "group" : "img"} aria-label={nota ? `${String(nota).replace(".", ",")} de 5 estrelas` : "sem nota"}>
      {[1, 2, 3, 4, 5].map((i) => {
        const cheia = nota >= i ? 1 : nota >= i - 0.5 ? 0.5 : 0;
        const desenho = (
          <svg viewBox="0 0 24 24" data-cheia={cheia} aria-hidden style={{ rotate: `${[-4, 3, -2, 5, -3][i - 1]}deg` }}>
            <path className={css.lapis} pathLength={100} d={RISCO} style={{ transitionDelay: `${i * 80}ms` }} />
            <polygon className={css.contorno} points={PONTAS} style={tamanho ? { strokeWidth: 1.5 } : undefined} />
          </svg>
        );
        return pintar ? (
          <button key={i} type="button" aria-label={`Dar nota ${i}`} onClick={() => pintar(nota === i ? i - 0.5 : i)}>{desenho}</button>
        ) : (
          <span key={i}>{desenho}</span>
        );
      })}
    </span>
  );
}

const Capa = ({ l, className = "w-full" }: { l: LivroSalvo; className?: string }) => <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className={className} carregarLogo />;

/** foto instantânea: a que a pessoa tirou ou o livro pousado na mesa */
function Foto({ l, foto, legenda, estilo, abrir }: { l: LivroSalvo; foto?: string; legenda: string; estilo: CSSProperties; abrir?: () => void }) {
  const dentro = (
    <>
      <i style={{ background: FUNDOS[soma(l.id) % FUNDOS.length] }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {foto ? <img src={foto} alt="" /> : <b style={{ rotate: `${torto(l.id, 9)}deg` }}><Capa l={l} /></b>}
      </i>
      <em className={css.mao}>{legenda}</em>
    </>
  );
  return abrir ? <button type="button" aria-label={`Abrir ${l.titulo}`} className={css.foto} style={estilo} onClick={abrir}>{dentro}</button> : <span className={css.foto} style={estilo}>{dentro}</span>;
}
const Fita = ({ cor = "#d8a8b6", estilo }: { cor?: string; estilo?: CSSProperties }) => <span aria-hidden className={css.fita} style={{ backgroundColor: cor, ...estilo }} />;

/** título à mão no maior corpo que cabe em `largura` (cqw), em até três linhas */
function Titulo({ texto, largura, max, estilo }: { texto: string; largura: number; max: number; estilo: CSSProperties }) {
  const limpo = texto.split(/[:(]/)[0].trim() || texto;
  const maior = Math.max(...limpo.split(/\s+/).map((p) => p.length));
  const corpo = Math.min(max, largura / (maior * 0.52), Math.sqrt((largura * (limpo.length > 12 ? 24 : 60)) / (limpo.length * 0.5)));
  return <h2 className={`${css.x} ${css.mao}`} style={{ width: `${largura}cqw`, fontSize: `${Math.max(5, corpo).toFixed(1)}cqw`, lineHeight: 1.08, ...estilo }}>{limpo}</h2>;
}
const Pautas = ({ linhas, topo, minimo = 0 }: { linhas: string[]; topo: number; minimo?: number }) => (
  <div className={css.pautas} style={{ top: `${topo}cqw` }}>
    {Array.from({ length: Math.max(minimo, linhas.length) }, (_, i) => <p key={i} className={css.mao}>{linhas[i] ?? ""}</p>)}
  </div>
);

export function ItemColado({ c }: { c: Colado }) {
  if (c.tipo === "estrela") return <Adesivo cor={c.cor} />;
  if (c.tipo === "fita") return <Fita cor={c.cor} estilo={{ width: "100%" }} />;
  return <p className={`${css.bilhete} ${css.mao}`} style={{ backgroundColor: c.cor }}>{c.texto}</p>;
}
export const LARGURA: Record<Colado["tipo"], string> = { estrela: "12cqw", fita: "20cqw", bilhete: "30cqw" };

export type Contexto = {
  ano: string;
  nome: string;
  livros: LivroSalvo[];
  leituras: Leitura[];
  prefs: PreferenciasCaderno;
  /** ausente no PDF */
  acoes?: { irPara: (id: string) => void; livro: (l: LivroSalvo) => void; favorito: (mes: number) => void; proximas: () => void; pintar: (l: LivroSalvo, nota: number) => void };
};

export const FolhaCaderno = memo(function FolhaCaderno({ f, ctx, novo }: { f: Folha; ctx: Contexto; novo?: string }) {
  return (
    <div className={css.pg}>
      {conteudo(f, ctx)}
      {(ctx.prefs.colados?.[`${ctx.ano}:${f.id}`] ?? []).map((c) => (
        <div key={c.id} data-colado={c.id} className={css.colado} style={{ left: `${c.x}%`, top: `${c.y}%`, rotate: `${c.r}deg`, width: LARGURA[c.tipo] }}>
          <div className={novo === c.id ? css.novo : undefined}><ItemColado c={c} /></div>
        </div>
      ))}
    </div>
  );
});

function conteudo(f: Folha, ctx: Contexto): ReactNode {
  const { acoes, prefs } = ctx;
  const foto = (l: LivroSalvo) => prefs.fotos?.[l.id];

  if (f.tipo === "rosto")
    return (
      <>
        <p className={css.x} style={{ left: "10cqw", top: "9cqw", fontSize: "8.5cqw", letterSpacing: "-.03em", color: "#75132c" }}>este caderno é de</p>
        <Titulo texto={ctx.nome.split(" ")[0] || "quem lê"} largura={82} max={17} estilo={{ left: "10cqw", top: "22cqw" }} />
        <div className={css.x} style={{ left: "10cqw", right: "8cqw", top: "43cqw", borderTop: "1px solid #b9ad98" }} />
        {f.fotos[0] ? (
          <>
            <Foto l={f.fotos[0]} foto={foto(f.fotos[0])} legenda={f.fotos[0].status === "lendo" ? "lendo agora" : "o último"} abrir={acoes && (() => acoes.irPara(`livro:${f.fotos[0].id}`))} estilo={{ width: "47cqw", left: "12cqw", top: "56cqw", rotate: "-5deg" }} />
            <Fita estilo={{ left: "25cqw", top: "52cqw", rotate: "-9deg" }} />
          </>
        ) : null}
        {f.fotos[1] ? (
          <>
            <Foto l={f.fotos[1]} foto={foto(f.fotos[1])} legenda={dataAMao(f.fotos[1].lidoEm, f.fotos[1].lidoSoAno, true)} abrir={acoes && (() => acoes.irPara(`livro:${f.fotos[1].id}`))} estilo={{ width: "38cqw", left: "53cqw", top: "76cqw", rotate: "6deg" }} />
            <Fita cor="#b4bfdc" estilo={{ left: "64cqw", top: "73cqw", width: "17cqw", rotate: "11deg" }} />
          </>
        ) : null}
        <p className={`${css.x} ${css.mao}`} style={{ left: "13cqw", top: "134cqw", fontSize: "8.5cqw", rotate: "-2deg" }}>{ctx.ano}, entre livros</p>
        <div className={css.x} style={{ left: "77cqw", top: "132cqw", width: "13cqw", rotate: "12deg" }}><Adesivo cor="#75132c" /></div>
      </>
    );

  if (f.tipo === "mes") {
    const dias = diasDoMes(ctx.livros, ctx.leituras, ctx.ano, f.mes);
    const vazios = new Date(Number(ctx.ano), f.mes, 1).getDay();
    const total = new Date(Number(ctx.ano), f.mes + 1, 0).getDate();
    const semanas = Math.ceil((vazios + total) / 7);
    const hoje = diaDe(new Date().toISOString());
    const prefixo = `${ctx.ano}-${String(f.mes + 1).padStart(2, "0")}`;
    const lidos = ctx.leituras.filter((l) => !l.soAno && diaDe(l.lidoEm).startsWith(prefixo)).length;
    const escolhido = prefs.favoritos?.[prefixo];
    const favorito = ctx.livros.find((l) => l.id === escolhido);
    const sugestao = favorito ? undefined : sugestaoDoMes(ctx.leituras, f.mes)?.livro;
    return (
      <>
        <Titulo texto={MESES[f.mes].toLowerCase()} largura={84} max={15} estilo={{ left: "9cqw", top: "6cqw" }} />
        <div className={css.cal} style={{ top: "27cqw", "--alt": semanas > 5 ? "14.4cqw" : "17.2cqw" } as CSSProperties}>
          {Array.from({ length: semanas * 7 }, (_, i) => {
            const n = i - vazios + 1;
            const d = dias.get(n);
            if (n < 1 || n > total) return <span key={i} />;
            return (
              <span key={i}>
                {n}
                {d ? <u style={{ rotate: `${torto(`${f.mes}-${n}`, 5)}deg` }} title={d.livros.map((l) => l.titulo).join(", ")}><Capa l={d.livros[0]} /></u> : null}
                {d?.terminou ? <em><Adesivo cor="#c9973a" /></em> : null}
                {d && d.livros.length > 1 && !d.terminou ? <small>+{d.livros.length - 1}</small> : null}
                {hoje === `${prefixo}-${String(n).padStart(2, "0")}` ? (
                  <svg className={css.roda} viewBox="0 0 40 50" preserveAspectRatio="none" aria-label="hoje"><path d="M22 3C8 2 2 14 3 27s9 21 20 20 15-12 14-25S30 4 17 6" fill="none" stroke="#75132c" strokeWidth="1.3" vectorEffect="non-scaling-stroke" /></svg>
                ) : null}
              </span>
            );
          })}
        </div>
        <p className={`${css.x} ${css.imp}`} style={{ left: "9cqw", top: "118cqw" }}>este mês</p>
        <p className={`${css.x} ${css.mao}`} style={{ left: "9cqw", top: "123cqw", fontSize: "8cqw", lineHeight: 1.2 }}>
          {dias.size === 1 ? "1 dia lendo" : `${dias.size} dias lendo`}
          {lidos ? <><br />{lidos === 1 ? "1 livro terminado" : `${lidos} livros terminados`}</> : null}
        </p>
        {favorito ? (
          <>
            <Foto l={favorito} foto={foto(favorito)} legenda="favorito" abrir={acoes && (() => acoes.favorito(f.mes))} estilo={{ width: "26cqw", left: "67cqw", top: "118cqw", rotate: "4deg" }} />
            <Fita estilo={{ left: "73cqw", top: "115cqw", width: "15cqw", rotate: "-5deg" }} />
          </>
        ) : sugestao && acoes ? (
          <button type="button" className={`${css.x} ${css.link}`} style={{ left: "9cqw", top: "146cqw" }} onClick={() => acoes.favorito(f.mes)}>escolher o favorito do mês</button>
        ) : null}
      </>
    );
  }

  if (f.tipo === "livro") {
    const { livro: l, leitura: x } = f;
    const abrir = acoes && (() => acoes.livro(l));
    const escrever = acoes && !f.id.includes("#r") ? <button type="button" className={`${css.x} ${css.link}`} style={{ left: "9cqw", top: "151cqw" }} onClick={abrir}>escrever</button> : null;
    if (!x) {
      const onde = l.paginaAtual && l.unidadeProgresso !== "capitulo" && l.unidadeProgresso !== "tempo" && l.unidadeProgresso !== "percentual" ? `p. ${l.paginaAtual}` : "lendo";
      return (
        <>
          <Foto l={l} foto={foto(l)} legenda={onde} abrir={abrir} estilo={{ width: "51cqw", left: "10cqw", top: "8cqw", rotate: "-4deg" }} />
          <Fita cor="#b4bfdc" estilo={{ left: "26cqw", top: "4.5cqw", rotate: "-6deg" }} />
          <div className={`${css.x} ${css.imp}`} style={{ left: "67cqw", top: "15cqw", width: "28cqw" }}>
            {l.iniciadoEm ? <>comecei em<br /><span className={css.mao} style={{ lineHeight: 1 }}>{dataAMao(l.iniciadoEm)}</span><br /></> : null}
            {l.paginas ? `${l.paginas} páginas` : null}
          </div>
          <div className={css.x} style={{ left: "80cqw", top: "47cqw", width: "10cqw", rotate: "-9deg" }}><Adesivo cor="#8e4f78" /></div>
          <Titulo texto={l.titulo} largura={84} max={15} estilo={{ left: "9cqw", top: "72cqw" }} />
          <Pautas linhas={f.linhas} topo={94} minimo={7} />
          {escrever}
        </>
      );
    }
    const dias = x.iniciadoEm && x.lidoEm && !x.soAno && !x.soMes ? Math.round((Date.parse(diaDe(x.lidoEm)) - Date.parse(diaDe(x.iniciadoEm))) / 864e5) + 1 : 0;
    const dados = [l.paginas ? `${l.paginas} páginas` : "", dias > 0 ? (dias === 1 ? "lido em 1 dia" : `lido em ${dias} dias`) : ""].filter(Boolean);
    const par = soma(f.id) % 2 === 0;
    return (
      <>
        {par || foto(l) ? (
          <>
            <Foto l={l} foto={foto(l)} legenda={dataAMao(x.lidoEm, x.soAno, true)} abrir={abrir} estilo={{ width: "43cqw", left: "9cqw", top: "9cqw", rotate: "-3deg" }} />
            <Fita cor={soma(l.id) % 3 ? "#d8a8b6" : "#b4bfdc"} estilo={{ left: "20cqw", top: "5.5cqw", rotate: "-7deg" }} />
          </>
        ) : (
          <>
            {abrir ? <button type="button" aria-label={`Abrir ${l.titulo}`} className={css.x} style={{ width: "37cqw", left: "11cqw", top: "9cqw", rotate: "-2.5deg" }} onClick={abrir}><Capa l={l} /></button> : <span className={css.x} style={{ width: "37cqw", left: "11cqw", top: "9cqw", rotate: "-2.5deg" }}><Capa l={l} /></span>}
            <svg className={css.clipe} viewBox="0 0 20 52" aria-hidden style={{ left: "24cqw", top: "3.5cqw", rotate: "4deg" }}><path d="M15 14v26a5 5 0 0 1-10 0V9a4 4 0 0 1 8 0v28a2 2 0 0 1-4 0V14" fill="none" stroke="#8f8a84" strokeWidth="1.8" /></svg>
          </>
        )}
        <div className={css.x} style={{ left: "56cqw", top: "10cqw", width: "40cqw" }}>
          <Titulo texto={l.titulo} largura={40} max={12.5} estilo={{ position: "static" }} />
          <div style={{ margin: "3cqw 0 2cqw" }}><Estrelas nota={x.nota} tamanho="6.4cqw" pintar={acoes && !f.id.includes("#r") ? (n) => acoes.pintar(l, n) : undefined} /></div>
          <div className={css.imp}>
            {x.lidoEm ? <>terminei em<br /><span className={css.mao} style={{ fontSize: "6.6cqw", lineHeight: 1 }}>{dataAMao(x.lidoEm, x.soAno, x.soMes)}</span></> : null}
            {dados.map((t) => <span key={t} style={{ display: "block" }}>{t}</span>)}
          </div>
        </div>
        {f.destaque ? (
          <>
            <div className={css.rasgo} style={{ left: "9cqw", right: "6cqw", top: "75cqw", rotate: "-1.2deg" }}>
              <p className={css.mao} style={{ fontSize: `${f.destaque.length > 3 ? 7 : 8.4}cqw`, lineHeight: 1.12, color: "#4d1526", whiteSpace: "pre" }}>{f.destaque.join("\n")}</p>
            </div>
            <Fita estilo={{ left: "68cqw", top: "72cqw", width: "19cqw", rotate: "14deg" }} />
          </>
        ) : null}
        {f.linhas.length || (acoes && !f.bilhete) ? <Pautas linhas={f.linhas} topo={f.destaque ? 116 : 72} minimo={f.destaque ? 4 : f.linhas.length ? 5 : 9} /> : null}
        {f.bilhete && (!f.linhas.length || !f.destaque) ? (
          <div className={`${css.bilhete} ${css.mao}`} style={{ backgroundColor: soma(l.id) % 2 ? "#f1dfa0" : "#ecc3cc", width: "44cqw", left: f.linhas.length ? "46cqw" : "12cqw", top: f.linhas.length ? "131cqw" : f.destaque ? "120cqw" : "82cqw", rotate: "-3deg", maxHeight: "28cqw", overflow: "hidden" }}>
            {f.bilhete.texto}
            {f.bilhete.pagina ? <span className={css.imp} style={{ display: "block", fontFamily: "var(--font-manrope)" }}>p. {f.bilhete.pagina}</span> : null}
          </div>
        ) : null}
        {escrever}
      </>
    );
  }

  if (f.tipo === "continua")
    return (
      <>
        <p className={`${css.x} ${css.imp}`} style={{ left: "9cqw", right: "6cqw", top: "5cqw", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.livro.titulo}, continuação</p>
        <Pautas linhas={f.linhas} topo={10} minimo={18} />
      </>
    );

  if (f.tipo === "lidos")
    return (
      <>
        <Titulo texto={f.primeira ? `lidos em ${ctx.ano}` : "e mais"} largura={84} max={13} estilo={{ left: "9cqw", top: "6cqw", whiteSpace: "nowrap" }} />
        <div className={css.grade}>
          {f.leituras.map((x) => (
            <div key={x.chave}>
              <button type="button" disabled={!acoes} aria-label={`Ir para ${x.livro.titulo}`} onClick={() => acoes?.irPara(`livro:${x.chave}`)} style={{ rotate: `${torto(x.chave, 2.5)}deg` }}><span className={css.recorte}><Capa l={x.livro} /></span></button>
              {x.nota ? <div style={{ marginTop: "1.2cqw", display: "flex", justifyContent: "center" }}><Estrelas nota={x.nota} tamanho="3.1cqw" /></div> : null}
            </div>
          ))}
          {f.ultima && ctx.ano === String(new Date().getFullYear()) ? <div style={{ aspectRatio: "2/3", border: "1px dashed #a99b84", display: "grid", placeItems: "center" }}><span className={css.mao} style={{ fontSize: "4.8cqw", textAlign: "center", lineHeight: 1 }}>{f.leituras.length || !f.primeira ? "o próximo" : "o primeiro"}</span></div> : null}
        </div>
      </>
    );

  return (
    <>
      <Titulo texto="quero ler" largura={84} max={13} estilo={{ left: "9cqw", top: "6cqw" }} />
      <ol className={css.x} style={{ left: "9cqw", right: "6cqw", top: "25cqw" }}>
        {f.livros.map((l, i) => (
          <li key={l.id} style={{ display: "flex", alignItems: "center", gap: "4cqw", height: "17cqw", borderBottom: "1px solid #b9ad9899" }}>
            <span className={css.mao} style={{ width: "7cqw", fontSize: "8cqw" }}>{f.de + i}</span>
            <span style={{ width: "9.4cqw", flex: "none", rotate: `${torto(l.id, 4)}deg` }}><Capa l={l} /></span>
            <span className={css.mao} style={{ minWidth: 0, flex: 1, fontSize: "6.2cqw", lineHeight: 1.05, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{l.titulo}</span>
          </li>
        ))}
      </ol>
      {acoes ? <button type="button" className={`${css.x} ${css.link}`} style={{ left: "9cqw", top: f.livros.length ? "150cqw" : "26cqw" }} onClick={acoes.proximas}>{f.livros.length ? "mudar a lista" : "escolher as próximas leituras"}</button> : null}
    </>
  );
}
