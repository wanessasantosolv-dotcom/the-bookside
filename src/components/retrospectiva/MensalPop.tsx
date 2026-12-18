"use client";

import { forwardRef, type CSSProperties, type ReactNode } from "react";
import { Capa } from "@/components/story/Stories";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { ALTURA, type Formato } from "@/components/compartilhar/Painel";
import type { Paleta } from "@/components/compartilhar/paletas";
import type { Tela } from "./telas";

const B = "#711427", R = "#F5A5C6", C = "#FEE8D6", M = "#FBDB91", A = "#96BFE4", V = "#DFDC51";
const CORES = [V, R, A, M, C, R, A, V, M, R, C, A] as const;
const serif = "var(--font-fraunces), Georgia, serif";
const sans = "var(--font-manrope), var(--font-sans), Arial, sans-serif";
const num = (n: number) => n.toLocaleString("pt-BR");
const nota = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const horas = (n: number) => n < 60 ? `${n} min` : `${Math.floor(n / 60)}h${n % 60 ? String(n%60).padStart(2,"0") : ""}`;
const cortar = (s: string, max: number) => s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
const tipo = (id: string) => id.split("-")[0].replace(/\d+$/, "");

/** As artes são cartazes impressos: as cores da edição não mudam com o tema do aparelho. */
export function paletaMensal(t?: Tela): Paleta {
  const id = tipo(t?.id ?? "");
  const cor = id === "livros" || id === "andamento" || id === "favorito" || id === "menornota" ? B : id === "paginas" ? M : id === "genero" ? R : id === "escrito" ? C : (CORES[t?.mensal?.indice ?? 11] ?? A);
  return { fundo: cor, texto: cor === B ? C : B, acento: cor === B ? M : B, escura: cor === B };
}
const ser = (size: number, extra?: CSSProperties): CSSProperties => ({fontFamily: serif,fontSize:size,fontWeight:500,lineHeight:.98,letterSpacing:"-.045em",margin:0,...extra});
const label: CSSProperties = {fontSize:13,fontWeight:650,lineHeight:1.25};
const line = (color:string):CSSProperties => ({borderTop:`1px solid ${color}66`});
const grande = (v: string, max: number, largura = 310) => Math.min(max, Math.floor(largura / Math.max(1, v.length * .57)));
function Numero({ valor, rotulo, cor, max = 44 }: {valor:string;rotulo:string;cor:string;max?:number}) {
  return <div style={{minWidth:0}}><p style={ser(grande(valor,max,140),{color:cor,fontVariantNumeric:"tabular-nums"})}>{valor}</p><p style={{...label,fontSize:11,margin:"5px 0 0"}}>{rotulo}</p></div>;
}
function Marca({ cor, mes, ano }: {cor:string;mes:string;ano:number}) {
  return <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flex:"none",color:cor}}>
    <img data-fixa src={cor===C?"/brand/wordmark-creme.png":"/brand/wordmark-bordo.png"} alt="bookside" style={{height:22,width:"auto",maxWidth:130,objectFit:"contain"}} />
    <span style={{fontSize:11,fontWeight:700,textTransform:"uppercase"}}>{mes.slice(0,3)} · {ano}</span>
  </div>;
}
function Estrelas({ valor, cor }: {valor:number;cor:string}) {
  return <div role="img" aria-label={`${nota(valor)} de 5 estrelas`} style={{display:"flex",gap:5,color:cor}}>
    {[1,2,3,4,5].map(i=><span key={i} style={{position:"relative",width:19,height:19}}><span style={{position:"absolute",inset:0,opacity:.25}}><Estrela className="size-full" /></span><span style={{position:"absolute",inset:0,width:`${Math.max(0,Math.min(1,valor-i+1))*100}%`,overflow:"hidden"}}><span style={{display:"block",width:19}}><Estrela className="size-full" /></span></span></span>)}
  </div>;
}
type Livro = NonNullable<Tela["livros"]>[number];
function Colecao({ livros, largura, altura }: { livros:Livro[];largura:number;altura:number }) {
  if(!livros.length)return null;
  let melhor=0,cols=1;
  for(let c=1;c<=livros.length;c++){
    const rows=Math.ceil(livros.length/c);
    const w=Math.min((largura-(c-1)*9)/c, ((altura-(rows-1)*9)/rows)/1.5, largura*.7);
    if(w>melhor){melhor=w;cols=c;}
  }
  const w=Math.max(14,Math.floor(melhor));
  return <div style={{display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",gap:9,flex:1,minHeight:0}}>
    {Array.from({length:Math.ceil(livros.length/cols)},(_,i)=><div key={i} style={{display:"flex",gap:9,justifyContent:"center",alignItems:"end"}}>{livros.slice(i*cols,(i+1)*cols).map((l,j)=><Capa key={`${l.id}-${j}`} l={l} largura={w} sombra={false}/>)}</div>)}
  </div>;
}
function FaixaFavorito({ t, compacto }: {t:Tela;compacto:boolean}) {
  const d=t.mensal!;
  if(!d.favoritos.length)return null;
  const fav=d.favoritos[0],empate=d.favoritos.length>1;
  return <div style={{background:B,color:C,padding:compacto?"10px 14px":"14px 18px",display:"flex",alignItems:"center",gap:12,minWidth:0}}>
    <div style={{display:"flex",flexWrap:"wrap",gap:3,maxWidth:compacto?112:150}}>{d.favoritos.map(l=><Capa key={l.id} l={l} largura={Math.max(10,Math.min(compacto?45:68, Math.floor(140/Math.ceil(Math.sqrt(d.favoritos.length*2)))))} sombra={false}/>)}</div>
    <div style={{minWidth:0,flex:1}}>
      <p style={{...label,fontSize:11,color:M,margin:"0 0 4px"}}>{empate?"Maior nota · empate":"Livro do mês"}</p>
      <p style={ser(compacto?19:24,{fontStyle:"italic",lineHeight:1.06,overflowWrap:"anywhere"})}>{empate?`${d.favoritos.length} livros empatados`:cortar(fav.titulo,75)}</p>
      {d.nota!==undefined?<p style={{...label,fontSize:12,color:M,margin:"5px 0 0"}}>{nota(d.nota)} de 5</p>:null}
    </div>
  </div>;
}
function ResumoPop({ t, compacto }: {t:Tela;compacto:boolean}) {
  const d=t.mensal!,livros=(t.livros??[]).slice(0,6),totalCapas=t.livros?.length??0;
  const stats:{valor:string;rotulo:string}[]=[];
  if(d.media!==undefined)stats.push({valor:nota(d.media),rotulo:"nota média"});
  if(d.dias!==undefined)stats.push({valor:num(d.dias),rotulo:"dias de leitura estimados"});
  if(d.foco && stats.length<2)stats.push({valor:horas(d.foco),rotulo:"no modo foco"});
  if(d.andamento && d.total)stats.push({valor:num(d.andamento),rotulo:"em andamento"});
  return <>
    <div style={{padding:`0 ${compacto?16:20}px ${compacto?9:14}px`}}>
      <p style={ser(compacto?35:48,{fontStyle:"italic",lineHeight:.93,marginTop:compacto?10:15})}>{d.mes}<br/>em páginas.</p>
    </div>
    <div style={{display:"grid",gridTemplateColumns:d.paginas!==undefined?"1fr 1fr":"1fr",background:M,color:B,borderBlock:`1px solid ${B}`}}>
      <div style={{padding:compacto?"10px 16px":"14px 20px"}}><p style={ser(grande(num(d.total||d.andamento),compacto?52:75,145),{lineHeight:.87})}>{num(d.total||d.andamento)}</p><p style={{...label,margin:"4px 0 0"}}>{d.total?"livros concluídos":"leituras em andamento"}</p></div>
      {d.paginas!==undefined?<div style={{borderLeft:`1px solid ${B}`,padding:compacto?"10px 12px":"14px 16px",display:"flex",flexDirection:"column",justifyContent:"end"}}><Estrela className={compacto?"size-5":"size-7"}/><p style={ser(grande(num(d.paginas),compacto?31:38,140),{marginTop:5})}>{num(d.paginas)}</p><p style={{...label,fontSize:11,margin:"4px 0 0"}}>{d.paginasConhecidas<d.total?"páginas conhecidas":"páginas"}</p></div>:null}
    </div>
    <FaixaFavorito t={t} compacto={compacto}/>
    {stats.length?<div style={{display:"grid",gridTemplateColumns:`repeat(${stats.length},minmax(0,1fr))`,borderBottom:`1px solid ${B}`}}>{stats.map((x,i)=><div key={x.rotulo} style={{padding:compacto?"8px 9px":"11px 16px",borderLeft:i?`1px solid ${B}`:undefined}}><Numero {...x} cor={B} max={compacto?25:34}/></div>)}</div>:null}
    {livros.length?<div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:4,flex:1,minHeight:0,padding:compacto?"7px 12px":"12px 16px"}}>{livros.map((l,i)=><Capa key={`${l.id}-${i}`} l={l} largura={Math.min(compacto?33:46,Math.floor((304-4*(livros.length-1))/Math.max(livros.length,1)))} sombra={false}/>)}{totalCapas>livros.length?<span style={{fontSize:10,fontWeight:700}}>+{totalCapas-livros.length}</span>:null}</div>:null}
  </>;
}

