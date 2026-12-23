"use client";

import { AdesivoJournal, washiFundo } from "@/components/caderno/Adesivos";
import localFont from "next/font/local";
import { memo, type CSSProperties, type ReactNode } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { MESES, BINGO_JOURNAL, papelDe, type MolduraFoto, dataAMao, diaDe, diasDoMes, LINHAS_DA_PAGINA, type Colado, type Folha, type Leitura, type PreferenciasCaderno } from "@/lib/caderno";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";
import css from "./caderno.module.css";
import { tituloLimpo } from "@/lib/titulo-limpo";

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

/** estrelas pintadas a lápis */
function Estrelas({ nota, tamanho }: { nota: number; tamanho: string }) {
  return (
    <span className={css.estrelas} style={{ "--t": tamanho, gap: ".3cqw" } as CSSProperties} role="img" aria-label={`${String(nota).replace(".", ",")} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i}>
          <svg viewBox="0 0 24 24" data-cheia={nota >= i ? 1 : nota >= i - 0.5 ? 0.5 : 0} aria-hidden style={{ rotate: `${[-4, 3, -2, 5, -3][i - 1]}deg` }}>
            <path className={css.lapis} pathLength={100} d={RISCO} />
            <polygon className={css.contorno} points={PONTAS} style={{ strokeWidth: 1.5 }} />
          </svg>
        </span>
      ))}
    </span>
  );
}

const Capa = ({ l, className = "w-full" }: { l: LivroSalvo; className?: string }) => <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className={className} carregarLogo />;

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
  return abrir ? <button type="button" aria-label={`Abrir ${tituloLimpo(l.titulo)}`} className={css.foto} style={estilo} onClick={abrir}>{dentro}</button> : <span className={css.foto} style={estilo}>{dentro}</span>;
}
const Fita = ({ cor = "#d8a8b6", estilo }: { cor?: string; estilo?: CSSProperties }) => <span aria-hidden className={css.fita} style={{ backgroundColor: cor, ...estilo }} />;

/** título à mão no maior corpo que cabe em `largura` (cqw), em até três linhas */
function Titulo({ texto, largura, max, estilo }: { texto: string; largura: number; max: number; estilo: CSSProperties }) {
  const limpo = texto.split(/[:(]/)[0].trim() || texto;
  const maior = Math.max(...limpo.split(/\s+/).map((p) => p.length));
  const corpo = Math.min(max, largura / (maior * 0.52), Math.sqrt((largura * (limpo.length > 12 ? 24 : 60)) / (limpo.length * 0.5)));
  return <h2 className={`${css.x} ${css.mao}`} style={{ width: `${largura}cqw`, fontSize: `${Math.max(5, corpo).toFixed(1)}cqw`, lineHeight: 1.08, ...estilo }}>{limpo}</h2>;
}
const SOMBRA_FOTO = "0 .5cqw 1cqw #3a2a1840,0 1.6cqw 3cqw #3a2a1822";
/** a foto dentro do template escolhido; sem foto ainda, mostra o molde vazio */
function FotoMoldurada({ c, editando }: { c: Colado; editando?: boolean }) {
  const m: MolduraFoto = c.moldura ?? "quadrada";
  const dentro = c.imagem
    ? <img src={c.imagem} alt="Foto do journal" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
    : editando ? <span aria-hidden style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#a39378", fontSize: "26cqw", fontWeight: 300, lineHeight: 1 }}>+</span> : null;
  const vazio = "#ebe3d0";
  if (m === "polaroid") return (
    <span style={{ display: "block", background: "#fffdf8", padding: "6% 6% 20%", boxShadow: SOMBRA_FOTO }}>
      <span style={{ display: "block", position: "relative", aspectRatio: "1", overflow: "hidden", background: vazio }}>{dentro}</span>
    </span>
  );
  if (m === "redonda") return (
    <span style={{ display: "block", position: "relative", aspectRatio: "1", overflow: "hidden", borderRadius: "50%", border: "2.4cqw solid #fffdf8", boxShadow: SOMBRA_FOTO, background: vazio, boxSizing: "border-box" }}>{dentro}</span>
  );
  if (m === "arco") return (
    <span style={{ display: "block", position: "relative", aspectRatio: "3 / 4", overflow: "hidden", borderRadius: "999px 999px 4px 4px", border: "2.4cqw solid #fffdf8", boxShadow: SOMBRA_FOTO, background: vazio, boxSizing: "border-box" }}>{dentro}</span>
  );
  return (
    <span style={{ display: "block", position: "relative", aspectRatio: "1", overflow: "hidden", border: "2.4cqw solid #fffdf8", boxShadow: SOMBRA_FOTO, background: vazio, boxSizing: "border-box" }}>{dentro}</span>
  );
}
export function ItemColado({ c, editando }: { c: Colado; editando?: boolean }) {
  if (c.tipo === "estrela") return <AdesivoJournal id="estrela" cor={c.cor} />;
  if (c.tipo === "adesivo") return <AdesivoJournal id={c.texto ?? "estrela"} cor={c.cor} />;
  if (c.tipo === "fita") return <Fita cor={c.cor} estilo={{ width: "100%", ...(c.texto ? washiFundo(c.texto, c.cor) : {}) }} />;
  if (c.tipo === "simbolo") return <span style={{display:"block",fontSize:"10cqw",lineHeight:1,textAlign:"center",color:c.cor}}>{c.texto}</span>;
  if (c.tipo === "foto" && c.imagem?.startsWith("/celebracoes/")) return <img src={c.imagem} alt="Mascote Bookside" style={{width:"100%",filter:"drop-shadow(0 1px 1px #38252c44)"}} />;
  if (c.tipo === "foto") return <FotoMoldurada c={c} editando={editando} />;
  /* texto e bilhete escalam com a largura do próprio item (cqw do item), para esticar com as alças */
  if (c.tipo === "texto") return <p className={css.mao} style={{color:c.cor,fontSize:"15.8cqw",lineHeight:1.16,whiteSpace:"pre-wrap",overflowWrap:"anywhere",minHeight:"1.2em"}}>{c.texto}</p>;
  return <p className={`${css.bilhete} ${css.mao}`} style={{ backgroundColor: c.cor, fontSize: "20cqw", padding: "11.3cqw", position: "static" }}>{c.texto}</p>;
}
export const LARGURA: Record<Colado["tipo"], string> = { estrela: "13cqw", adesivo: "14cqw", fita: "20cqw", bilhete: "30cqw", simbolo:"12cqw", foto:"34cqw", texto:"38cqw" };

export type Contexto = {
  ano: string;
  nome: string;
  livros: LivroSalvo[];
  leituras: Leitura[];
  prefs: PreferenciasCaderno;
  /** o item colado que está com as alças de edição */
  selecionado?: string;
  /** a meta do ano, para as páginas de abertura */
  meta?: number | null;
  /** as páginas do caderno com o número de cada uma, para o sumário */
  sumario?: { id: string; nome: string; pagina: number }[];
  /** ausente no PDF */
  acoes?: { livro: (l: LivroSalvo) => void; favorito: (mes: number) => void; proximas: () => void; editar: (id: string) => void; ir?: (id: string) => void };
};

export const FolhaCaderno = memo(function FolhaCaderno({ f, ctx, novo }: { f: Folha; ctx: Contexto; novo?: string }) {
  return (
    <div className={css.pg} style={papelDe(ctx.prefs.papel)}>
      {conteudo(f, ctx)}
      {f.tipo !== "journal" && ctx.prefs.titulos?.[`${ctx.ano}:${f.id}`] ? <div className={`${css.x} ${css.mao}`} style={{left:"9cqw",right:"9cqw",bottom:"3cqw",fontSize:"5cqw",background:"#f6f0e5"}}>{ctx.prefs.titulos[`${ctx.ano}:${f.id}`]}</div> : null}
      {(ctx.prefs.colados?.[`${ctx.ano}:${f.id}`] ?? []).map((c) => (
        <div key={c.id} data-colado={c.id} data-r={c.r} className={css.colado} style={{ left: `${c.x}%`, top: `${c.y}%`, rotate: `${c.r}deg`, width: c.tamanho ? `${c.tamanho}cqw` : LARGURA[c.tipo], containerType: c.tipo === "texto" || c.tipo === "bilhete" ? "inline-size" : undefined, zIndex: ctx.selecionado === c.id ? 6 : undefined }}>
          <div className={novo === c.id ? css.novo : undefined}><ItemColado c={c} editando={!!ctx.acoes} /></div>
          {ctx.selecionado === c.id ? <Alcas /> : null}
        </div>
      ))}
    </div>
  );
});

export function JournalMiniatura({modelo}:{modelo:string}) {
  const cores=["#75132c","#ecaabb","#8fa3d8","#a9b593","#f1dfa0","#d9b98c"];
  return <svg viewBox="0 0 100 125" aria-hidden style={{width:"100%",maxHeight:120}}><rect x="7" y="3" width="86" height="119" rx="2" fill="#faf5e9" stroke="#d9c9b6"/><path d="M20 15h59M30 20h40" stroke="#75132c" strokeWidth="2" strokeLinecap="round"/>{modelo==="bingo"?Array.from({length:9},(_,i)=><rect key={i} x={19+i%3*22} y={32+Math.floor(i/3)*22} width="19" height="19" fill={i%3===0?"#ecaabb":"none"} stroke="#b9ad98"/>):modelo==="meta"?Array.from({length:20},(_,i)=><rect key={i} x={18+i%10*6.5} y={42+Math.floor(i/10)*25} width="5.5" height="23" rx="1" fill={i<8?cores[i%6]:"none"} stroke="#b9ad98"/>):modelo==="frases"||modelo==="livre"?Array.from({length:7},(_,i)=><path key={i} d={`M20 ${34+i*10}h60`} stroke={i===2?"#ecaabb":"#d9c9b6"} strokeWidth={i===2?5:1}/>):Array.from({length:6},(_,i)=><g key={i} transform={`translate(${19+i%3*23} ${32+Math.floor(i/3)*37}) rotate(${i%2?3:-3} 9 14)`}><rect width="18" height="28" rx="1" fill={cores[i]}/><path d="M4 7h10M4 10h8" stroke="#fffaf0" strokeWidth="1"/></g>)}<path d="M78 106l3 5 5 1-5 2-3 5-2-5-5-2 5-1z" fill="#c9973a"/></svg>;
}

function conteudo(f: Folha, ctx: Contexto): ReactNode {
  const { acoes, prefs } = ctx;
  const foto = (l: LivroSalvo) => prefs.fotos?.[l.id];

  if (f.tipo === "journal") {
    const p = f.pagina;
    const progressoMeta=p.periodoMeta==="mes"?ctx.leituras.filter(l=>!l.soAno&&Number(diaDe(l.lidoEm).slice(5,7))===(p.mes??0)+1).length:ctx.leituras.length;
    // favoritos, quero ler e o mês se preenchem sozinhos com a estante; só ficam fixos quando a pessoa escolhe os livros
    const auto = p.auto !== false && (p.modelo === "favoritos" || p.modelo === "prioridades");
    const unicos = (ids: string[]) => [...new Set(ids)];
    const ids = p.modelo === "mes" ? ctx.leituras.filter(l=>!l.soAno && Number(diaDe(l.lidoEm).slice(5,7)) === (p.mes??0)+1).map(l=>l.livro.id)
      : auto && p.modelo === "favoritos" ? unicos(ctx.leituras.filter((l) => (l.nota ?? l.livro.nota ?? 0) >= 5).map((l) => l.livro.id))
      : auto && p.modelo === "prioridades" ? unicos([...(prefs.prioridades ?? []), ...ctx.livros.filter((l) => l.status === "quero").map((l) => l.id)])
      : p.livros;
    const livros = ids.map(id => ctx.livros.find(l => l.id === id)).filter((l): l is LivroSalvo => !!l);
    const vivo = auto || p.modelo === "mes";
    const vagas = vivo ? Math.max(livros.length ? 1 : 0, Math.min(9, livros.length)) : Math.max(1, Math.min(6, p.quantidade ?? 6));
    const vazio = p.modelo === "favoritos" ? "seus livros 5 estrelas do ano aparecem aqui sozinhos" : p.modelo === "prioridades" ? "os livros do seu quero ler aparecem aqui sozinhos" : "os livros que você terminar neste mês aparecem aqui sozinhos";
    return <>
      <div aria-hidden style={{position:"absolute", inset:0, opacity:.3, backgroundImage:p.papel === "pautado" ? "repeating-linear-gradient(transparent 0 7cqw,#b9ad98 7cqw calc(7cqw + 1px))" : p.papel === "pontilhado" ? "radial-gradient(#b9ad98 1px,transparent 1px)" : undefined, backgroundSize:p.papel === "pontilhado" ? "5cqw 5cqw" : undefined}} />
      <Titulo texto={p.titulo} largura={82} max={12} estilo={{left:"9cqw",top:"7cqw"}} />
      <div className={css.x} style={{left:"9cqw",right:"9cqw",top:"34cqw",bottom:"9cqw",overflow:p.modelo==="frases"?"auto":"hidden",overscrollBehavior:"contain"}}>
        {p.modelo === "meta" && <><p className={css.mao} style={{fontSize:"9cqw"}}>{progressoMeta} de {p.meta??ctx.meta??30} livros</p><div style={{display:"grid",gridTemplateColumns:"repeat(10,1fr)",gap:"1cqw",margin:"5cqw 0"}}>{Array.from({length:Math.min(p.meta??ctx.meta??30,100)},(_,i)=><span key={i} style={{height:"7cqw",border:"1px solid #9b8876",borderRadius:"1px",background:i<progressoMeta?["#d898a9","#59634f","#5f73ad"][i%3]:"transparent"}}/>)}</div></>}
        {p.modelo === "bingo" && <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"1cqw",marginBottom:"4cqw"}}>{(p.desafios??BINGO_JOURNAL).map((t,i)=><div key={i} style={{display:"grid",placeItems:"center",textAlign:"center",padding:"1cqw",height:"24cqw",fontSize:"3.5cqw",border:"1px solid #b9ad98",background:p.marcados?.includes(i)?"#d5dd76":"transparent"}}>{p.marcados?.includes(i)?"✓ ":""}{t}</div>)}</div>}
        {p.modelo==="mes"&&<p style={{fontSize:"5cqw",color:"#75132c",borderBottom:"1px solid #b9ad98",marginBottom:"4cqw"}}>{MESES[p.mes??0]} · {livros.length} {livros.length===1?"livro":"livros"}</p>}
{["prioridades","favoritos","sagas","mes"].includes(p.modelo)&&vivo&&!livros.length&&<p className={css.mao} style={{fontSize:"5.4cqw",lineHeight:1.45,color:"#9b8876",marginTop:"4cqw"}}>{vazio}</p>}
{["prioridades","favoritos","sagas","mes"].includes(p.modelo)&&vagas>0&&<div style={{display:"grid",gridTemplateColumns:"repeat("+(vivo?3:(p.colunas??3))+",minmax(0,1fr))",gap:"3cqw",marginBottom:"4cqw"}}>{Array.from({length:vagas},(_,i)=>{const l=livros[i];return <div key={i} style={{textAlign:"center",minWidth:0}}>{l?<button type="button" disabled={!acoes} onClick={()=>acoes?.livro(l)} aria-label={tituloLimpo(l.titulo)} style={{width:"19cqw"}}><Capa l={l}/></button>:<div style={{width:"19cqw",height:"28cqw",margin:"auto",border:"1px dashed #b9ad98",display:"grid",placeItems:"center",color:"#9b8876",fontSize:"7cqw"}}>+</div>}<div style={{fontSize:"3.3cqw",color:"#75132c"}}>{p.modelo==="prioridades"?String(i+1).padStart(2,"0"):p.modelo==="favoritos"?"★★★★★":p.modelo==="sagas"?l?.status==="lido"?"✓ Lido":"□ A ler":l?.titulo??""}</div></div>})}</div>}
{vivo&&livros.length>9&&<p className={css.mao} style={{fontSize:"5cqw",color:"#75132c",textAlign:"right"}}>e mais {livros.length-9} ✦</p>}
{p.modelo==="livre"&&livros.length>0&&<div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"3cqw"}}>{livros.slice(0,6).map(l=><Capa key={l.id} l={l}/>)}</div>}
{p.modelo==="frases"&&<div>{p.texto.split("\n").filter((t)=>t.trim()).map((t,i)=><div key={i} style={{borderLeft:"2px solid "+["#ecaabb","#a9b593","#8fa3d8"][i%3],padding:"1.5cqw 2.5cqw",marginBottom:"2.5cqw",background:"#fffaf077",color:"#75132c"}}><p className={css.mao} style={{fontSize:`${Math.max(3.2,Math.min(5.5,5.5 - p.texto.length/230))}cqw`,lineHeight:1.25,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>“{t}”</p></div>)}</div>}
        {p.modelo === "frases" && !p.texto.trim() && acoes && <button type="button" className={css.link} onClick={() => acoes.editar(p.id)}>trazer frases da sua estante</button>}
        <p className={css.mao} style={{fontSize:"6cqw",lineHeight:1.3,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{p.modelo!=="frases"?p.texto:""}</p>
      </div>
    </>;
  }

  if (f.tipo === "rosto" && f.estilo && f.estilo !== "polaroides") return abertura(f.estilo, ctx);
  if (f.tipo === "rosto")
    return (
      <>
        <p className={css.x} style={{ left: "10cqw", top: "9cqw", fontSize: "8.5cqw", letterSpacing: "-.03em", color: "#75132c" }}>este caderno é de</p>
        <Titulo texto={ctx.nome.split(" ")[0] || "quem lê"} largura={82} max={17} estilo={{ left: "10cqw", top: "22cqw" }} />
        <div className={css.x} style={{ left: "10cqw", right: "8cqw", top: "43cqw", borderTop: "1px solid #b9ad98" }} />
        {f.fotos[0] ? (
          <>
            <Foto l={f.fotos[0]} foto={foto(f.fotos[0])} legenda={f.fotos[0].status === "lendo" ? "lendo agora" : "o último"} abrir={acoes && (() => acoes.livro(f.fotos[0]))} estilo={{ width: "47cqw", left: "12cqw", top: "56cqw", rotate: "-5deg" }} />
            <Fita estilo={{ left: "25cqw", top: "52cqw", rotate: "-9deg" }} />
          </>
        ) : null}
        {f.fotos[1] ? (
          <>
            <Foto l={f.fotos[1]} foto={foto(f.fotos[1])} legenda={dataAMao(f.fotos[1].lidoEm, f.fotos[1].lidoSoAno, true)} abrir={acoes && (() => acoes.livro(f.fotos[1]))} estilo={{ width: "38cqw", left: "53cqw", top: "76cqw", rotate: "6deg" }} />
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
        ) : lidos && acoes ? (
          <button type="button" className={`${css.x} ${css.link}`} style={{ left: "9cqw", top: "146cqw" }} onClick={() => acoes.favorito(f.mes)}>escolher o favorito do mês</button>
        ) : null}
      </>
    );
  }

  if (f.tipo === "livro") return paginaDoLivro(f, ctx);
  if (f.tipo === "lidos")
    return (
      <>
        <Titulo texto={f.primeira ? `lidos em ${ctx.ano}` : "e mais"} largura={84} max={13} estilo={{ left: "9cqw", top: "6cqw", whiteSpace: "nowrap" }} />
        <div className={css.grade}>
          {f.leituras.map((x) => (
            <div key={x.chave}>
              <button type="button" disabled={!acoes} aria-label={`Abrir ${tituloLimpo(x.livro.titulo)}`} onClick={() => acoes?.livro(x.livro)} style={{ rotate: `${torto(x.chave, 2.5)}deg` }}><span className={css.recorte}><Capa l={x.livro} /></span></button>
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
            <span className={css.mao} style={{ minWidth: 0, flex: 1, fontSize: "6.2cqw", lineHeight: 1.05, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{tituloLimpo(l.titulo)}</span>
          </li>
        ))}
      </ol>
      {acoes ? <button type="button" className={`${css.x} ${css.link}`} style={{ left: "9cqw", top: f.livros.length ? "150cqw" : "26cqw" }} onClick={acoes.proximas}>{f.livros.length && !f.auto ? "mudar a lista" : "escolher as próximas leituras"}</button> : null}
    </>
  );
}

/** a página de um livro: polaroid e dados no alto, o que foi escrito na pauta */
function paginaDoLivro(f: Extract<Folha, { tipo: "livro" }>, ctx: Contexto): ReactNode {
  const { livro: l, leitura } = f;
  const { acoes } = ctx;
  const primeira = f.parte === 1;
  const foto = ctx.prefs.fotos?.[l.id];
  const nota = leitura ? leitura.nota : undefined;
  const comecei = leitura ? leitura.iniciadoEm : l.iniciadoEm;
  const datas = [
    comecei ? ["comecei", dataAMao(comecei)] : null,
    leitura?.lidoEm ? ["terminei", dataAMao(leitura.lidoEm, leitura.soAno, leitura.soMes)] : null,
  ].filter((x): x is string[] => !!x);
  const topo = primeira ? 82 : 24;
  const linhas = primeira ? LINHAS_DA_PAGINA.primeira : LINHAS_DA_PAGINA.seguinte;
  const passo = (154 - topo) / linhas;
  return (
    <>
      {primeira ? (
        <>
          <button type="button" disabled={!acoes} aria-label={`Abrir ${tituloLimpo(l.titulo)}`} onClick={() => acoes?.livro(l)} className={css.x} style={{ left: "7cqw", top: "8cqw", width: "36cqw", background: "#fffdf8", padding: "2.5cqw 2.5cqw 1.5cqw", rotate: "-3deg", boxShadow: SOMBRA_FOTO }}>
            <span style={{ display: "block", aspectRatio: "2 / 3", overflow: "hidden" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {foto ? <img src={foto} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Capa l={l} />}
            </span>
            <span className={css.mao} style={{ display: "block", textAlign: "center", fontSize: "4.4cqw", marginTop: ".5cqw" }}>{leitura ? "terminei!" : "lendo agora"}</span>
          </button>
          <Fita cor="#f5a5c6" estilo={{ left: "15cqw", top: "5cqw", width: "20cqw", rotate: "-7deg" }} />
          <div className={css.x} style={{ left: "49cqw", right: "5cqw", top: "8cqw", height: "68cqw", overflow: "hidden" }}>
            <h2 className={css.mao} style={{ fontSize: `${tituloLimpo(l.titulo).length > 22 ? 6.4 : 8.6}cqw`, lineHeight: 1.15, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" }}>{tituloLimpo(l.titulo)}</h2>
            <p style={{ fontSize: "3.2cqw", fontWeight: 600, color: "#8a7a70", marginTop: "1cqw" }}>{l.autor}</p>
            {nota ? <div style={{ marginTop: "3cqw" }}><Estrelas nota={nota} tamanho="5cqw" /></div> : null}
            {datas.map(([rotulo, data]) => (
              <p key={rotulo} style={{ marginTop: "3cqw" }}>
                <span style={{ display: "block", fontSize: "3cqw", fontWeight: 600, color: "#8a7a70" }}>{rotulo}</span>
                <span className={css.mao} style={{ fontSize: "5cqw" }}>{data}</span>
              </p>
            ))}
          </div>
        </>
      ) : (
        <Titulo texto={tituloLimpo(l.titulo)} largura={82} max={9} estilo={{ left: "9cqw", top: "7cqw", whiteSpace: "nowrap", overflow: "hidden" }} />
      )}
      <div className={css.x} style={{ left: "8cqw", right: "6cqw", top: `${topo}cqw`, height: `${passo * linhas}cqw`, overflow: "hidden", backgroundImage: `repeating-linear-gradient(transparent 0 calc(${passo}cqw - 1px), #c9d3e6 calc(${passo}cqw - 1px) ${passo}cqw)` }}>
        {f.itens.map((x, i) => (
          <p key={i} className={css.mao} style={{ fontSize: "4.8cqw", lineHeight: `${passo}cqw`, marginTop: i ? `${passo}cqw` : 0, overflowWrap: "anywhere", ...(x.tipo === "frase" ? { borderLeft: "1cqw solid #f5a5c6", paddingLeft: "2.5cqw" } : {}) }}>
            {x.tipo === "frase" ? `“${x.texto}”` : x.texto}
            {x.pagina ? <span style={{ fontSize: "3.4cqw", color: "#8a7a70" }}> p. {x.pagina}</span> : null}
          </p>
        ))}
      </div>
      {acoes && !f.itens.length ? <button type="button" className={`${css.x} ${css.link}`} style={{ left: "9cqw", top: `${topo + 1}cqw` }} onClick={() => acoes.livro(l)}>escrever sobre este livro</button> : null}
    </>
  );
}

/** o quadro de edição ao redor do item: cantos esticam, a bolinha de cima gira */
export function Alcas() {
  const canto = (pos: CSSProperties) => <span data-alca="canto" aria-hidden className={css.alca} style={pos} />;
  return (
    <>
      <span aria-hidden className={css.quadro} />
      <span aria-hidden className={css.haste} />
      <span data-alca="girar" aria-hidden className={`${css.alca} ${css.girar}`} />
      {canto({ left: -9, top: -9 })}{canto({ right: -9, top: -9 })}{canto({ left: -9, bottom: -9 })}{canto({ right: -9, bottom: -9 })}
    </>
  );
}

/* ───────── as páginas de abertura (cada medida em cqw: 100 é a largura da folha, 162 a altura) ───────── */

const ESTRELA_ABERTURA = Array.from({ length: 14 }, (_, i) => { const a = (i * Math.PI) / 7 - Math.PI / 2, r = i % 2 === 0 ? 19 : 7; return `${(20 + Math.cos(a) * r).toFixed(1)},${(20 + Math.sin(a) * r).toFixed(1)}`; }).join(" ");
const EstrelaAbertura = ({ cor, estilo }: { cor: string; estilo: CSSProperties }) => <svg aria-hidden viewBox="0 0 40 40" className={css.x} style={estilo}><polygon fill={cor} points={ESTRELA_ABERTURA} /></svg>;
const VINHO = "#75132c", TINTA = "#26324f";
const LOMBADAS_ABERTURA = ["#75132c", "#3f5179", "#5d6b3a", "#d898a9", "#c9973a", "#6a4c93", "#2f5d62", "#c9793f"];

function abertura(estilo: "exlibris" | "sumario" | "carta" | "numeros", ctx: Contexto): ReactNode {
  const primeiro = ctx.nome.split(" ")[0] || "quem lê";
  const lidos = ctx.leituras.length;
  const paginas = ctx.leituras.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const comeco = ctx.leituras.map((l) => l.lidoEm).filter(Boolean).sort()[0];

  if (estilo === "exlibris")
    return (
      <>
        <div className={css.x} style={{ left: "13cqw", right: "8cqw", top: "27cqw", height: "88cqw", border: `2px solid ${VINHO}`, outline: `1px solid ${VINHO}`, outlineOffset: "1.5cqw", borderRadius: "1cqw", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", color: TINTA }}>
          {(["left", "right"] as const).flatMap((h) => (["top", "bottom"] as const).map((v) => <EstrelaAbertura key={h + v} cor={VINHO} estilo={{ [h]: "-3cqw", [v]: "-3cqw", width: "5cqw", background: "#f6f0e5" }} />))}
          <p style={{ fontFamily: "var(--font-fraunces), Georgia, serif", fontStyle: "italic", fontSize: "9cqw", color: VINHO }}>ex libris</p>
          <svg aria-hidden viewBox="0 0 120 14" style={{ width: "36cqw", margin: "2cqw 0 3cqw" }}><path d="M2 7h46M72 7h46" stroke={VINHO} strokeWidth="1" /><circle cx="60" cy="7" r="3.5" fill={VINHO} /></svg>
          <p className={css.mao} style={{ fontSize: "13cqw", lineHeight: 1 }}>{primeiro}</p>
          <p style={{ fontSize: "3.2cqw", fontWeight: 700, letterSpacing: ".22em", color: VINHO, marginTop: "5cqw" }}>CADERNO DE LEITURAS</p>
          <p style={{ fontFamily: "var(--font-fraunces), Georgia, serif", fontSize: "10cqw", fontWeight: 600, color: VINHO, marginTop: "1cqw" }}>{ctx.ano}</p>
        </div>
        <p className={`${css.x} ${css.mao}`} style={{ left: "15cqw", right: "9cqw", top: "126cqw", fontSize: "5.6cqw", lineHeight: 1.5, color: TINTA }}>
          {comeco ? <>começado em {dataAMao(comeco)}<br /></> : null}{ctx.meta ? `meta: ${ctx.meta} livros` : `${lidos} ${lidos === 1 ? "livro lido" : "livros lidos"}`}
        </p>
        <EstrelaAbertura cor="#c9973a" estilo={{ right: "10cqw", bottom: "13cqw", width: "10cqw", rotate: "12deg" }} />
      </>
    );

  if (estilo === "sumario") {
    const itens = (ctx.sumario ?? []).slice(0, 11);
    return (
      <>
        <p className={css.x} style={{ left: "13cqw", top: "10cqw", fontSize: "3.2cqw", fontWeight: 700, letterSpacing: ".18em", color: VINHO }}>CADERNO DE {primeiro.toUpperCase()} · {ctx.ano}</p>
        <p className={`${css.x} ${css.mao}`} style={{ left: "12cqw", top: "17cqw", fontSize: "13cqw", color: TINTA }}>sumário</p>
        <EstrelaAbertura cor={VINHO} estilo={{ right: "9cqw", top: "20cqw", width: "7.6cqw" }} />
        <ol className={css.x} style={{ left: "13.5cqw", right: "9cqw", top: "41cqw", listStyle: "none", color: TINTA }}>
          {itens.map((x) => (
            <li key={x.id}>
              <button type="button" disabled={!ctx.acoes?.ir} onClick={() => ctx.acoes?.ir?.(x.id)} style={{ display: "flex", alignItems: "baseline", gap: "1.8cqw", width: "100%", height: "10.6cqw", textAlign: "left" }}>
                <span className={css.mao} style={{ fontSize: "5.9cqw", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "70%" }}>{x.nome.toLowerCase()}</span>
                <span style={{ flex: 1, borderBottom: `2px dotted ${TINTA}55`, transform: "translateY(-1.2cqw)" }} />
                <span className={css.mao} style={{ fontSize: "5.9cqw", color: VINHO }}>{x.pagina}</span>
              </button>
            </li>
          ))}
        </ol>
      </>
    );
  }

  if (estilo === "carta") {
    const texto = ctx.prefs.cartas?.[ctx.ano]?.trim();
    return (
      <>
        <div aria-hidden className={css.x} style={{ inset: 0, opacity: .45, backgroundImage: "repeating-linear-gradient(180deg,transparent 0 8.5cqw,#9fb0d4 8.5cqw calc(8.5cqw + 1px))", backgroundPosition: "0 2.4cqw" }} />
        <div aria-hidden className={css.x} style={{ right: "7cqw", top: "7cqw", width: "17cqw", height: "20.5cqw", padding: "1.2cqw", background: "#f2a7b8", rotate: "6deg", boxShadow: "0 1px 3px #0003" }}>
          <span style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", border: "1.5px solid #fff8" }}><svg viewBox="0 0 40 40" style={{ width: "8cqw" }}><polygon fill="#fff" points={ESTRELA_ABERTURA} /></svg></span>
        </div>
        <div className={`${css.x} ${css.mao}`} style={{ left: "13.5cqw", right: "9cqw", top: "28.6cqw", fontSize: "5.9cqw", lineHeight: "8.8cqw", color: TINTA, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
          <p>querido {primeiro},</p>
          <p style={{ marginTop: "8.8cqw" }}>{texto || "escreva aqui o que você quer do seu ano de leituras: em Páginas de abertura, no menu do caderno."}</p>
          <p style={{ marginTop: "8.8cqw", textAlign: "right" }}>com carinho,<br />{primeiro} de janeiro</p>
        </div>
      </>
    );
  }

  // o ano em números
  const vagas = ctx.meta ? Math.min(ctx.meta, 24) : Math.max(19, Math.min(24, lidos));
  const cheias = ctx.meta ? Math.min(vagas, Math.round((lidos / ctx.meta) * vagas)) : Math.min(vagas, lidos);
  return (
    <>
      <p className={`${css.x} ${css.mao}`} style={{ left: "12cqw", top: "9cqw", fontSize: "6.5cqw", color: TINTA }}>o ano de</p>
      <p className={`${css.x} ${css.mao}`} style={{ left: "12cqw", top: "17cqw", fontSize: "13.5cqw", color: VINHO }}>{primeiro}</p>
      <p className={css.x} style={{ left: "10cqw", right: "6cqw", top: "35cqw", fontFamily: "var(--font-fraunces), Georgia, serif", fontSize: "29cqw", fontWeight: 800, lineHeight: 1, color: "transparent", WebkitTextStroke: `2px ${TINTA}`, letterSpacing: "-.04em" }}>{ctx.ano}</p>
      <EstrelaAbertura cor="#c9973a" estilo={{ right: "7cqw", top: "33cqw", width: "9cqw", rotate: "-10deg" }} />
      <div aria-hidden className={css.x} style={{ left: "13cqw", right: "9cqw", top: "85cqw", height: "27cqw", display: "flex", alignItems: "flex-end", gap: "1cqw", borderBottom: `3px solid ${TINTA}`, padding: "0 1.2cqw" }}>
        {Array.from({ length: vagas }, (_, i) => <i key={i} style={{ flex: 1, height: `${[70, 90, 62, 100, 80, 74, 95, 66, 88][i % 9]}%`, border: `1.6px solid ${TINTA}`, borderBottom: 0, borderRadius: "2px 2px 0 0", background: i < cheias ? LOMBADAS_ABERTURA[i % 8] + "cc" : "transparent" }} />)}
      </div>
      <p className={`${css.x} ${css.mao}`} style={{ left: "13cqw", right: "9cqw", top: "117cqw", fontSize: "5.6cqw", lineHeight: 1.55, color: TINTA }}>
        {lidos} {lidos === 1 ? "livro" : "livros"} até aqui{paginas ? ` ✦ ${paginas.toLocaleString("pt-BR")} páginas` : ""}
        {ctx.meta ? <><br />meta: {ctx.meta} · {lidos >= ctx.meta ? "meta batida!" : `faltam ${ctx.meta - lidos}`}</> : null}
      </p>
    </>
  );
}
