"use client";
import { useEffect, useRef, useState } from "react";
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
const PALETA_FOCO = ["#F1DFA0", "#D5DD76", "#8297D1", "#ECAABB", "#F1DFA0", "#8297D1", "#D5DD76", "#ECAABB", "#75132C"];
const VINHO = "#75132C", PAPEL = "#F6F0E5";
const estrela = "12,.5 14.73,6.32 20.99,4.83 18.14,10.6 23.21,14.56 16.93,15.93 16.99,22.36 12,18.3 7.01,22.36 7.07,15.93 .79,14.56 5.86,10.6 3.01,4.83 9.27,6.32";

function SeloFoco({ selo, indice }: { selo: ReturnType<typeof resumoFoco>["selos"][number]; indice: number }) {
  const fundo = PALETA_FOCO[indice];
  const tinta = indice === 8 ? PAPEL : VINHO;
  const progresso = Math.min(1, selo.valor / selo.limite);
  const borda = Array.from({ length: 40 }, (_, i) => {
    const r = i % 2 ? 43 : 47;
    const a = i * Math.PI / 20;
    return `${50 + r * Math.sin(a)},${50 - r * Math.cos(a)}`;
  }).join(" ");
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="block size-[74px] shrink-0">
      <polygon points={borda} fill={selo.conquistado ? fundo : "var(--selo-apagado, #E9E6DD)"} stroke={selo.conquistado ? fundo : "#B9B7AD"} strokeWidth="1" strokeDasharray={selo.conquistado ? undefined : "3 2"} />
      <circle cx="50" cy="50" r="37" fill="none" stroke={selo.conquistado ? tinta : "#B9B7AD"} strokeOpacity=".45" strokeDasharray="2 2" />
      {!selo.conquistado && progresso > 0 ? <circle cx="50" cy="50" r="46" fill="none" stroke={VINHO} strokeWidth="2.5" pathLength="100" strokeDasharray={`${progresso * 100} 100`} strokeLinecap="round" transform="rotate(-90 50 50)" /> : null}
      <g opacity={selo.conquistado ? 1 : .45}>
        <polygon points={estrela} fill={selo.conquistado ? tinta : "#8B8279"} transform="translate(44 9) scale(.5)" />
        <circle cx="50" cy="51" r="25" fill={selo.conquistado ? (indice === 8 ? "#ECAABB" : PAPEL) : "#D7D3C9"} />
        <g transform="translate(32 33) scale(1.5)" fill="none" stroke={VINHO} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={selo.icone} /></g>
        <polygon points={estrela} fill={selo.conquistado ? tinta : "#8B8279"} transform="translate(45 77) scale(.42)" />
      </g>
    </svg>
  );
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
      <SeloFoco selo={s} indice={resumo.selos.indexOf(s)} />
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
