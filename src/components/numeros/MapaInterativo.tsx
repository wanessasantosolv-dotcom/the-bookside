"use client";
import { useRef, useState, type PointerEvent } from "react";
import mapa from "@/components/retrospectiva/mapa-mundi.json";
import { bandeira } from "@/lib/destaques-leitura";

type Lugar = { nome: string; codigo?: string; qtd: number };
const inicial = { z: 1, x: 0, y: 0 };
const limitar = (v: typeof inicial) => ({ z: v.z, x: Math.min(0, Math.max(mapa.w * (1-v.z), v.x)), y: Math.min(0, Math.max(mapa.h * (1-v.z), v.y)) });
// A maior parte de cada silhueta, sem considerar ilhas distantes.
function centro(d: string) {
  const caixas = d.split("M").filter(Boolean).map(p => {
    const nums = p.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    const xs = nums.filter((_,i)=>i%2===0), ys = nums.filter((_,i)=>i%2===1);
    const a=Math.min(...xs), b=Math.max(...xs), c=Math.min(...ys), e=Math.max(...ys);
    return {x:(a+b)/2,y:(c+e)/2,area:(b-a)*(e-c)};
  }).filter(p=>Number.isFinite(p.area));
  return caixas.sort((a,b)=>b.area-a.area)[0];
}
const pontos = new Map(mapa.paises.map(p=>[p.c, centro(p.d)]));
export function MapaInterativo({ paises, selecionado, selecionar, cor = "currentColor", fundo = "var(--color-creme)", destaque = "var(--acento, #711427)", limpo = false }: {
  paises: Lugar[]; selecionado?: string; selecionar: (pais: Lugar) => void; cor?: string; fundo?: string; destaque?: string;
  /** solto no cartão: sem moldura, botões nem bandeiras; aproxima com os dedos ou com dois cliques */
  limpo?: boolean;
}) {
  const [v,setV] = useState(inicial);
  const atual = useRef(v); atual.current=v;
  const dedos=useRef(new Map<number,{x:number;y:number}>());
  const moveu=useRef(false);
  const svg=useRef<SVGSVGElement>(null);
  const mudar=(novo:typeof inicial)=>{atual.current=limitar(novo);setV(atual.current);};
  function zoom(z:number,x=mapa.w/2,y=mapa.h/2) {
    const a=atual.current, k=Math.min(5,Math.max(1,z))/a.z;
    mudar({z:a.z*k,x:x-(x-a.x)*k,y:y-(y-a.y)*k});
  }
  function ponto(e: PointerEvent) {
    const r=svg.current!.getBoundingClientRect();
    return {x:(e.clientX-r.left)*mapa.w/r.width,y:(e.clientY-r.top)*mapa.h/r.height};
  }
  function mover(e:PointerEvent<SVGSVGElement>) {
    if(!dedos.current.has(e.pointerId))return;
    const antes=[...dedos.current.values()], velho=dedos.current.get(e.pointerId)!, novo=ponto(e);
    dedos.current.set(e.pointerId,novo);
    if(e.pointerType==="mouse" && e.buttons===0)return;
    if(antes.length===2){
      const [a,b]=antes,[c,d]=[...dedos.current.values()];
      const dist=Math.hypot(a.x-b.x,a.y-b.y), agora=Math.hypot(c.x-d.x,c.y-d.y);
      if(dist>0){moveu.current=true; const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;zoom(atual.current.z*agora/dist,cx,cy);mudar({...atual.current,x:atual.current.x+(c.x+d.x)/2-cx,y:atual.current.y+(c.y+d.y)/2-cy});}
    } else if(antes.length===1 && (moveu.current || Math.hypot(novo.x-velho.x,novo.y-velho.y)>1)) {
      moveu.current=true;
      mudar({...atual.current,x:atual.current.x+novo.x-velho.x,y:atual.current.y+novo.y-velho.y});
    }
  }
  const max=Math.max(1,...paises.map(p=>p.qtd));
  const por=new Map(paises.filter(p=>p.codigo).map(p=>[p.codigo!.toUpperCase(),p]));
  return <div data-retro-interativo className={limpo?"relative min-w-0":"min-w-0 rounded-2xl border border-current/15 p-2"} onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}>
    {limpo?(v.z>1?<button type="button" onClick={()=>mudar(inicial)} className="absolute right-0 bottom-0 z-10 min-h-11 rounded-full bg-(--bloco) px-4 text-[13px] font-semibold">ver tudo</button>:null):<div className="flex justify-end gap-1 pb-2">
      <button type="button" aria-label="Reduzir mapa" disabled={v.z<=1} onClick={()=>zoom(v.z/1.5)} className="grid size-9 place-items-center rounded-full border border-current/25 disabled:opacity-40">−</button>
      <button type="button" aria-label="Ampliar mapa" disabled={v.z>=5} onClick={()=>zoom(v.z*1.5)} className="grid size-9 place-items-center rounded-full border border-current/25 disabled:opacity-40">+</button>
      <button type="button" aria-label="Restaurar mapa" onClick={()=>mudar(inicial)} className="rounded-full border border-current/25 px-3 text-xs">restaurar</button>
    </div>}
    <svg ref={svg} aria-label="Mapa-múndi interativo" viewBox={`0 0 ${mapa.w} ${mapa.h}`} className="block w-full cursor-grab overflow-hidden active:cursor-grabbing" style={{touchAction:limpo&&v.z<=1?"pan-y":"none",background:limpo?"transparent":fundo}} onDoubleClick={limpo?e=>{const r=svg.current!.getBoundingClientRect();zoom(v.z*1.8,(e.clientX-r.left)*mapa.w/r.width,(e.clientY-r.top)*mapa.h/r.height)}:undefined}
      onPointerDown={e=>{if(!dedos.current.size)moveu.current=false;dedos.current.set(e.pointerId,ponto(e));if(e.pointerType!=="mouse")e.currentTarget.setPointerCapture(e.pointerId);}}
      onPointerMove={mover} onPointerUp={e=>{dedos.current.delete(e.pointerId);if(!moveu.current){const alvo=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-pais]")?.getAttribute("data-pais");const p=alvo&&por.get(alvo);if(p)selecionar(p);}}} onPointerCancel={e=>dedos.current.delete(e.pointerId)} onPointerLeave={e=>{if(e.pointerType==="mouse")dedos.current.delete(e.pointerId);}}>
      <g data-mapa-transform transform={`translate(${v.x} ${v.y}) scale(${v.z})`}>
        {mapa.paises.map((p,i)=>{const l=por.get(p.c);return <path key={i} data-pais={l?p.c:undefined} d={p.d} fill={l?destaque:cor} fillOpacity={l?(selecionado===l.nome?1:limpo?.5+.25*l.qtd/max:.65):limpo?.12:.18} stroke={limpo?"none":fundo} strokeWidth={.4/v.z} />;})}
        {limpo?null:[...por].map(([c,l])=>{const p=pontos.get(c);return p?<text key={c} data-pais={c} x={p.x} y={p.y} fontSize={11/v.z} textAnchor="middle" dominantBaseline="central" style={{cursor:"pointer"}}>{bandeira(l.codigo)}</text>:null;})}
      </g>
    </svg>
    {limpo?null:<p className="mt-1 text-center text-[11px] opacity-70">arraste, amplie ou selecione um país</p>}
  </div>;
}
