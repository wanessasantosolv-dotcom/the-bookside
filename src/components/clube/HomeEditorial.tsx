"use client";
import {ArteClube} from "@/components/clube/ArteClube";

import Link from "next/link";
import {useState} from "react";
import estilos from "./CartasDiscussao.module.css";
import {baralho,sortearCarta} from "@/lib/cartas-clube";
import {mesLocal,revistaDoMes} from "@/lib/revista-clube";
import {CapaAuto} from "@/components/CapaAuto";
import {PrateleiraMadeira} from "@/components/estantes/Biblioteca";
import {chamadaDoModo} from "@/components/clube/Proximas";
import {media,modoDe,organiza,type Clube,type LivroDoClube,type Membro,type Papel,type Ficha,type Encontro} from "@/lib/clubes";

export function EstanteColetiva({livros,clubeId,compacta=false,mostrarTitulos=false}:{livros:LivroDoClube[];clubeId:string;compacta?:boolean;mostrarTitulos?:boolean}){
 const porLinha=4;
 const linhas=Array.from({length:Math.ceil(livros.length/porLinha)},(_,i)=>livros.slice(i*porLinha,(i+1)*porLinha));
 return <div className="space-y-4">{linhas.map((linha,i)=><div key={i}><ul className={`grid items-end gap-2 px-2 sm:gap-3 sm:px-4 grid-cols-4`}>{linha.map(l=><li key={l.id} className="min-w-0"><Link href={`/clubes/${clubeId}/livro/${l.id}`} title={l.livro.titulo} aria-label={l.livro.titulo} className={compacta?"group mx-auto block w-full max-w-[88px]":"group mx-auto block w-full max-w-[105px]"}><CapaAuto livro={l.livro} className="w-full motion-safe:transition-transform group-hover:-translate-y-1 [&>span:last-child]:hidden"/></Link></li>)}</ul><PrateleiraMadeira className="-mt-1 !h-[18px]"/>{mostrarTitulos?<div className={`mt-1 grid gap-2 px-2 text-center text-[11px] leading-tight text-cinza grid-cols-4`}>{linha.map(l=><span key={l.id} className="line-clamp-2">{l.livro.titulo}</span>)}</div>:null}</div>)}</div>
}
export function ProximasNaHome({clube,livros,membros,eu}:{clube:Clube;livros:LivroDoClube[];membros:Membro[];eu:string|null}){
 const sugeridos=livros.filter(l=>l.estado==="sugerido").sort((a,b)=>a.criado_em.localeCompare(b.criado_em));
 const modo=modoDe(clube),chamada=chamadaDoModo(modo,sugeridos,membros,livros,eu);
 const base="/clubes/"+clube.id;
 return <section aria-label="Próximas leituras" className="rounded-xl bg-creme-quente p-4 sm:p-5"><div className="flex items-center justify-between gap-2"><h2 className="font-revista text-xl text-ameixa">Próximas leituras</h2><Link href={base+"/livros?ver=proximas"} className="min-h-9 content-center text-xs font-semibold text-bordo">Ver todas ›</Link></div>{chamada?<Link href={base+"/livros?ver=proximas"} className={`mb-4 mt-2 block rounded-lg p-3 ${chamada.cls}`}><span className="block text-sm font-semibold">{chamada.titulo}</span><span className="mt-1 block text-xs">{chamada.texto}</span></Link>:null}{sugeridos.length?<EstanteColetiva livros={sugeridos.slice(0,4)} clubeId={clube.id} compacta/>:<div className="mt-3 flex items-center gap-4 rounded-lg bg-papel p-3"><ArteClube tipo="estante" className="h-24 w-28 shrink-0"/><div><p className="font-revista text-lg text-ameixa">Uma estante por preencher</p><p className="mt-1 text-xs leading-relaxed text-cinza">A próxima leitura começa com uma sugestão.</p></div></div>}<div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1"><Link href={base+"/sugerir"} className="min-h-10 content-center text-sm font-semibold text-bordo">+ Sugerir livro</Link>{modo==="votacao"&&sugeridos.length?<Link href={base+"/livros?ver=proximas"} className="min-h-10 content-center text-sm text-bordo">Votar nos livros ›</Link>:null}</div></section>
}
export function destaquesDoMes(livros:LivroDoClube[],fichas:Ficha[],encontros:Encontro[],agora:Date){const r=revistaDoMes(livros,fichas,encontros,mesLocal(agora),agora);return {lidos:r.lidos.length,avaliacoes:r.notas.length,nota:r.media,encontros:r.encontros.length}}
export function DestaquesClube({clubeId,livros,fichas,encontros}:{clubeId:string;livros:LivroDoClube[];fichas:Ficha[];encontros:Encontro[]}){
 const agora=new Date(),d=destaquesDoMes(livros,fichas,encontros,agora);
 return <section aria-label="Destaques do mês"><div className="mb-3 flex items-baseline justify-between gap-2"><h2 className="font-revista text-xl text-ameixa">O mês em destaque</h2><Link href={`/clubes/${clubeId}/revista`} className="text-xs font-semibold text-bordo">Ver revista ›</Link></div><p className="mb-2 text-xs capitalize text-cinza">{agora.toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</p><div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-meta-suave p-3 text-meta-tinta"><span className="block font-revista text-3xl tabular-nums">{d.lidos}</span><span className="text-xs">Leituras concluídas</span></div><div className="rounded-xl bg-diario-suave p-3 text-diario-tinta"><span className="block font-revista text-3xl tabular-nums">{d.nota===null?"—":d.nota.toLocaleString("pt-BR",{maximumFractionDigits:1})+" ★"}</span><span className="text-xs">{d.avaliacoes?("Nota média · "+d.avaliacoes+" notas"):"Sem avaliações das leituras do mês"}</span></div></div>{d.encontros>0?<p className="mt-2 text-xs text-cinza">{d.encontros} {d.encontros===1?"encontro agendado no mês":"encontros agendados no mês"}</p>:null}</section>
}
export function ParaOEncontro({clube,papel}:{clube:Clube;papel:Papel|null}){
 const [usadas,setUsadas]=useState<number[]>([]);
 const indice=usadas.at(-1),carta=indice===undefined?null:baralho[indice],fim=usadas.length===baralho.length;
 const sortear=()=>setUsadas(xs=>{const n=sortearCarta(xs);return n===null?xs:[...xs,n]});
 const arte=carta?.tipo==="Personagens"?"convite":carta?.tipo==="Escrita"?"livro":carta?.tipo==="Temas"?"voto":carta?.tipo==="Conexões"?"estante":"cartas";
 return <section className="rounded-xl bg-creme-quente p-4 sm:p-5" aria-label="Cartas de discussão">
  <div className="flex items-baseline justify-between gap-2"><h2 className="font-revista text-xl text-ameixa">Cartas de discussão</h2><span className="text-xs tabular-nums text-cinza">{usadas.length}/{baralho.length}</span></div>
  <p className="mt-1 text-xs text-cinza">Perguntas para conversar sobre a leitura</p>
  <div className="mt-3 rounded-xl bg-papel p-3">
   <div aria-live="polite" aria-atomic="true">
   {carta?<div key={indice} className={`relative flex min-h-[224px] flex-col items-center justify-center gap-2 rounded-lg border border-bordo/30 bg-citacao-suave px-5 py-4 text-center text-citacao-tinta ${estilos.revelar}`}>
    <span className="absolute left-3 top-3 text-[10px] tabular-nums opacity-75">{String(usadas.length).padStart(2,"0")}</span><span aria-hidden className="absolute right-3 top-2 text-lg">✧</span>
    <ArteClube tipo={arte} className="h-[72px] w-[82px]"/>
    <p className="text-[10px] font-semibold uppercase tracking-[.18em]">{carta.tipo}</p>
    <p className="max-w-[30ch] break-words font-revista text-[20px] leading-snug">{carta.texto}</p>
    <span aria-hidden className="mt-1 text-xs">✦</span>
   </div>:<button type="button" onClick={sortear} aria-label="Virar a primeira carta" className={`relative flex min-h-[224px] w-full flex-col items-center justify-center rounded-lg border border-bordo/30 bg-rosa-fundo px-3 py-4 text-bordo focus-visible:outline-2 focus-visible:outline-bordo ${estilos.botao}`}>
    <span className="text-[10px] font-semibold uppercase tracking-[.18em]">The Bookside</span><ArteClube tipo="cartas" className={`h-36 w-40 ${estilos.baralho}`}/><span className="font-revista text-lg">Vire uma carta</span><span className="mt-1 text-xs">Toque para revelar uma pergunta</span>
   </button>}
   </div>
   <div className="mt-3 h-1 overflow-hidden rounded-full bg-linha" role="progressbar" aria-label="Cartas reveladas na rodada" aria-valuemin={0} aria-valuemax={baralho.length} aria-valuenow={usadas.length}><div className="h-full rounded-full bg-bordo motion-safe:transition-[width]" style={{width:usadas.length/baralho.length*100+"%"}}/></div>
   {carta?<button type="button" onClick={fim?()=>setUsadas([]):sortear} className="mt-3 min-h-11 w-full rounded-full bg-bordo px-3 text-sm font-semibold text-creme focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo">{fim?"Começar nova rodada":"Virar outra carta"}</button>:null}
  </div>
  <p className="mt-2 text-xs text-cinza">{fim?"Todas as cartas desta rodada foram reveladas.":"Evitem spoilers se alguém ainda estiver lendo."}</p>
  <Link href={`/clubes/${clube.id}/conversa?ver=memorias`} className="mt-2 flex min-h-10 items-center justify-between text-sm text-bordo">Guardar memória do encontro <span aria-hidden>›</span></Link>
  {organiza(papel)?<Link href={`/clubes/${clube.id}/agenda`} className="flex min-h-10 items-center justify-between text-sm text-bordo">Organizar encontro <span aria-hidden>›</span></Link>:null}
 </section>
}
