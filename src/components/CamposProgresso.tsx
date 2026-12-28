"use client";

import {useRef,useState} from "react";
import type {LivroSalvo} from "@/lib/perfil-store";
import {registroDoLivro,percentualDoRegistro,atualizarValor,atualizarTotal,tempoTexto,type RegistroProgresso,type UnidadeProgresso} from "@/lib/progresso-modelo";

const campo="min-w-0 w-full rounded-lg border border-[var(--color-linha)] bg-[var(--color-creme-quente)] px-3 h-12 text-[22px] font-semibold tabular-nums text-[var(--color-ameixa)] outline-none focus:ring-2 focus:ring-[var(--color-bordo)]";
const acao="min-h-10 rounded-full border border-[var(--color-linha)] px-3 text-xs font-semibold text-[var(--color-ameixa)] hover:border-[var(--color-bordo)] disabled:opacity-40";
function TempoCampo({valor,onChange,label}:{valor:number;onChange:(v:number)=>void;label:string}){
 const horas=Math.floor(valor/60),minutos=valor%60;
 const digitos=(s:string,max:number)=>Math.min(max,Number(s.replace(/\D/g,"").slice(-String(max).length))||0);
 const numerico="w-[2.5ch] min-w-0 bg-transparent text-center tabular-nums outline-none focus:bg-rosa-fundo rounded-sm";
 return <div role="group" aria-label={label} className={campo+" flex items-center justify-center gap-1 focus-within:ring-2 focus-within:ring-[var(--color-bordo)]"}>
 <input aria-label={label+" — horas"} type="text" inputMode="numeric" autoComplete="off" value={String(horas).padStart(2,"0")} style={{width:horas>99?"4.5ch":"2.5ch"}} className={numerico} onFocus={e=>e.target.select()} onChange={e=>onChange(digitos(e.target.value,1666)*60+minutos)}/>
 <span aria-hidden="true" className="select-none">:</span>
 <input aria-label={label+" — minutos"} type="text" inputMode="numeric" autoComplete="off" value={String(minutos).padStart(2,"0")} className={numerico} onFocus={e=>e.target.select()} onChange={e=>onChange(horas*60+digitos(e.target.value,59))}/>
 </div>
}

/** páginas, capítulos ou audiolivro: a mesma escolha em toda tela de registrar */
export function SeletorDeFormato({unidade,onTrocar}:{unidade:UnidadeProgresso;onTrocar:(u:UnidadeProgresso)=>void}){
 const modos=[["pagina","Páginas"],["capitulo","Capítulos"],["tempo","Audiolivro"]] as const;
 return <div role="group" aria-label="Tipo de progresso" className="grid grid-cols-3 gap-1 rounded-full border border-[var(--color-linha)] bg-[var(--color-creme)] p-1">
 {modos.map(([id,n])=><button key={id} type="button" onClick={()=>onTrocar(id)} aria-pressed={unidade===id} className="min-h-10 min-w-0 rounded-full px-1 text-[12px] font-semibold text-[var(--color-ameixa)] aria-pressed:bg-[var(--color-bordo)] aria-pressed:text-[var(--color-creme)] sm:text-[13px]">{n}</button>)}
 </div>;
}

