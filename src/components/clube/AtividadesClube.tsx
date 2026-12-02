"use client";
import {ArteClube} from "@/components/clube/ArteClube";

import Link from "next/link";
import {useClube} from "@/components/clube/ClubeContexto";
import {Selo} from "@/components/desafios/Selo";
import {diaHoje,meusDesafios,unidade} from "@/lib/desafios";
import {useConsulta} from "@/lib/social";
import type {LivroDoClube,Ficha} from "@/lib/clubes";
export function DesafiosDoClube(){
 const {clube}=useClube(),q=useConsulta(()=>meusDesafios(),[clube.id]),hoje=diaHoje();
 const ds=(q.dados?.desafios??[]).filter(d=>d.clube_id===clube.id),ativos=ds.filter(d=>d.fim>=hoje),anteriores=ds.filter(d=>d.fim<hoje);
 const criar="/desafios/novo?clube="+encodeURIComponent(clube.id);
 return <section className="rounded-xl bg-creme-quente p-4"><div className="flex items-center justify-between gap-2"><h2 className="font-revista text-xl text-ameixa">Desafios do clube</h2><Link href={criar} className="min-h-10 content-center text-xs font-semibold text-bordo">+ Criar</Link></div>{q.carregando&&!q.dados?<p className="text-xs text-cinza">Carregando desafios…</p>:q.erro?<p className="text-xs text-cinza">Não foi possível carregar os desafios. <button type="button" onClick={q.recarregar} className="text-bordo underline">Tentar novamente</button></p>:<>{ativos.length?<ul className="mt-2 space-y-2">{ativos.map(d=>{const ps=q.dados?.participantes.filter(p=>p.desafio_id===d.id)??[],completaram=ps.filter(p=>p.progresso>=d.meta).length,participo=q.dados?.participo.has(d.id);return <li key={d.id}><Link href={"/desafios/"+d.id} className="flex items-center gap-3 rounded-lg bg-papel p-2"><Selo tipo={d.tipo} numero={d.meta} tamanho={42}/><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-ameixa">{d.titulo}</p><p className="text-xs text-cinza">Meta por pessoa: {d.meta} {unidade[d.tipo][d.meta===1?0:1]}</p><p className="mt-1 text-xs text-cinza">{d.inicio>hoje?"Começa em "+new Date(d.inicio+"T12:00:00").toLocaleDateString("pt-BR"):`${completaram} de ${ps.length} participantes concluíram`} · {participo?"Participando":"Entrar"}</p></div><span className="text-bordo">›</span></Link></li>})}</ul>:<div className="mt-2 flex items-center gap-3"><ArteClube tipo="desafio" className="h-24 w-24 shrink-0"/><div><p className="text-sm text-ameixa">Uma meta para ler juntos</p><Link href={criar+"&modelo=bingo"} className="mt-1 inline-block text-xs font-semibold text-bordo">Criar bingo literário ›</Link></div></div>}{anteriores.length?<details className="mt-3 border-t border-linha pt-3"><summary className="cursor-pointer text-xs font-semibold text-bordo">Desafios anteriores · {anteriores.length}</summary><ul className="mt-2">{anteriores.map(d=><li key={d.id}><Link href={"/desafios/"+d.id} className="block min-h-10 content-center text-sm text-ameixa">{d.titulo} ›</Link></li>)}</ul></details>:null}</>}</section>
}
export function marcosDoClube(livros:LivroDoClube[],fichas:Ficha[]){
 const lidos=livros.filter(l=>l.estado==="lido"),ids=new Set(lidos.map(l=>l.id)),n=new Set(fichas.filter(f=>ids.has(f.clube_livro_id)).map(f=>f.clube_livro_id+":"+f.autor)).size;
 return [{id:"primeiro",titulo:"Primeira leitura",valor:lidos.length,meta:1},{id:"cinco",titulo:"Cinco histórias",valor:lidos.length,meta:5},{id:"dez",titulo:"Dez leituras",valor:lidos.length,meta:10},{id:"opinioes",titulo:"Dez fichas",valor:n,meta:10}];
}
export function MarcosDoClube({livros,fichas}:{livros:LivroDoClube[];fichas:Ficha[]}){
 const marcos=marcosDoClube(livros,fichas),feitos=marcos.filter(m=>m.valor>=m.meta);
 return <section className="rounded-xl bg-creme-quente p-4 sm:p-5" aria-label="Álbum de conquistas">
 <div className="flex items-baseline justify-between gap-2"><h2 className="font-revista text-xl text-ameixa">Álbum de conquistas</h2><span className="text-xs font-semibold tabular-nums text-bordo">{feitos.length}/{marcos.length}</span></div>
 <p className="mt-1 text-xs text-cinza">Selos que o clube coleciona a cada marco</p>
 <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-linha" role="progressbar" aria-label="Conquistas obtidas" aria-valuenow={feitos.length} aria-valuemin={0} aria-valuemax={marcos.length}><div className="h-full rounded-full bg-bordo motion-safe:transition-[width]" style={{width:feitos.length/marcos.length*100+"%"}}/></div>
 <ul className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-papel p-2 sm:gap-3 sm:p-3">{marcos.map((m,i)=>{const on=m.valor>=m.meta,valor=Math.min(m.valor,m.meta);return <li key={m.id} className={`relative flex min-w-0 flex-col items-center rounded-md border p-2 text-center ${on?"border-bordo/35 bg-rosa-fundo":"border-dashed border-linha"}`}>
  <span className="absolute left-2 top-2 text-[10px] tabular-nums text-cinza">{String(i+1).padStart(2,"0")}</span>
  <span className={on?"":"opacity-40 grayscale"}><ArteClube tipo={m.id==="primeiro"?"primeiro":m.id==="cinco"?"cinco":m.id==="dez"?"dez":"opinioes"} className="h-24 w-24 max-w-full"/></span>
  <p className="mt-1 font-revista text-[15px] leading-tight text-ameixa">{m.titulo}</p><p className="mt-1 text-[11px] text-cinza">{on?"✓ Conquistado":valor+" de "+m.meta}</p>
  {!on?<div className="mt-2 h-1 w-full max-w-[88px] overflow-hidden rounded-full bg-linha" aria-hidden="true"><div className="h-full rounded-full bg-bordo" style={{width:valor/m.meta*100+"%"}}/></div>:null}
 </li>})}</ul>
 </section>
}
