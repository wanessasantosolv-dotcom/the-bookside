"use client";
import { useEffect, useState } from "react";
import css from "./cena.module.css";
import type { LivroSalvo } from "@/lib/perfil-store";
type Estado="preparar"|"lendo"|"pausado"|"concluido";
const fallback:Record<Estado,string>={preparar:"/biblioteca/ouvindo.webp",lendo:"/biblioteca/lendo.webp",pausado:"/biblioteca/ouvindo.webp",concluido:"/biblioteca/ouvindo.webp"};
type Pos={janela:[number,number,number,number];luz:[number,number,number];vapor:[number,number];brilhos:[number,number][]};
type Variante={id:"atual"|"celular"|"desktop";src:(e:Estado)=>string;ar:number;pos?:Pos;cheia:boolean};
// posições em % do desenho; as artes novas ganham as delas quando chegarem (até lá, sem efeitos presos a lugar)
const ATUAL:Variante={id:"atual",src:e=>"/foco/"+e+".webp",ar:746/489,cheia:false,pos:{janela:[0,0,33,52],luz:[20,47,46],vapor:[23,66],brilhos:[[56,18],[67,24],[61,10]]}};
const CELULAR:Variante={id:"celular",src:e=>"/foco/celular/"+e+".webp",ar:1170/2532,cheia:true};
const DESKTOP:Variante={id:"desktop",src:e=>"/foco/desktop/"+e+".webp",ar:2880/1800,cheia:true};
function useVariante(estado:Estado,imersiva:boolean){
 const [v,setV]=useState<Variante>(ATUAL);
 useEffect(()=>{
  const emPe=imersiva&&window.matchMedia("(max-aspect-ratio: 4/5)").matches;
  const alvo=emPe?CELULAR:DESKTOP;let vivo=true;const img=new Image();
  img.onload=()=>{if(vivo)setV(alvo);};img.src=alvo.src(estado);
  return()=>{vivo=false;};
 },[estado,imersiva]);
 return v;
}
function Arte({estado,imersiva,som}:{estado:Estado;imersiva:boolean;som:string}){
 const [falhou,setFalhou]=useState(false);
 const [noite,setNoite]=useState(false);
 const v=useVariante(estado,imersiva),pos=v.pos;
 useEffect(()=>{const ver=()=>{const h=new Date().getHours();setNoite(h>=18||h<6);};ver();const t=setInterval(ver,60000);return()=>clearInterval(t);},[]);
 const acesa=estado!=="preparar";
 const janela=pos?{left:pos.janela[0]+"%",top:pos.janela[1]+"%",width:pos.janela[2]+"%",height:pos.janela[3]+"%"}:undefined;
 return <div aria-hidden className={`${css.palco} ${imersiva?css.imersiva:""} ${v.cheia?css.cheia:""}`}>
  <div className={css.quadro} style={{"--ar":v.ar} as React.CSSProperties}>
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={falhou?fallback[estado]:v.src(estado)} alt="" onError={()=>setFalhou(true)} className={`${css.img} ${estado==="pausado"&&v.id==="atual"?"brightness-[.78]":""}`}/>
   {pos&&noite?<div className={`${css.janela} ${css.noite}`} style={janela}/>:null}
   {pos&&som==="chuva"?<div className={`${css.janela} ${css.chuva}`} style={janela}/>:null}
   {pos&&acesa?<div className={`${css.luz} ${som==="lareira"?css.lareira:""}`} style={{left:pos.luz[0]+"%",top:pos.luz[1]+"%",width:pos.luz[2]+"%"}}/>:null}
   {pos&&(estado==="preparar"||estado==="lendo")?<div className={css.vapor} style={{left:pos.vapor[0]+"%",top:pos.vapor[1]+"%"}}><span/><span/><span/></div>:null}
   {pos&&estado==="concluido"?<>{pos.brilhos.map(([x,y],i)=><span key={i} className={css.brilho} style={{left:x+"%",top:y+"%",animationDelay:i*.8+"s"}}>✦</span>)}</>:null}
  </div>
  {imersiva?<div className={css.escurecer}/>:null}
 </div>;
}
export function CenaFoco({estado,imersiva=false,som="silencio"}:{estado:Estado;imersiva?:boolean;som?:string}){return <Arte key={estado} estado={estado} imersiva={imersiva} som={som}/>;}
export type RegistroFoco={id:string;titulo:string;em:string;minutos:number;paginas?:number};
export function historicoFoco(livros:LivroSalvo[]):RegistroFoco[]{return livros.flatMap(l=>(l.sessoes??[]).filter(s=>Number.isFinite(s.minutos)&&s.minutos>=1&&Number.isFinite(Date.parse(s.em))).map(s=>({...s,id:l.id,titulo:l.titulo}))).sort((a,b)=>b.em.localeCompare(a.em));}
const chaveDia=(d:Date)=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const diasUTC=(s:string)=>Date.parse(s+"T00:00:00Z")/86400000;
export function resumoFoco(registros:RegistroFoco[],agora=new Date()){
 const porDia=new Map<string,number>();
 for(const r of registros){const chave=chaveDia(new Date(r.em));porDia.set(chave,(porDia.get(chave)??0)+r.minutos);}
 const dias=[...porDia.keys()].sort();let corrente=0,sequencia=0,anterior=-Infinity;
 for(const d of dias){const n=diasUTC(d);corrente=n===anterior+1?corrente+1:1;sequencia=Math.max(sequencia,corrente);anterior=n;}
 const ultimos=Array.from({length:7},(_,i)=>{const d=new Date(agora);d.setDate(d.getDate()-6+i);const chave=chaveDia(d);return {chave,dia:d.toLocaleDateString("pt-BR",{weekday:"short"}).replace(".",""),minutos:porDia.get(chave)??0};});
 const total=registros.reduce((v,r)=>v+r.minutos,0);
 const definicoes=[
  {id:"primeira",nome:"Primeira sessão",limite:1,valor:registros.length,unidade:"sessões",cor:"#692536",icone:"M3 5c3-1 6 0 9 2 3-2 6-3 9-2v13c-3-1-6 0-9 2-3-2-6-3-9-2zM12 7v13"},
  {id:"hora",nome:"Hora reservada",limite:60,valor:total,unidade:"min",cor:"#59634F",icone:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l4 2"},
  {id:"ritual",nome:"Ritual de leitura",limite:7,valor:sequencia,unidade:"dias seguidos",cor:"#667BB3",icone:"M4 5h16v15H4zM8 3v4m8-4v4M4 10h16M8 15l3 3 5-6"},
  {id:"paginas",nome:"Entre páginas",limite:600,valor:total,unidade:"min",cor:"#A95E45",icone:"M3 5h18v4H3zM5 10h15v4H5zM3 15h18v4H3z"},
  {id:"companhia",nome:"Companhia literária",limite:25,valor:registros.length,unidade:"sessões",cor:"#A16C7D",icone:"M4 9h13v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM17 10h2a3 3 0 0 1 0 6h-2M8 3v3m4-3v3"},
  {id:"precioso",nome:"Tempo precioso",limite:3000,valor:total,unidade:"min",cor:"#8C762E",icone:"M6 3h12M6 21h12M7 3c0 5 1 7 5 9-4 2-5 4-5 9M17 3c0 5-1 7-5 9 4 2 5 4 5 9"},
  {id:"habito",nome:"Hábito literário",limite:30,valor:sequencia,unidade:"dias seguidos",cor:"#59634F",icone:"M4 5h16v15H4zM8 3v4m8-4v4M4 10h16M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1"},
  {id:"cem",nome:"Cem encontros",limite:100,valor:registros.length,unidade:"sessões",cor:"#692536",icone:"M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"},
  {id:"vida",nome:"Uma vida entre livros",limite:6000,valor:total,unidade:"min",cor:"#667BB3",icone:"M16 3a9 9 0 1 0 5 14A9 9 0 0 1 16 3zM20 3v5m-2.5-2.5h5"}
 ];
 return {total,hoje:porDia.get(chaveDia(agora))??0,semana:ultimos.reduce((v,d)=>v+d.minutos,0),ultimos,dias:dias.length,sequencia,selos:definicoes.map(s=>({...s,conquistado:s.valor>=s.limite}))};
}
export function SelosFoco({resumo}:{resumo:ReturnType<typeof resumoFoco>}){
 const qtd=resumo.selos.filter(s=>s.conquistado).length;
 return <section className="rounded-2xl bg-creme-quente p-4 sm:p-6"><div className="mb-5"><h2 className="font-revista text-3xl text-bordo">Selos do foco</h2><p className="mt-1 text-sm text-cinza">{qtd} de {resumo.selos.length} conquistados · seu tempo de leitura, uma sessão de cada vez.</p></div><div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-6">{resumo.selos.map(s=><article key={s.id} className="flex min-w-0 flex-col items-center gap-2 text-center"><div className="relative grid aspect-square w-full max-w-[120px] place-items-center rounded-lg border-[5px] border-dotted border-[#F6F0E5] p-2 shadow-sm" style={{background:s.cor,filter:s.conquistado?"none":"grayscale(1)",opacity:s.conquistado?1:.55}}><div className="absolute inset-2 rounded border border-[#F6F0E5]/65"/><span className="absolute top-3 text-xs text-[#F6F0E5]">✦</span><svg viewBox="0 0 24 24" className="size-11 text-[#F6F0E5]" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={s.icone}/></svg><span className="absolute bottom-3 text-[8px] tracking-widest text-[#F6F0E5]">BOOKSIDE</span></div><h3 className="text-sm font-semibold text-ameixa">{s.nome}</h3><p className="text-xs text-cinza">{s.unidade==="min"?(s.limite>=60?(s.limite/60===1?"1 hora":s.limite/60+" horas"):s.limite+" min"):s.limite===1?s.limite+" "+s.unidade.replace("sessões","sessão").replace("dias seguidos","dia"):s.limite+" "+s.unidade}</p><span className="text-[11px] font-semibold text-bordo">{s.conquistado?"Conquistado":s.unidade==="min"&&s.limite>=60?Math.floor(Math.min(s.valor,s.limite)/60)+" h / "+s.limite/60+" h":Math.min(s.valor,s.limite)+" / "+s.limite}</span><div role="progressbar" aria-label={s.nome} aria-valuemin={0} aria-valuemax={s.limite} aria-valuenow={Math.min(s.valor,s.limite)} className="h-1 w-full max-w-[120px] overflow-hidden rounded-full bg-linha"><div className="h-full rounded-full bg-bordo" style={{width:Math.min(100,s.valor/s.limite*100)+"%"}}/></div></article>)}</div><p className="mt-6 text-xs text-cinza">Selos calculados a partir das sessões salvas. Sequências usam dias consecutivos, inclusive os de sessões antigas.</p></section>;
}
