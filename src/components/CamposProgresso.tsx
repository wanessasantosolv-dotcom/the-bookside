"use client";
import type {LivroSalvo} from "@/lib/perfil-store";
import {registroDoLivro,type RegistroProgresso,type UnidadeProgresso} from "@/lib/progresso-pessoal";
export function CamposProgresso({livro,registro:r,onChange}:{livro:LivroSalvo;registro:RegistroProgresso;onChange:(r:RegistroProgresso)=>void}){
 const modos=[["pagina","Página"],["capitulo","Capítulo"],["percentual","Porcentagem"]] as const;
 const trocar=(unidade:UnidadeProgresso)=>onChange(registroDoLivro({...livro,unidadeProgresso:unidade}));
 const valor=(v:number)=>onChange({...r,valor:Math.max(0,Math.min(r.total||99999,Math.round(v||0)))});
 const pct=r.total>0?Math.min(100,Math.round(r.valor/r.total*100)):null;
 const campo="h-12 w-full rounded-lg border border-linha bg-creme px-3 text-base font-semibold text-ameixa outline-none focus:border-bordo";
 return <div className="space-y-4 py-3">
 <div role="group" aria-label="Tipo de progresso" className="grid grid-cols-3 gap-1 rounded-xl bg-creme-quente p-1">{modos.map(([id,n])=><button key={id} type="button" onClick={()=>trocar(id)} aria-pressed={r.unidade===id} className={`min-h-10 rounded-lg px-1 text-xs font-semibold sm:text-sm ${r.unidade===id?"bg-bordo text-creme":"text-cinza hover:text-bordo"}`}>{n}</button>)}</div>
 <div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium text-cinza">{r.unidade==="pagina"?"Página atual":r.unidade==="capitulo"?"Capítulo atual":"Porcentagem (%)"}<input type="number" inputMode="numeric" min={0} max={r.total||99999} step={1} value={r.valor||""} placeholder="0" onChange={e=>valor(Number(e.target.value))} className={`mt-1.5 ${campo}`}/></label>
 {r.unidade!=="percentual"?<label className="text-xs font-medium text-cinza">{r.unidade==="pagina"?"Total de páginas":"Total de capítulos (opcional)"}<input type="number" inputMode="numeric" min={1} max={99999} step={1} value={r.total||""} placeholder="Não sei" onChange={e=>{const total=Math.max(0,Math.min(99999,Math.round(Number(e.target.value)||0)));onChange({...r,total,valor:total?Math.min(total,r.valor):r.valor})}} className={`mt-1.5 ${campo}`}/></label>:<div className="flex items-end pb-2 text-sm text-cinza">de 100%</div>}</div>
 {pct!==null?<div><div className="mb-1.5 flex justify-between text-xs text-cinza"><span>Progresso</span><span className="font-semibold text-bordo">{pct}%</span></div><input type="range" min={0} max={r.total} value={r.valor} onChange={e=>valor(Number(e.target.value))} aria-label="Progresso da leitura" className="w-full accent-bordo"/></div>:<p className="text-xs text-cinza">Você pode registrar onde parou mesmo sem saber o total.</p>}
 </div>;
}
