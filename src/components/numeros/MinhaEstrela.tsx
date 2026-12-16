"use client";
import {useEffect,useState,useMemo,useId} from "react";
import {usePerfil} from "@/lib/perfil-store";
import {ritmoDeLeitura} from "@/lib/ofensiva";
import {supabase} from "@/lib/supabase";
import Link from "next/link";
import {concluidasNoAno} from "@/lib/leituras";
import styles from "@/components/perfil/carteirinha.module.css";
const pontos=Array.from({length:14},(_,i)=>{const a=i*Math.PI/7-Math.PI/2,r=i%2===0?29:11;return `${32+Math.cos(a)*r},${32+Math.sin(a)*r}`}).join(" ");
const niveis=[
 {dias:0,nome:"Adormecida",cor:"#a69ba0"},
 {dias:1,nome:"Primeira luz",cor:"#fff4e4"},
 {dias:30,nome:"Dourada",cor:"#ffd078"},
 {dias:60,nome:"Quartzo rosa",cor:"#efa6c2"},
 {dias:100,nome:"Ametista",cor:"#bca0ff"},
 {dias:150,nome:"Safira",cor:"#85bdff"},
 {dias:200,nome:"Esmeralda",cor:"#8de2b5"},
 {dias:250,nome:"Rubi",cor:"#ff6b89"},
 {dias:300,nome:"Prismática",cor:"#c6b7ff"},
 {dias:350,nome:"Aurora",cor:"#9fe4c7"},
 {dias:365,nome:"Celestial",cor:"#fff2bf"},
];
type Nivel=typeof niveis[number];
function nivelDe(n:number){return [...niveis].reverse().find(x=>x.dias<=n)??niveis[0]}
function useEstrela(){const livros=usePerfil(s=>s.livros);const [agora,setAgora]=useState(()=>new Date());useEffect(()=>{const atualizar=()=>setAgora(new Date());const t=window.setInterval(atualizar,30000);window.addEventListener("focus",atualizar);return()=>{clearInterval(t);window.removeEventListener("focus",atualizar)}},[]);return useMemo(()=>ritmoDeLeitura(livros,agora),[livros,agora]);}
function Estrela({nivel,dias,classe=""}:{nivel:Nivel;dias:number;classe?:string}){
 const id=useId(),intensidade=Math.min(1,Math.max(0,dias/30)),aurora=nivel.dias===350,prisma=nivel.dias===300,celestial=nivel.dias===365;
 return <svg aria-hidden viewBox="0 0 120 120" className={classe} style={{overflow:"visible"}}>
 <defs><radialGradient id={id+"halo"}><stop stopColor={nivel.cor} stopOpacity={.12+intensidade*.65}/><stop offset="1" stopColor={nivel.cor} stopOpacity="0"/></radialGradient><linearGradient id={id+"cor"} x1="0%" y1="0%" x2="100%" y2="100%">{(prisma?["#ffe6a0","#f4a8d4","#c1b1ff","#a1e8ef","#c5f1c3"]:aurora?["#9fe4c7","#b594ef","#e7b6e4"]:["#fff8e9",nivel.cor,nivel.cor]).map((c,i,a)=><stop key={i} offset={i/(a.length-1)} stopColor={c}/>)}</linearGradient></defs>
 {nivel.dias>0&&!aurora?<circle cx="60" cy="60" r="59" fill={`url(#${id}halo)`} className="motion-safe:animate-pulse"/>:null}
 {nivel.dias>0&&!aurora?Array.from({length:Math.round(intensidade*18)},(_,i)=><circle key={i} cx={60+Math.cos(i*2.399)*(37+i%4*5)} cy={60+Math.sin(i*2.399)*(37+i%4*5)} r={i%4===0?1.6:.7} fill={nivel.cor} opacity=".8"/>):null}
 {celestial?<g fill="none" stroke="#ffe6a0" opacity=".7"><circle cx="60" cy="60" r="43"/><circle cx="60" cy="60" r="49" strokeDasharray="1 5"/></g>:null}
 <g transform="translate(28 28)"><polygon points={pontos} fill={nivel.dias===0?"none":`url(#${id}cor)`} stroke={nivel.cor} strokeWidth="1.2" className={prisma?"bookside-prisma":""} style={{filter:aurora||!nivel.dias?"none":`drop-shadow(0 0 ${2+intensidade*6}px ${nivel.cor})`}}/></g>
 </svg>
}
const anual=(s:ReturnType<typeof ritmoDeLeitura>,ano:string)=>Object.entries(s.meses).filter(([m])=>m.startsWith(ano+"-")).reduce((n,[,ds])=>n+ds.length,0);
export function EstrelaCalendario(){const s=useEstrela(),n=s.meses[s.mesAtual]?.length??0;return <Link href="/numeros#minha-estrela" className="mt-2 flex min-h-12 items-center gap-2.5 border-t border-linha px-1 pt-2 text-bordo"><Estrela nivel={nivelDe(anual(s,s.mesAtual.slice(0,4)))} dias={s.recentes} classe="size-10 shrink-0"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{n} {n===1?"dia":"dias"} entre páginas</span><span className="block text-xs text-cinza">seu ritmo de leitura neste mês</span></span><span aria-hidden className="text-xl">›</span></Link>}
function Ceu({dias,mes}:{dias:string[];mes:string}){
 const id=useId(),[selecionado,setSelecionado]=useState<string|null>(null);
 const seed=Number(mes.replace("-",""))||0;
 const pts=dias.map(d=>{const n=Number(d.slice(-2))-1;const a=(n*2.399963+seed*.17),r=24+Math.sqrt((n+1)/31)*112;return {x:160+Math.cos(a)*r,y:105+Math.sin(a)*r*.64,d}});
 return <div><svg role="group" aria-label={`${dias.length} dias de leitura`} viewBox="0 0 320 210" className="mt-2 w-full"><defs><radialGradient id={id}><stop stopColor="#a75366" stopOpacity=".35"/><stop offset="1" stopColor="#591020" stopOpacity="0"/></radialGradient></defs><ellipse cx="160" cy="105" rx="155" ry="100" fill={`url(#${id})`}/>{Array.from({length:60},(_,i)=><circle key={i} cx={(i*73.13+seed)%320} cy={(i*41.79+seed)%210} r={i%7===0?1:.5} fill="#f7d6b4" opacity={.12+i%5*.06}/>)}<polyline points={pts.map(p=>p.x+","+p.y).join(" ")} fill="none" stroke="#e7ba83" strokeWidth=".75" opacity=".55"/>{pts.map((p,i)=><g key={p.d} role="button" tabIndex={0} aria-label={p.d.split("-").reverse().join("/")} onClick={()=>setSelecionado(p.d)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setSelecionado(p.d)}}} transform={`translate(${p.x} ${p.y})`} className="cursor-pointer"><circle r="11" fill="transparent"/><circle r={i===pts.length-1?8:5} fill="#ffdf99" opacity=".16"/><g transform={`scale(${i===pts.length-1?.23:.15}) translate(-32 -32)`}><polygon points={pontos} fill="#ffe9b5"/></g></g>)}</svg>{selecionado?<p className="text-center text-xs" aria-live="polite">Leitura registrada em {selecionado.split("-").reverse().join("/")}</p>:null}</div>
}
const nomeMes=(m:string)=>new Date(Number(m.slice(0,4)),Number(m.slice(5))-1,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
const MESES=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const SEMANA=[{n:"seg",d:1},{n:"ter",d:2},{n:"qua",d:3},{n:"qui",d:4},{n:"sex",d:5},{n:"sáb",d:6},{n:"dom",d:0}];
const SEMANA_EXTENSO:Record<number,string>={0:"domingos",1:"segundas",2:"terças",3:"quartas",4:"quintas",5:"sextas",6:"sábados"};
const diasEm=(n:number)=>`${n} ${n===1?"dia":"dias"}`;
const diaDaSemana=(d:string)=>new Date(Number(d.slice(0,4)),Number(d.slice(5,7))-1,Number(d.slice(8,10))).getDay();
function IconeVirar(){return <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12a8 8 0 0 1 13.700-5.600L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.700 5.600L4 15M4 20v-5h5"/></svg>}
function Titulo({children,extra}:{children:React.ReactNode;extra?:React.ReactNode}){return <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold text-[var(--j-acc)]">{children}</h2>{extra}</div>}

export function MinhaEstrela(){
 const s=useEstrela(),livros=usePerfil(x=>x.livros);
 const ano=s.mesAtual.slice(0,4),total=anual(s,ano),nivel=nivelDe(total),proximo=niveis.find(n=>n.dias>total);
 const dias=s.meses[s.mesAtual]??[],anteriores=Object.keys(s.meses).filter(m=>m!==s.mesAtual).sort().reverse();
 const [virada,setVirada]=useState(false),[celebracao,setCelebracao]=useState<Nivel|null>(null),[conta,setConta]=useState<string|null>(null);
 useEffect(()=>{let ativo=true;supabase?.auth.getSession().then(({data})=>{if(ativo)setConta(data.session?.user.id??null)}).catch(()=>{});return()=>{ativo=false}},[]);
 useEffect(()=>{if(!conta||!nivel.dias)return;try{const chave="bookside-estrela:"+conta+":"+ano;const anterior=Number(localStorage.getItem(chave)??0);if(nivel.dias>anterior){localStorage.setItem(chave,String(nivel.dias));setCelebracao(nivel)}}catch{}},[conta,ano,nivel]);
 const diasDoAno=useMemo(()=>Object.entries(s.meses).filter(([m])=>m.startsWith(ano+"-")).flatMap(([,d])=>d),[s.meses,ano]);
 const marcados=useMemo(()=>new Set(diasDoAno),[diasDoAno]);
 const porSemana=useMemo(()=>{const c=SEMANA.map(x=>({...x,q:0}));for(const d of diasDoAno){const w=diaDaSemana(d);const item=c.find(x=>x.d===w);if(item)item.q++}return c},[diasDoAno]);
 const maxSemana=Math.max(...porSemana.map(x=>x.q),0),lider=porSemana.find(x=>x.q===maxSemana);
 const horas=useMemo(()=>{let min=0;for(const l of livros)for(const x of l.sessoes??[])if(x.em?.startsWith(ano)&&x.minutos>0)min+=x.minutos;return Math.round(min/60)},[livros,ano]);
 const concluidos=useMemo(()=>concluidasNoAno(livros,Number(ano)).length,[livros,ano]);
 const progresso=proximo?Math.max(0,Math.min(100,100*(total-nivel.dias)/(proximo.dias-nivel.dias))):100;
 const falta=proximo?proximo.dias-total:0;
 const face="rounded-[28px] bg-[#591020] text-[#FEE8D6]";
 return <div id="minha-estrela" className="grid min-w-0 scroll-mt-20 gap-7">
 <style>{`@keyframes booksidePrisma{0%,100%{filter:hue-rotate(0deg)}50%{filter:hue-rotate(95deg)}}@media(prefers-reduced-motion:no-preference){.bookside-prisma{animation:booksidePrisma 9s ease-in-out infinite}}`}</style>
 <div className={styles.cartao} data-virada={virada}>
  <div inert={virada} className={`relative overflow-hidden px-5 pb-6 pt-5 text-center ${face} ${styles.lado} ${styles.frente}`}>
   <button type="button" onClick={()=>setVirada(true)} aria-label="virar o cartão e ver a coleção de estrelas" className="absolute right-3 top-3 z-10 flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-[13px] font-semibold"><IconeVirar/>virar</button>
   <Estrela nivel={nivel} dias={s.recentes} classe="mx-auto mt-3 size-44"/>
   <p className="mt-1 text-[13px] font-semibold text-[#f1dfa0]">sua estrela em {ano}</p>
   <p className="mt-1 font-revista text-[40px] leading-[1.05] tracking-[-.02em]" style={{color:nivel.cor}}>{nivel.nome}</p>
   <p className="mt-2 text-[15px]"><b>{diasEm(total)}</b> entre páginas neste ano</p>
   {proximo?<><div className="mx-2 mt-5 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full transition-all" style={{background:nivel.cor,width:progresso+"%"}}/></div>
   <p className="mt-2.5 text-[13px] opacity-90">faltam {diasEm(falta)} para <b style={{color:proximo.cor}}>{proximo.nome}</b> · sem pressa, os dias não vencem</p></>:<p className="mt-4 text-[13px] opacity-90">você chegou ao brilho mais alto do ano</p>}
  </div>
  <div inert={!virada} className={`relative overflow-hidden px-4 pb-5 pt-5 ${face} ${styles.lado} ${styles.verso}`}>
   <div className="flex items-center justify-between gap-3 pl-1"><div><p className="text-[13px] font-semibold text-[#f1dfa0]">coleção de estrelas</p><p className="text-[13px] opacity-85">{niveis.filter(n=>n.dias>0&&n.dias<=total).length} de {niveis.length-1} brilhos</p></div>
   <button type="button" onClick={()=>setVirada(false)} aria-label="virar o cartão de volta" className="flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-[13px] font-semibold"><IconeVirar/>virar</button></div>
   <div className="mt-4 grid grid-cols-4 gap-x-1 gap-y-3">{niveis.filter(n=>n.dias>0).map(n=>{const ok=n.dias<=total;return <div key={n.dias} className="text-center"><Estrela nivel={ok?n:niveis[0]} dias={ok?20:0} classe="mx-auto size-12"/><p className="mt-1 text-[11px] leading-tight" style={{color:ok?n.cor:"#d6b7bc"}}>{n.nome}</p><p className="text-[10px] opacity-75">{n.dias===1?"1 dia":n.dias+" dias"}</p></div>})}</div>
  </div>
 </div>
 <section aria-label="números do ano" className="-mt-2 flex border-b border-[var(--j-linha)] pb-4 text-center">
  {[{v:String(dias.length),r:"dias neste mês"},{v:String(concluidos),r:concluidos===1?"livro lido no ano":"livros lidos no ano"},{v:horas+" h",r:"em foco no ano"}].map((x,i)=><div key={x.r} className={`min-w-0 flex-1 px-1 ${i?"border-l border-[var(--j-linha)]":""}`}><p className="font-revista text-[28px] leading-none text-[var(--j-acc)]">{x.v}</p><p className="mt-1 text-[12px] text-[var(--j-sec)]">{x.r}</p></div>)}
 </section>
 {maxSemana>0?<section><Titulo>quando você lê</Titulo><p className="mb-4 mt-1 text-[14px] text-[var(--j-sec)]">Você lê mais nas <b className="text-[var(--j-texto)]">{SEMANA_EXTENSO[lider!.d]}</b>.</p>
  <div className="flex h-[112px] items-end gap-2">{porSemana.map(x=><span key={x.n} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"><span className="w-full rounded-lg bg-[var(--j-acc)]" style={{height:Math.max(4,Math.round(80*x.q/maxSemana))+"px",opacity:x.q===maxSemana?1:.45}}/><span className="text-[12px] text-[var(--j-sec)]">{x.n}</span></span>)}</div></section>:null}
 <section><Titulo extra={<Link href={`/numeros/calendario?ano=${ano}`} className="flex min-h-11 items-center text-[14px] font-semibold text-[var(--j-acc)]">calendário ›</Link>}>seu ano em dias</Titulo>
  <p className="mb-3 text-[14px] text-[var(--j-sec)]">Cada quadradinho é um dia em que você leu: <b className="text-[var(--j-texto)]">{diasEm(total)}</b> em {ano}.</p>
  <div role="img" aria-label={`${diasEm(total)} de leitura em ${ano}`} className="grid gap-[3px]">{MESES.map((m,i)=>{const n=new Date(Number(ano),i+1,0).getDate();return <div key={m} className="flex items-center gap-1.5"><span className="w-[26px] text-[11px] text-[var(--j-sec)]">{m}</span><span className="grid min-w-0 flex-1 grid-cols-[repeat(31,minmax(0,1fr))] gap-[2px]">{Array.from({length:31},(_,d)=>d>=n?<i key={d}/>:<i key={d} className={`aspect-square rounded-[2px] ${marcados.has(`${ano}-${String(i+1).padStart(2,"0")}-${String(d+1).padStart(2,"0")}`)?"bg-[var(--j-acc)]":"bg-[var(--j-texto)] opacity-[.1]"}`}/>)}</span></div>})}</div></section>
 <section className="rounded-[20px] bg-[#591020] p-4 text-[#FEE8D6]"><div className="flex justify-between gap-2"><h3 className="font-revista text-lg">meu céu de {nomeMes(s.mesAtual)}</h3><span className="text-xs">{diasEm(dias.length)}</span></div>{dias.length?<Ceu dias={dias} mes={s.mesAtual}/>:<p className="mt-3 text-xs">Cada encontro com um livro ilumina seu céu.</p>}
  {anteriores.length?<details className="mt-3 border-t border-[#FEE8D6]/25 pt-3"><summary className="cursor-pointer text-sm">constelações anteriores</summary><div className="mt-3 space-y-4">{anteriores.map(m=><div key={m}><div className="flex justify-between text-xs"><span>{nomeMes(m)}</span><span>{diasEm(s.meses[m].length)}</span></div><Ceu dias={s.meses[m]} mes={m}/></div>)}</div></details>:null}</section>
 {celebracao?<div role="dialog" aria-modal="true" aria-label="nova estrela" className="fixed inset-0 z-[80] grid place-items-center bg-black/60 p-6"><div className="w-full max-w-[340px] rounded-[28px] bg-[#591020] p-6 text-center text-[#FEE8D6]"><Estrela nivel={celebracao} dias={30} classe="mx-auto size-40"/><p className="mt-2 text-[13px] font-semibold text-[#f1dfa0]">um novo brilho no seu céu</p><p className="mt-1 font-revista text-[34px] leading-tight" style={{color:celebracao.cor}}>{celebracao.nome}</p><p className="mt-2 text-sm">{diasEm(celebracao.dias)} entre páginas. Cada história deixa uma luz.</p><button type="button" autoFocus className="mt-5 min-h-11 rounded-full bg-[#f1dfa0] px-6 text-sm font-semibold text-[#591020]" onClick={()=>setCelebracao(null)}>guardar este momento</button></div></div>:null}
 </div>
}