function Conteudo({t,pal,compacto}: {t:Tela;pal:Paleta;compacto:boolean}) {
  const d=t.mensal!,id=tipo(t.id),livros=t.livros??[];
  const h=compacto?450:640;
  if(id==="resumo")return <ResumoPop t={t} compacto={compacto}/>;
  let conteudo:ReactNode;
  if(id==="abertura"){
    conteudo=<><h2 style={ser(grande(d.mes,compacto?45:62),{fontStyle:"italic",marginTop:compacto?10:18})}>{d.mes}<br/>em páginas.</h2><div style={{position:"relative",display:"flex",alignItems:"center",justifyContent:"center",flex:1,minHeight:0,overflow:"hidden",background:M,marginTop:compacto?12:18,border:`1px solid ${B}`}}><span style={{position:"absolute",width:compacto?224:320,height:compacto?224:320,color:B}}><Estrela className="size-full"/></span>{livros.slice(0,2).map((l,i)=><div key={`${l.id}-${i}`} style={{position:"relative",marginLeft:i?-28:0}}><Capa l={l} largura={compacto?82:115} girar={i?10:-9}/></div>)}</div><p style={{...label,margin:"10px 0 0"}}>Sua retrospectiva literária do mês.</p></>;
  }else if(id==="livros"||id==="andamento"){
    const valor=num(id==="livros"?d.total:d.andamento);
    conteudo=<><div style={{display:"flex",alignItems:"end",justifyContent:"space-between",gap:12,marginBottom:6}}><p style={ser(grande(valor,compacto?68:102,180),{color:M,lineHeight:.84})}>{valor}</p><p style={ser(compacto?25:34,{fontStyle:"italic",maxWidth:152,lineHeight:1})}>{id==="livros"?"histórias concluídas":"leituras em andamento"}</p></div><div style={{...line(C),flex:1,display:"flex",minHeight:0,paddingTop:10}}><Colecao livros={livros} largura={312} altura={h-(compacto?180:225)}/></div><p style={{...label,margin:"8px 0 0"}}>{d.partes&&d.partes>1?`${d.parte} de ${d.partes} · capa por capa`:"O mês, capa por capa."}</p></>;
  }else if(id==="paginas"){
    const tem=d.paginas!==undefined;
    conteudo=<>{tem?<div><p style={ser(grande(num(d.paginas!),compacto?66:98),{lineHeight:.9})}>{num(d.paginas!)}</p><p style={ser(compacto?30:43,{fontStyle:"italic"})}>páginas{d.paginasConhecidas<d.total?" conhecidas":""}.</p>{d.paginasPorLivro!==undefined?<p style={{...label,margin:"7px 0 0",fontSize:12}}>{num(d.paginasPorLivro)} por livro, em média{d.paginasConhecidas<d.total?` · ${d.paginasConhecidas} de ${d.total} livros`:""}.</p>:null}</div>:null}
    <div style={{marginTop:"auto",...line(B),paddingTop:compacto?8:14}}><p style={ser(compacto?28:37,{fontStyle:"italic"})}>no seu ritmo.</p>{d.calendario?<div aria-label={`${d.dias} dias de leitura estimados`} style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4,marginTop:compacto?8:13}}>{d.calendario.map(x=><div key={x.dia} style={{height:compacto?19:31,display:"grid",placeItems:"center",background:x.leitura?B:"transparent",color:x.leitura?C:B,border:`1px solid ${B}55`,fontSize:compacto?9:11,fontWeight:600}}>{x.dia}</div>)}</div>:null}<div style={{display:"grid",gridTemplateColumns:d.dias!==undefined&&d.foco?"1fr 1fr":"1fr",gap:12,marginTop:compacto?8:16}}>{d.dias!==undefined?<Numero valor={num(d.dias)} rotulo="dias de leitura estimados" cor={B} max={compacto?30:47}/>:null}{d.foco?<Numero valor={horas(d.foco)} rotulo="no modo foco" cor={B} max={compacto?30:47}/>:null}</div></div></>;
  }else if(id==="favorito"||id==="menornota"){
    const grupo=id==="menornota"?(d.menores??[]):d.favoritos; const empate=grupo.length>1; const nt=id==="menornota"?d.menorNota:d.nota;
    conteudo=<><p style={ser(compacto?27:35,{fontStyle:"italic",color:M})}>{id==="menornota"?"Menor nota do mês":empate?"As histórias do mês":"A história do mês"}</p><div style={{position:"relative",flex:1,minHeight:0,display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden"}}><span style={{position:"absolute",width:compacto?230:320,height:compacto?230:320,color:M}}><Estrela className="size-full"/></span><div style={{position:"relative",display:"flex",alignItems:"end",justifyContent:"center",gap:6}}>{livros.length>3?<Colecao livros={livros} largura={300} altura={compacto?190:260}/>:livros.map((l,i)=><Capa key={`${l.id}-${i}`} l={l} largura={empate?(compacto?66:88):(compacto?105:175)} girar={i%2?6:-6}/>)}</div></div>{nt!==undefined?<Estrelas valor={nt} cor={M}/>:null}<p style={ser(grande(empate?`${grupo.length} livros empatados`:grupo[0]?.titulo??"",compacto?29:41),{fontStyle:"italic",lineHeight:1.06,marginTop:10,overflowWrap:"anywhere"})}>{empate?`${grupo.length} livros empatados`:cortar(grupo[0]?.titulo??"",100)}</p>{!empate&&grupo[0]?.autor?<p style={{...label,margin:"6px 0 0"}}>{grupo[0].autor}</p>:null}{empate?<p style={{...label,margin:"6px 0 0"}}>Mesma nota: {nota(nt??0)} de 5.</p>:null}</>;
  }else if(id==="genero"){
    const gs=d.generos.slice(0,4); const resto=d.generos.slice(4).reduce((a,g)=>({nome:"Outros",qtd:a.qtd+g.qtd,parte:a.parte+g.parte}),{nome:"Outros",qtd:0,parte:0});if(resto.qtd)gs.push(resto);
    conteudo=<><p style={ser(compacto?34:47,{fontStyle:"italic",lineHeight:.9})}>{gs.length?"entre gêneros.":"entre autorias."}</p><div style={{display:"flex",flexDirection:"column",gap:compacto?9:18,marginTop:compacto?12:25,flex:1,minHeight:0,justifyContent:"center"}}>{gs.map(g=><div key={g.nome}><div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",gap:8,fontSize:compacto?11:14,fontWeight:700}}><span style={{textTransform:"capitalize",overflowWrap:"anywhere"}}>{g.nome}</span><span style={{flex:"none"}}>{num(g.qtd)} {g.qtd===1?"livro":"livros"}</span></div><div style={{height:compacto?10:17,background:`${B}24`,marginTop:4}}><div style={{height:"100%",width:`${g.parte*100}%`,background:B}}/></div></div>)}</div>{d.autor?<div style={{display:"flex",alignItems:"center",gap:9,background:B,color:C,padding:compacto?8:14,marginTop:10}}>{d.autor.livros.slice(0,2).map((l,i)=><Capa key={`${l.id}-${i}`} l={l} largura={compacto?35:52} sombra={false}/>)}<div style={{minWidth:0,flex:1}}><p style={{...label,fontSize:11,margin:0,color:M}}>Autoria recorrente</p><p style={ser(compacto?18:23,{fontStyle:"italic",marginTop:4,overflowWrap:"anywhere"})}>{cortar(d.autor.nome,55)}</p><p style={{...label,fontSize:11,margin:"4px 0 0"}}>{d.autor.qtd} livros</p></div></div>:null}</>;
  }else{
    conteudo=<><p style={{...label,margin:0}}>Nas margens da sua leitura</p><span aria-hidden style={{fontFamily:serif,fontSize:compacto?110:174,position:"absolute",top:compacto?45:80,right:16,opacity:.16,lineHeight:1}}>“</span><p style={ser(compacto?23:32,{fontStyle:"italic",lineHeight:1.24,position:"relative",margin:"auto 0",overflowWrap:"anywhere"})}>“{t.escrito}”</p><div style={{...line(B),display:"flex",gap:12,paddingTop:12,alignItems:"center"}}>{livros[0]?<Capa l={livros[0]} largura={compacto?44:62} sombra={false}/>:null}<div><p style={{...label,fontSize:11,margin:"0 0 4px"}}>Da sua resenha de</p><p style={ser(compacto?19:24,{lineHeight:1.1})}>{cortar(t.texto??"",80)}</p></div></div></>;
  }
  return <div style={{padding:compacto?"12px 16px 16px":"20px 24px 24px",display:"flex",flexDirection:"column",flex:1,minHeight:0,gap:compacto?7:10}}>{conteudo}</div>;
}

/** A arte única é usada tanto na navegação da retrospectiva como no PNG. */
export const ArteMensal = forwardRef<HTMLDivElement,{t:Tela;formato:Formato;previa?:boolean;animar?:boolean}>(function ArteMensal({t,formato,previa,animar},ref){
  const pal=paletaMensal(t), d=t.mensal!,compacto=formato==="post";
  return <div ref={ref} style={{position:"relative",width:360,height:ALTURA[formato],display:"flex",flexDirection:"column",boxSizing:"border-box",overflow:"hidden",background:pal.fundo,color:pal.texto,fontFamily:sans}} className={animar?"motion-safe:animate-subir":undefined}>
    <div style={{padding:compacto?"16px 16px 8px":"24px 20px 12px",flex:"none"}}><Marca cor={pal.texto} mes={d.mes} ano={d.ano}/>{previa?<p style={{...label,fontSize:10,margin:"4px 0 0"}}>Prévia do mês</p>:null}</div>
    <Conteudo t={t} pal={pal} compacto={compacto}/>
  </div>;
});
