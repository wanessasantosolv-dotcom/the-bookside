"use client";
import {useEffect,useState,useMemo,useId,type CSSProperties} from "react";
import {Titulo as TituloDoApp} from "@/components/ui/Titulo";
import {usePerfil} from "@/lib/perfil-store";
import {diaLocal,ritmoDeLeitura} from "@/lib/ofensiva";
import {useNuvem} from "@/lib/nuvem";
import {supabase} from "@/lib/supabase";
import Link from "next/link";
import {concluidasNoAno} from "@/lib/leituras";
import styles from "@/components/perfil/carteirinha.module.css";
export const pontosEstrela=Array.from({length:14},(_,i)=>{const a=i*Math.PI/7-Math.PI/2,r=i%2===0?29:11;return `${32+Math.cos(a)*r},${32+Math.sin(a)*r}`}).join(" ");
/** cor: a da estrela; fundo: a do cartão */
const niveis=[
 {dias:0,nome:"Adormecida",cor:"#a69ba0",fundo:"#5b4a52"},
 {dias:1,nome:"Primeira luz",cor:"#fff4e4",fundo:"#6b1a30"},
 {dias:30,nome:"Dourada",cor:"#ffd078",fundo:"#75162d"},
 {dias:60,nome:"Quartzo rosa",cor:"#efa6c2",fundo:"#8a3458"},
 {dias:100,nome:"Ametista",cor:"#bca0ff",fundo:"#553383"},
 {dias:150,nome:"Safira",cor:"#85bdff",fundo:"#274a86"},
 {dias:200,nome:"Esmeralda",cor:"#8de2b5",fundo:"#1f5f47"},
 {dias:250,nome:"Rubi",cor:"#ff6b89",fundo:"#8a1430"},
 {dias:300,nome:"Prismática",cor:"#c6b7ff",fundo:"#43378c"},
 {dias:350,nome:"Aurora",cor:"#9fe4c7",fundo:"#1d5f63"},
 {dias:365,nome:"Celestial",cor:"#fff2bf",fundo:"#2b2f63"},
];
type Nivel=typeof niveis[number];
function nivelDe(n:number){return [...niveis].reverse().find(x=>x.dias<=n)??niveis[0]}
/** um céu de noite, com um canto na cor do nível; a estrela em si não muda de cor */
function fundoDaEstrela(n:Nivel){
 return {background:`radial-gradient(75% 60% at 100% 100%, color-mix(in srgb, ${n.fundo} 82%, transparent), transparent 78%), radial-gradient(90% 75% at 50% 26%, #39407c, transparent 78%), linear-gradient(165deg, #262a5a, #181a3d)`,color:"#fbf2e6"} as CSSProperties;
}
/** as estrelinhas do fundo, sempre no mesmo lugar */
function Pontinhos(){return <svg aria-hidden viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full">{Array.from({length:54},(_,i)=><circle key={i} cx={(i*73.13+11)%320} cy={(i*97.79+23)%400} r={i%9===0?1.5:i%4===0?1:.6} fill="#fbf2e6" opacity={.25+i%5*.12}/>)}</svg>}
function useEstrela(){const livros=usePerfil(s=>s.livros);const [agora,setAgora]=useState(()=>new Date());useEffect(()=>{const atualizar=()=>setAgora(new Date());const t=window.setInterval(atualizar,30000);window.addEventListener("focus",atualizar);return()=>{clearInterval(t);window.removeEventListener("focus",atualizar)}},[]);return useMemo(()=>ritmoDeLeitura(livros,agora),[livros,agora]);}
function Estrela({nivel,dias,classe=""}:{nivel:Nivel;dias:number;classe?:string}){
 const id=useId(),intensidade=Math.min(1,Math.max(0,dias/30)),aurora=nivel.dias===350,prisma=nivel.dias===300,celestial=nivel.dias===365;
 return <svg aria-hidden viewBox="0 0 120 120" className={classe} style={{overflow:"visible"}}>
 <defs><radialGradient id={id+"halo"}><stop stopColor={nivel.cor} stopOpacity={.12+intensidade*.65}/><stop offset="1" stopColor={nivel.cor} stopOpacity="0"/></radialGradient><linearGradient id={id+"cor"} x1="0%" y1="0%" x2="100%" y2="100%">{(prisma?["#ffe6a0","#f4a8d4","#c1b1ff","#a1e8ef","#c5f1c3"]:aurora?["#9fe4c7","#b594ef","#e7b6e4"]:["#fff8e9",nivel.cor,nivel.cor]).map((c,i,a)=><stop key={i} offset={i/(a.length-1)} stopColor={c}/>)}</linearGradient></defs>
 {nivel.dias>0&&!aurora?<circle cx="60" cy="60" r="59" fill={`url(#${id}halo)`} className="motion-safe:animate-pulse"/>:null}
 {nivel.dias>0&&!aurora?Array.from({length:Math.round(intensidade*18)},(_,i)=><circle key={i} cx={60+Math.cos(i*2.399)*(37+i%4*5)} cy={60+Math.sin(i*2.399)*(37+i%4*5)} r={i%4===0?1.6:.7} fill={nivel.cor} opacity=".8"/>):null}
 {celestial?<g fill="none" stroke="#ffe6a0" opacity=".7"><circle cx="60" cy="60" r="43"/><circle cx="60" cy="60" r="49" strokeDasharray="1 5"/></g>:null}
 <g transform="translate(28 28)"><polygon points={pontosEstrela} fill={nivel.dias===0?"none":`url(#${id}cor)`} stroke={nivel.cor} strokeWidth="1.2" className={prisma?"bookside-prisma":""} style={{filter:aurora||!nivel.dias?"none":`drop-shadow(0 0 ${2+intensidade*6}px ${nivel.cor})`}}/></g>
 </svg>
}
/** a estrela soma os dias desde o ano em que a conta nasceu e nunca volta para trás: a virada do ano não zera nada */
function usePrimeiroAno(){const criada=useNuvem(s=>s.usuario?.created_at);return criada?.slice(0,4)??"2026"}
const diasDesde=(s:ReturnType<typeof ritmoDeLeitura>,ano:string)=>Object.entries(s.meses).filter(([m])=>m>=ano).flatMap(([,ds])=>ds).sort();
export function EstrelaCalendario(){const s=useEstrela(),n=diasDesde(s,usePrimeiroAno()).length;return <Link href="/numeros?aba=ritmo&visita=1#minha-estrela" className="mt-2 flex min-h-12 items-center gap-3 border-t border-linha px-1 pt-2 text-bordo"><Estrela nivel={nivelDe(n)} dias={s.recentes} classe="size-10 shrink-0"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{diasEm(n)} de leitura</span><span className="block text-xs text-cinza">a sua estrela continua crescendo</span></span><span aria-hidden className="text-xl">›</span></Link>}
function Ceu({dias,mes}:{dias:string[];mes:string}){
 const id=useId(),[selecionado,setSelecionado]=useState<string|null>(null);
 const seed=Number(mes.replace("-",""))||0;
 const pts=dias.map(d=>{const n=Number(d.slice(-2))-1;const a=(n*2.399963+seed*.17),r=24+Math.sqrt((n+1)/31)*112;return {x:160+Math.cos(a)*r,y:105+Math.sin(a)*r*.64,d}});
 return <div><svg role="group" aria-label={`${dias.length} dias de leitura`} viewBox="0 0 320 210" className="mt-2 w-full"><defs><radialGradient id={id}><stop stopColor="#fbf2e6" stopOpacity=".14"/><stop offset="1" stopColor="#fbf2e6" stopOpacity="0"/></radialGradient></defs><ellipse cx="160" cy="105" rx="155" ry="100" fill={`url(#${id})`}/>{Array.from({length:60},(_,i)=><circle key={i} cx={(i*73.13+seed)%320} cy={(i*41.79+seed)%210} r={i%7===0?1:.5} fill="#f7d6b4" opacity={.12+i%5*.06}/>)}<polyline points={pts.map(p=>p.x+","+p.y).join(" ")} fill="none" stroke="#e7ba83" strokeWidth=".75" opacity=".55"/>{pts.map((p,i)=><g key={p.d} role="button" tabIndex={0} aria-label={p.d.split("-").reverse().join("/")} onClick={()=>setSelecionado(p.d)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setSelecionado(p.d)}}} transform={`translate(${p.x} ${p.y})`} className="cursor-pointer"><circle r="14" fill="transparent"/><circle r={i===pts.length-1?12:8} fill="#ffdf99" opacity=".18"/><g transform={`scale(${i===pts.length-1?.34:.24}) translate(-32 -32)`}><polygon points={pontosEstrela} fill="#ffe9b5"/></g></g>)}</svg>{selecionado?<p className="text-center text-[13px] font-semibold" aria-live="polite">você leu em {Number(selecionado.slice(8))} de {new Date(Number(selecionado.slice(0,4)),Number(selecionado.slice(5,7))-1,1).toLocaleDateString("pt-BR",{month:"long"})}</p>:null}</div>
}
const MESES=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const SEMANA=[{n:"seg",d:1},{n:"ter",d:2},{n:"qua",d:3},{n:"qui",d:4},{n:"sex",d:5},{n:"sáb",d:6},{n:"dom",d:0}];
const SEMANA_EXTENSO:Record<number,string>={0:"aos domingos",1:"às segundas",2:"às terças",3:"às quartas",4:"às quintas",5:"às sextas",6:"aos sábados"};
const diasEm=(n:number)=>`${n} ${n===1?"dia":"dias"}`;
const diaDaSemana=(d:string)=>new Date(Number(d.slice(0,4)),Number(d.slice(5,7))-1,Number(d.slice(8,10))).getDay();
const FRASES=["Cada página acende uma luz.","Seu céu está ficando cheio de histórias.","Ler no seu jeito também é brilhar.","Hoje é um bom dia para acender mais uma.","Uma página por vez e a estrela cresce.","Quem lê, nunca está sozinha no escuro.","Seu próximo capítulo já está esperando."];
const fraseDoDia=(total:number,hoje:string)=>{if(!total)return "Sua primeira estrela está esperando por uma página.";const n=Number(hoje.replace(/-/g,""));return FRASES[n%FRASES.length]};
const PERIODOS=[{id:"madrugada",nome:"madrugada",ate:5,txt:"de madrugada"},{id:"manha",nome:"manhã",ate:12,txt:"de manhã"},{id:"tarde",nome:"tarde",ate:18,txt:"à tarde"},{id:"noite",nome:"noite",ate:24,txt:"à noite"}];
const periodoDe=(h:number)=>PERIODOS.find(p=>h<p.ate)!;
function IconeVirar(){return <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12a8 8 0 0 1 13.700-5.600L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.700 5.600L4 15M4 20v-5h5"/></svg>}
function Titulo({children,extra}:{children:string;extra?:React.ReactNode}){return <div className="flex items-baseline justify-between gap-3"><TituloDoApp>{children}</TituloDoApp>{extra}</div>}

function CeuDoMes({meses,mesAtual,estilo}:{meses:Record<string,string[]>;mesAtual:string;estilo:CSSProperties}){
 const lista=useMemo(()=>[...new Set([...Object.keys(meses),mesAtual])].sort(),[meses,mesAtual]);
 // mês que acabou de começar ainda não tem céu: abre no último com estrelas
 const [i,setI]=useState(()=>{for(let k=lista.length-1;k>=0;k--)if(meses[lista[k]]?.length)return k;return lista.length-1});
 const idx=Math.min(i,lista.length-1),mes=lista[idx],dias=meses[mes]??[],anterior=lista[idx-1],qAnt=anterior?(meses[anterior]?.length??0):null;
 const nome=new Date(Number(mes.slice(0,4)),Number(mes.slice(5))-1,1).toLocaleDateString("pt-BR",{month:"long"});
 const seta="grid size-11 place-items-center rounded-full bg-current/10 text-lg disabled:opacity-25";
 let frase="Cada encontro com um livro ilumina o seu céu.";
 if(dias.length&&qAnt!==null&&dias.length>qAnt)frase=`${dias.length-qAnt} ${dias.length-qAnt===1?"estrela a mais":"estrelas a mais"} que em ${new Date(Number(anterior!.slice(0,4)),Number(anterior!.slice(5))-1,1).toLocaleDateString("pt-BR",{month:"long"})}. Esse céu está brilhando.`;
 else if(dias.length)frase=dias.length===1?"Uma estrela já acesa. O resto do céu é seu pra preencher.":"Cada ponto é um dia em que você abriu um livro.";
 return <section aria-label="céu do mês" style={estilo} className="overflow-hidden rounded-3xl p-5">
  <div className="flex items-center justify-between gap-2"><button type="button" aria-label="mês anterior" disabled={idx===0} onClick={()=>setI(idx-1)} className={seta}>‹</button><div className="text-center"><p className="text-[13px]">seu céu em</p><h3 className="!text-[20px] leading-tight !font-semibold tracking-tight !text-inherit">{nome} <span className="text-[15px] font-normal">{mes.slice(0,4)}</span></h3></div><button type="button" aria-label="próximo mês" disabled={idx>=lista.length-1} onClick={()=>setI(idx+1)} className={seta}>›</button></div>
  <p className="mt-1 text-center text-[13px] opacity-85">{dias.length} {dias.length===1?"estrela acesa":"estrelas acesas"}</p>
  {dias.length?<Ceu key={mes} dias={dias} mes={mes}/>:<div className="grid h-[150px] place-items-center text-center text-[13px] opacity-80">um céu esperando a primeira estrela</div>}
  <p className="mx-auto mt-1 max-w-[290px] text-center text-[13px] leading-snug">{frase}</p>
 </section>
}
export function MinhaEstrela({ano:escolhido}:{/** o ano das estatísticas; a estrela soma todos */ ano?:number}){
 const s=useEstrela(),livros=usePerfil(x=>x.livros);
 const desde=usePrimeiroAno(),anoAtual=Number(s.mesAtual.slice(0,4)),ano=escolhido??anoAtual,todosDias=useMemo(()=>diasDesde(s,desde),[s,desde]),total=todosDias.length,nivel=nivelDe(total),proximo=niveis.find(n=>n.dias>total);
 const [virada,setVirada]=useState(false),[celebracao,setCelebracao]=useState<Nivel|null>(null),[conta,setConta]=useState<string|null>(null);
 useEffect(()=>{let ativo=true;supabase?.auth.getSession().then(({data})=>{if(ativo)setConta(data.session?.user.id??null)}).catch(()=>{});return()=>{ativo=false}},[]);
 useEffect(()=>{if(!conta||!nivel.dias)return;try{const chave="bookside-estrela:"+conta;const anterior=Math.max(...[chave,chave+":2026",chave+":2027"].map(c=>Number(localStorage.getItem(c)??0)));if(nivel.dias>anterior){localStorage.setItem(chave,String(nivel.dias));if(!new URLSearchParams(window.location.search).has("visita"))setCelebracao(nivel)}}catch{}},[conta,nivel]);
 // a estrela soma tudo; daqui para baixo, só o ano escolhido
 const chaveAno=String(ano),meses=useMemo(()=>MESES.map((m,k)=>({m,chave:`${ano}-${String(k+1).padStart(2,"0")}`,n:new Date(ano,k+1,0).getDate()})),[ano]);
 const mesesDoAno=useMemo(()=>Object.fromEntries(Object.entries(s.meses).filter(([m])=>m.startsWith(chaveAno))),[s.meses,chaveAno]);
 const diasDoAno=useMemo(()=>Object.values(mesesDoAno).flat().sort(),[mesesDoAno]),marcados=useMemo(()=>new Set(diasDoAno),[diasDoAno]);
 const porSemana=useMemo(()=>{const c=SEMANA.map(x=>({...x,q:0}));for(const d of diasDoAno){const w=diaDaSemana(d);const item=c.find(x=>x.d===w);if(item)item.q++}return c},[diasDoAno]);
 const maxSemana=Math.max(...porSemana.map(x=>x.q),0),lideres=porSemana.filter(x=>x.q===maxSemana);
 const {minutos,horarios,registros}=useMemo(()=>{let minutos=0;const vistos=new Set<string>();for(const l of livros)for(const x of l.sessoes??[]){const t=new Date(x.em);if(!Number.isFinite(t.getTime())||t.getFullYear()!==ano)continue;if(x.minutos>0)minutos+=x.minutos;vistos.add(diaLocal(t)+periodoDe(t.getHours()).id)}const horarios=[...PERIODOS.slice(1),PERIODOS[0]].map(p=>({...p,q:[...vistos].filter(v=>v.endsWith(p.id)).length}));return {minutos,horarios,registros:vistos.size}},[livros,ano]);
 const maxHorario=Math.max(...horarios.map(x=>x.q)),periodo=registros>=3&&maxHorario/registros>=.4?horarios.find(x=>x.q===maxHorario):undefined;
 // com poucos dias ainda não dá para dizer qual é o dia preferido
 const lider=diasDoAno.length>=7&&lideres.length===1?lideres[0]:undefined;
 const concluidos=useMemo(()=>concluidasNoAno(livros,ano).length,[livros,ano]),hoje=s.mesAtual+"-"+String(new Date().getDate()).padStart(2,"0");
 const foco=minutos<60?`${Math.round(minutos)} min`:`${Math.floor(minutos/60)} h${minutos%60>=1?` ${Math.round(minutos%60)}`:""}`;
 const progresso=proximo?Math.max(0,Math.min(100,100*(total-nivel.dias)/(proximo.dias-nivel.dias))):100;
 const falta=proximo?proximo.dias-total:0;
 const estilo=fundoDaEstrela(nivel);
 const face="rounded-3xl";
 return <div id="minha-estrela" className="grid min-w-0 scroll-mt-20 gap-8 lg:grid-cols-2 lg:items-start">
 <style>{`@keyframes booksidePrisma{0%,100%{filter:hue-rotate(0deg)}50%{filter:hue-rotate(95deg)}}@media(prefers-reduced-motion:no-preference){.bookside-prisma{animation:booksidePrisma 9s ease-in-out infinite}}`}</style>
 <div className={styles.cartao} data-virada={virada}>
  <div inert={virada} style={estilo} className={`relative overflow-hidden px-5 pb-6 pt-5 text-center ${face} ${styles.lado} ${styles.frente}`}>
   <button type="button" onClick={()=>setVirada(true)} aria-label="virar o cartão e ver a coleção de estrelas" className="absolute right-3 top-3 z-10 flex h-11 items-center gap-2 rounded-full bg-current/8 px-4 text-[13px] font-semibold"><IconeVirar/>virar</button>
   <Pontinhos/>
   <div className="relative">
   <Estrela nivel={nivel} dias={s.recentes} classe="mx-auto mt-6 size-52 lg:size-60"/>
   <p className="mt-1 font-accent text-[36px] leading-tight italic">{nivel.nome}</p>
   <p className="mt-1 text-[14px]">{diasEm(total)} de leitura{proximo?<>. {falta===1?"falta":"faltam"} <b className="font-semibold">{falta}</b> para {proximo.nome}</>:". você chegou ao brilho mais alto"}</p>
   {proximo?<div className="mx-auto mt-4 h-2 max-w-[280px] overflow-hidden rounded-full bg-current/15"><div className="h-full rounded-full transition-all" style={{background:nivel.cor,width:progresso+"%"}}/></div>:null}
   <p className="font-accent mx-auto mt-4 max-w-[280px] text-[17px] leading-snug italic">{fraseDoDia(total,s.mesAtual+"-"+String(new Date().getDate()))}</p>
   </div>
  </div>
  <div inert={!virada} style={estilo} className={`relative overflow-hidden px-4 pb-5 pt-5 ${face} ${styles.lado} ${styles.verso}`}>
   <div className="flex items-center justify-between gap-3 pl-1"><div><p className="text-[17px] font-semibold">coleção de estrelas</p><p className="text-[13px]">{niveis.filter(n=>n.dias>0&&n.dias<=total).length} de {niveis.length-1} brilhos</p></div>
   <button type="button" onClick={()=>setVirada(false)} aria-label="virar o cartão de volta" className="flex h-11 items-center gap-2 rounded-full bg-current/8 px-4 text-[13px] font-semibold"><IconeVirar/>virar</button></div>
   <div className="mt-4 grid grid-cols-4 gap-x-1 gap-y-3">{niveis.filter(n=>n.dias>0).map(n=>{const ok=n.dias<=total;return <div key={n.dias} className="text-center"><Estrela nivel={ok?n:niveis[0]} dias={ok?20:0} classe="mx-auto size-12"/><p className={`mt-1 text-[11px] leading-tight ${ok?"font-semibold":""}`}>{n.nome}</p><p className="text-[11px] opacity-75">{n.dias===1?"1 dia":n.dias+" dias"}</p></div>})}</div>
  </div>
 </div>
 <div className="grid content-center gap-8 lg:min-h-full">
 {maxSemana>0?<section><h3 className="!text-[20px] leading-snug !font-semibold tracking-tight !text-texto-post">{lider?"você lê mais ":"quando você "}<i className="font-accent text-[22px] font-normal text-bordo">{lider?`${SEMANA_EXTENSO[lider.d]}${periodo?`, ${periodo.txt}`:""}`:"lê"}</i></h3>
  <p className="mt-1 text-[13px] text-cinza">os dias em que você leu em {ano}</p>
  <div className="mt-4 flex justify-between">{porSemana.map(x=>{const topo=x.q===maxSemana,t=topo?48:x.q?20+Math.round(18*x.q/maxSemana):10;return <span key={x.n} role="img" aria-label={`${x.n}: ${diasEm(x.q)}`} className="flex flex-col items-center"><span className="grid h-12 w-10 place-items-center"><svg aria-hidden viewBox="0 0 64 64" width={t} height={t} className="max-w-none"><polygon points={pontosEstrela} fill="#e9b44c" opacity={topo?1:x.q?.6:.3}/></svg></span><b className={`mt-1 text-[17px] leading-none font-semibold tabular-nums ${x.q?"text-texto-post":"text-cinza"}`}>{x.q}</b><span className={`mt-1 text-[12px] ${topo?"font-semibold text-texto-post":"text-cinza"}`}>{x.n}</span></span>})}</div></section>:null}
 {maxSemana>0?<section aria-label="horários"><h3 className="!text-[17px] !font-semibold tracking-tight !text-texto-post">em que horário</h3>
  {registros?<div className="mt-3 grid grid-cols-4 gap-2">{horarios.map(x=><div key={x.id} className={`min-w-0 rounded-[20px] px-2 py-3 text-center ${x.q&&x.q===maxHorario?"bg-[#fbe3a6] text-[#4a0d1c]":"bg-papel text-texto-post [[data-modo=escuro]_&]:bg-white/10"}`}><p className="text-[20px] leading-none font-semibold tabular-nums">{x.q}</p><p className="mt-1.5 text-[12px] tracking-tight">{x.nome}</p></div>)}</div>:null}
  <p className="mt-2 text-[13px] text-cinza">{registros?ano<2027?"só as leituras no modo foco: a hora dos registros começou a ser guardada em 2027.":"vezes em que você registrou a leitura ou usou o modo foco.":"a hora passa a aparecer quando você registrar a próxima leitura."}</p></section>:null}
 <section aria-label={`seus números de ${ano}`} className="flex justify-between gap-3 px-1">
  {[{v:String(diasDoAno.length),r:diasDoAno.length===1?"dia lendo":"dias lendo"},{v:String(concluidos),r:concluidos===1?"livro lido":"livros lidos"},{v:foco,r:"em foco"}].map(x=><div key={x.r} className="min-w-0"><p className="text-[28px] leading-none font-semibold tracking-tight text-texto-post">{x.v}</p><p className="mt-1 text-[13px] text-cinza">{x.r}</p></div>)}
 </section>
 </div>
 <section><Titulo extra={<Link href={`/numeros/calendario?ano=${ano}`} className="flex min-h-11 items-center text-[15px] font-semibold text-[var(--j-acc)]">calendário ›</Link>}>{`seu ${ano} em dias`}</Titulo>
  <p className="mb-3 text-[15px] text-[var(--j-sec)]">cada quadradinho é um dia em que você leu: <b className="text-[var(--j-texto)]">{diasEm(marcados.size)}</b>{ano===anoAtual?" até agora":""}.</p>
  <div role="img" aria-label={`${diasEm(marcados.size)} de leitura em ${ano}`} className="grid gap-[3px]">{meses.map(({m,chave,n})=>{return <div key={chave} className="flex items-center gap-2"><span className={`w-[26px] text-[11px] ${chave===s.mesAtual?"font-semibold text-[var(--j-texto)]":"text-[var(--j-sec)]"}`}>{m}</span><span className="grid min-w-0 flex-1 grid-cols-[repeat(31,minmax(0,1fr))] gap-[2px]">{Array.from({length:31},(_,d)=>{const dia=`${chave}-${String(d+1).padStart(2,"0")}`;return d>=n?<i key={d}/>:<i key={d} className={`aspect-square rounded-[4px] ${marcados.has(dia)?"bg-[var(--j-acc)]":`bg-[var(--j-texto)] ${dia>hoje?"opacity-[.05]":"opacity-[.12]"}`}`}/>})}</span></div>})}</div></section>
 <CeuDoMes key={ano} meses={mesesDoAno} mesAtual={ano===anoAtual?s.mesAtual:`${ano}-12`} estilo={estilo}/>
 {celebracao?<div role="dialog" aria-modal="true" aria-label="nova estrela" className="fixed inset-0 z-[80] grid place-items-center bg-black/60 p-6"><div className="w-full max-w-[340px] rounded-3xl p-6 text-center" style={estilo}><Estrela nivel={celebracao} dias={30} classe="mx-auto size-40"/><p className="mt-2 text-[13px]">um novo brilho no seu céu</p><p className="mt-1 text-[28px] leading-tight font-semibold tracking-tight">{celebracao.nome}</p><p className="mt-2 text-sm">{diasEm(celebracao.dias)} entre páginas. Cada história deixa uma luz.</p><button type="button" autoFocus className="mt-5 min-h-11 rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme" onClick={()=>setCelebracao(null)}>guardar este momento</button></div></div>:null}
 </div>
}
