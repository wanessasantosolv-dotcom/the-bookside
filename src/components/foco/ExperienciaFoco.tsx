"use client";
import { useEffect, useRef, useState } from "react";
import { Figurinha } from "@/components/conquistas/Figurinha";
import type { LivroSalvo } from "@/lib/perfil-store";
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
  {id:"primeira",nome:"Primeira sessão",limite:1,valor:registros.length,unidade:"sessões"},
  {id:"hora",nome:"Hora reservada",limite:60,valor:total,unidade:"min"},
  {id:"ritual",nome:"Ritual de leitura",limite:7,valor:sequencia,unidade:"dias seguidos"},
  {id:"paginas",nome:"Entre páginas",limite:600,valor:total,unidade:"min"},
  {id:"companhia",nome:"Companhia literária",limite:25,valor:registros.length,unidade:"sessões"},
  {id:"precioso",nome:"Tempo precioso",limite:3000,valor:total,unidade:"min"},
  {id:"habito",nome:"Hábito literário",limite:30,valor:sequencia,unidade:"dias seguidos"},
  {id:"cem",nome:"Cem encontros",limite:100,valor:registros.length,unidade:"sessões"},
  {id:"vida",nome:"Uma vida entre livros",limite:6000,valor:total,unidade:"min"}
 ];
 return {total,hoje:porDia.get(chaveDia(agora))??0,semana:ultimos.reduce((v,d)=>v+d.minutos,0),ultimos,dias:dias.length,sequencia,selos:definicoes.map(s=>({...s,conquistado:s.valor>=s.limite}))};
}
export function SelosFoco({resumo}:{resumo:ReturnType<typeof resumoFoco>}){
 const faixa=useRef<HTMLDivElement>(null);
 const [limites,setLimites]=useState({inicio:true,fim:false});
 useEffect(()=>{
  const el=faixa.current;if(!el)return;
  const atualizar=()=>setLimites({inicio:el.scrollLeft<=2,fim:el.scrollLeft+el.clientWidth>=el.scrollWidth-2});
  atualizar();el.addEventListener("scroll",atualizar,{passive:true});
  const observar=typeof ResizeObserver!=="undefined"?new ResizeObserver(atualizar):null;
  observar?.observe(el);
  return()=>{el.removeEventListener("scroll",atualizar);observar?.disconnect();};
 },[]);
 const navegar=(direcao:number)=>faixa.current?.scrollBy({left:direcao*124});
 const qtd=resumo.selos.filter(s=>s.conquistado).length;
 const fracao=(x:typeof resumo.selos[number])=>x.conquistado?2:Math.min(1,x.valor/x.limite);
 const ordem=[...resumo.selos].sort((a,b)=>fracao(b)-fracao(a));
 const proximo=ordem.find(x=>!x.conquistado&&x.valor>0);
 return (
  <section>
   <div className="flex items-center justify-between gap-2">
    <div className="min-w-0"><h2 className="font-revista text-[21px] leading-tight text-ameixa">selos de foco</h2><p className="mt-1 text-[11px] font-semibold text-bordo">{qtd} de {resumo.selos.length} conquistados</p></div>
    <div className="flex shrink-0 gap-1.5">
     <button type="button" disabled={limites.inicio} onClick={()=>navegar(-1)} aria-label="Selos anteriores" className="grid size-9 place-items-center rounded-full border border-linha text-bordo disabled:opacity-30"><svg aria-hidden className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
     <button type="button" disabled={limites.fim} onClick={()=>navegar(1)} aria-label="Próximos selos" className="grid size-9 place-items-center rounded-full border border-linha text-bordo disabled:opacity-30"><svg aria-hidden className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>
    </div>
   </div>
   {proximo?<p className="mt-1 text-[13px] text-cinza">quase lá: <span className="font-semibold text-bordo">{proximo.nome.toLowerCase()}</span></p>:null}
   <div ref={faixa} tabIndex={0} aria-label="Coleção de selos, deslize para ver todos" className="mt-3 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth pb-2 motion-reduce:scroll-auto">
    {ordem.map(s=>(
     <article key={s.id} className="grid w-28 shrink-0 snap-start grid-rows-[74px_36px_20px_16px_4px] justify-items-center items-center gap-1 text-center">
      <Figurinha id={s.id} colecao="foco" vaga={!s.conquistado} className="size-[74px] shrink-0" />
      <h3 className="flex h-9 items-center justify-center px-1 text-[12px] font-semibold leading-[15px] text-ameixa">{s.nome.toLowerCase()}</h3>
      <p className="flex h-5 items-center text-[10px] leading-tight text-cinza">{s.unidade==="min"?(s.limite>=60?(s.limite/60===1?"1 hora":s.limite/60+" horas"):s.limite+" min"):s.limite===1?s.limite+" "+s.unidade.replace("sessões","sessão").replace("dias seguidos","dia"):s.limite+" "+s.unidade}</p>
      <span className="flex h-4 items-center text-[10px] font-semibold text-bordo">{s.conquistado?"conquistado":s.unidade==="min"&&s.limite>=60?Math.floor(Math.min(s.valor,s.limite)/60)+" h / "+s.limite/60+" h":Math.min(s.valor,s.limite)+" / "+s.limite}</span>
      <div role="progressbar" aria-label={s.nome} aria-valuemin={0} aria-valuemax={s.limite} aria-valuenow={Math.min(s.valor,s.limite)} className="h-1 w-[86px] overflow-hidden rounded-full bg-linha"><div className="h-full rounded-full bg-bordo" style={{width:Math.min(100,s.valor/s.limite*100)+"%"}}/></div>
     </article>
    ))}
   </div>
  </section>
 );
}
