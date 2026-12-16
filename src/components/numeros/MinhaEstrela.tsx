"use client";
import {useEffect,useState,useMemo,useId} from "react";
import {usePerfil} from "@/lib/perfil-store";
import {ritmoDeLeitura} from "@/lib/ofensiva";
import {supabase} from "@/lib/supabase";
import Link from "next/link";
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
export function MinhaEstrela(){
 const s=useEstrela(),ano=s.mesAtual.slice(0,4),total=anual(s,ano),nivel=nivelDe(total),proximo=niveis.find(n=>n.dias>total),dias=s.meses[s.mesAtual]??[],anteriores=Object.keys(s.meses).filter(m=>m!==s.mesAtual).sort().reverse();
 const [celebracao,setCelebracao]=useState<Nivel|null>(null),[conta,setConta]=useState<string|null>(null);
 useEffect(()=>{let ativo=true;supabase?.auth.getSession().then(({data})=>{if(ativo)setConta(data.session?.user.id??null)}).catch(()=>{});return()=>{ativo=false}},[]);
 useEffect(()=>{if(!conta||!nivel.dias)return;try{const chave="bookside-estrela:"+conta+":"+ano;const anterior=Number(localStorage.getItem(chave)??0);if(nivel.dias>anterior){localStorage.setItem(chave,String(nivel.dias));setCelebracao(nivel)}}catch{}},[conta,ano,nivel]);
 return <section id="minha-estrela" className="scroll-mt-20 rounded-[20px] bg-[#591020] p-4 text-[#FEE8D6] lg:p-6">
 <style>{`@keyframes booksidePrisma{0%,100%{filter:hue-rotate(0deg)}50%{filter:hue-rotate(95deg)}}@media(prefers-reduced-motion:no-preference){.bookside-prisma{animation:booksidePrisma 9s ease-in-out infinite}}`}</style>
 <div className="flex items-center gap-3"><Estrela nivel={nivel} dias={s.recentes} classe="size-24 shrink-0"/><div className="min-w-0"><h2 className="text-sm font-semibold">minha estrela · {ano}</h2><p className="font-revista text-2xl" style={{color:nivel.cor}}>{nivel.nome}</p><p className="text-sm">{total} dias entre páginas neste ano</p><p className="text-xs opacity-80">{s.recentes} dias nos últimos 30 dias · no seu tempo</p></div></div>
 {proximo?<div className="mt-3"><div className="h-1 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full transition-all" style={{background:nivel.cor,width:Math.max(0,Math.min(100,100*(total-nivel.dias)/(proximo.dias-nivel.dias)))+"%"}}/></div><p className="mt-2 text-xs opacity-85">Próxima transformação: {proximo.nome} · {proximo.dias} dias</p></div>:null}
 {celebracao?<div role="status" className="mt-4 rounded-xl border border-white/20 bg-[#490e20] p-4 text-center"><Estrela nivel={celebracao} dias={30} classe="mx-auto size-28"/><p className="text-xs uppercase tracking-widest">Um novo brilho no seu céu</p><p className="mt-2 font-revista text-2xl" style={{color:celebracao.cor}}>{celebracao.nome}</p><p className="mt-1 text-sm">{celebracao.dias} dias entre páginas. Cada história deixa uma luz.</p><button type="button" className="mt-3 rounded-lg border border-white/30 px-4 py-2 text-sm" onClick={()=>setCelebracao(null)}>Guardar este momento</button></div>:null}
 <div className="mt-5 border-t border-[#FEE8D6]/25 pt-4"><div className="flex justify-between gap-2"><h3 className="font-revista text-lg">meu céu de {nomeMes(s.mesAtual)}</h3><span className="text-xs">{dias.length} dias</span></div>{dias.length?<Ceu dias={dias} mes={s.mesAtual}/>:<p className="mt-3 text-xs">Cada encontro com um livro ilumina seu céu.</p>}</div>
 <details className="mt-4 border-t border-[#FEE8D6]/25 pt-3"><summary className="cursor-pointer text-sm">coleção de estrelas</summary><div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">{niveis.map(n=><div key={n.dias} className="text-center"><Estrela nivel={n.dias<=total?n:niveis[0]} dias={n.dias<=total?20:0} classe="mx-auto size-16"/><p className="text-xs" style={{color:n.dias<=total?n.cor:"#d6b7bc"}}>{n.nome}</p><p className="text-[10px] opacity-80">{n.dias} dias{n.dias>total?" · a descobrir":""}</p></div>)}</div></details>
 {anteriores.length?<details className="mt-4 border-t border-[#FEE8D6]/25 pt-3"><summary className="cursor-pointer text-sm">constelações anteriores</summary><div className="mt-3 space-y-4">{anteriores.map(m=><div key={m}><div className="flex justify-between text-xs"><span>{nomeMes(m)}</span><span>{s.meses[m].length} dias</span></div><Ceu dias={s.meses[m]} mes={m}/></div>)}</div></details>:null}
 <p className="mt-3 text-xs text-[#FEE8D6]/85">Uma história de cada vez.</p></section>
}