export function CamposProgresso({livro,registro:r,onChange}:{livro:LivroSalvo;registro:RegistroProgresso;onChange:(r:RegistroProgresso)=>void}){
 const rascunhos=useRef<Partial<Record<UnidadeProgresso,RegistroProgresso>>>({});
 const [editTotal,setEditTotal]=useState(false);
 const trocar=(unidade:UnidadeProgresso)=>{if(unidade===r.unidade)return;rascunhos.current[r.unidade]=r;setEditTotal(false);onChange(rascunhos.current[unidade]??registroDoLivro({...livro,unidadeProgresso:unidade}))};
 const pct=percentualDoRegistro(r), tempo=r.unidade==="tempo",pagina=r.unidade==="pagina";
 const nomeTotal=tempo?"duração total":pagina?"total de páginas":"total de capítulos";
 const label=tempo?"Tempo ouvido":pagina?"Página atual":"Capítulo atual";
 const resumoTotal=tempo?tempoTexto(r.total):`${r.total} ${pagina?"páginas":"capítulos"}`;
 const atalhos=tempo?[[15,"+15 min"],[30,"+30 min"],[60,"+1h"]] as const:pagina?[[5,"+5"],[10,"+10"],[20,"+20"]] as const:[[1,"+1"],[2,"+2"],[5,"+5"]] as const;
 return <div className="min-w-0 space-y-4 py-3 [font-family:var(--font-manrope),sans-serif] text-[var(--color-ameixa)]">
 <SeletorDeFormato unidade={r.unidade} onTrocar={trocar}/>
 <div>
 <label className="mb-2 block text-[13px] font-semibold">{label}</label>
 <div className="flex items-start gap-2">
 <button type="button" aria-label={tempo?"Voltar 5 minutos":pagina?"Voltar uma página":"Voltar um capítulo"} onClick={()=>onChange(atualizarValor(r,r.valor-(tempo?5:1)))} disabled={r.valor===0} className="grid size-12 shrink-0 place-items-center rounded-full border border-[var(--color-linha)] text-xl text-[var(--color-ameixa)] disabled:opacity-40">−</button>
 <div className="min-w-0 flex-1">{tempo?<TempoCampo key="tempo-atual" valor={r.valor} label={label} onChange={n=>onChange(atualizarValor(r,n))}/>:<input aria-label={label} className={campo} type="number" inputMode="numeric" min={0} max={r.total||99999} step={1} value={r.valor||""} placeholder="0" onChange={e=>onChange(atualizarValor(r,Number(e.target.value)))}/>}</div>
 <button type="button" aria-label={tempo?"Avançar 5 minutos":pagina?"Avançar uma página":"Avançar um capítulo"} onClick={()=>onChange(atualizarValor(r,r.valor+(tempo?5:1)))} disabled={r.total>0&&r.valor>=r.total} className="grid size-12 shrink-0 place-items-center rounded-full border border-[var(--color-linha)] text-xl text-[var(--color-ameixa)] disabled:opacity-40">+</button>
 </div>
 <div className="mt-2 flex flex-wrap justify-center gap-2">{atalhos.map(([n,t])=><button key={n} type="button" className={acao} onClick={()=>onChange(atualizarValor(r,r.valor+n))} disabled={r.total>0&&r.valor>=r.total}>{t}</button>)}</div>
 </div>
 <div className="border-b border-[var(--color-linha)] pb-2">
 <button type="button" aria-expanded={editTotal} onClick={()=>setEditTotal(!editTotal)} className="flex min-h-10 w-full items-center justify-between gap-2 text-left text-[13px] font-medium text-[var(--color-ameixa)]">
 <span>{r.total?resumoTotal:`+ Adicionar ${nomeTotal}`}</span><span className="text-xs text-[var(--color-cinza)]">{editTotal?"Fechar":r.total?"Editar":"Opcional"}</span>
 </button>
 {editTotal?<div className="mb-2"><label className="mb-2 block text-xs font-medium capitalize">{nomeTotal}</label>{tempo?<TempoCampo key="tempo-total" valor={r.total} label="Duração total" onChange={n=>onChange(atualizarTotal(r,n))}/>:<input aria-label={nomeTotal} className={campo} type="number" inputMode="numeric" min={0} max={99999} placeholder="Não sei" key={r.unidade+":"+r.total} defaultValue={r.total||""} onBlur={e=>onChange(atualizarTotal(r,Number(e.target.value)))} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();e.currentTarget.blur()}}}/>}</div>:null}
 </div>
 {pct!==null?<div><div className="flex items-center justify-between gap-2 text-xs"><strong className="font-semibold text-[var(--color-bordo)]">{pct}% concluído</strong><span className="text-[var(--color-cinza)]">{tempo?`Faltam ${tempoTexto(r.total-r.valor)}`:`Faltam ${Math.max(0,r.total-r.valor)} ${pagina?"pág.":"cap."}`}</span></div><div role="progressbar" aria-label="Progresso da leitura" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-linha)]"><span className="block h-full rounded-full bg-[var(--color-bordo)]" style={{width:`${pct}%`}}/></div></div>:null}
 {livro.unidadeProgresso==="percentual"?<p className="text-xs text-[var(--color-cinza)]">Registro anterior: {livro.percentualAtual??0}%.</p>:null}
 </div>;
}
