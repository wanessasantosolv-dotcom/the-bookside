"use client";
import Link from "next/link";
import {useState} from "react";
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
 return <section aria-label="Próximas leituras" className="rounded-xl bg-creme-quente p-4 sm:p-5"><div className="flex items-center justify-between gap-2"><h2 className="font-revista text-xl text-ameixa">Próximas leituras</h2><Link href={base+"/livros?ver=proximas"} className="min-h-9 content-center text-xs font-semibold text-bordo">Ver todas ›</Link></div>{chamada?<Link href={base+"/livros?ver=proximas"} className={`mb-4 mt-2 block rounded-lg p-3 ${chamada.cls}`}><span className="block text-sm font-semibold">{chamada.titulo}</span><span className="mt-1 block text-xs">{chamada.texto}</span></Link>:null}{sugeridos.length?<EstanteColetiva livros={sugeridos.slice(0,4)} clubeId={clube.id} compacta/>:<p className="mt-2 text-sm text-cinza">A próxima leitura começa com uma sugestão.</p>}<div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1"><Link href={base+"/sugerir"} className="min-h-10 content-center text-sm font-semibold text-bordo">+ Sugerir livro</Link>{modo==="votacao"&&sugeridos.length?<Link href={base+"/livros?ver=proximas"} className="min-h-10 content-center text-sm text-bordo">Votar nos livros ›</Link>:null}</div></section>
}
export function destaquesDoMes(livros:LivroDoClube[],fichas:Ficha[],encontros:Encontro[],agora:Date){
 const mes=agora.getMonth(),ano=agora.getFullYear();
 const noMes=(s:string|null|undefined)=>{if(!s)return false;const d=new Date(s.length===10?s+"T12:00:00":s);return d.getMonth()===mes&&d.getFullYear()===ano&&d<=agora};
 const lidos=livros.filter(l=>l.estado==="lido"&&noMes(l.encerrado_em));
 const notas=fichas.filter(f=>lidos.some(l=>l.id===f.clube_livro_id)&&typeof f.nota==="number"&&f.nota>0).map(f=>f.nota);
 return {lidos:lidos.length,avaliacoes:notas.length,nota:media(notas),encontros:encontros.filter(e=>{const d=new Date(e.quando);return d.getMonth()===mes&&d.getFullYear()===ano}).length};
}
export function DestaquesClube({clubeId,livros,fichas,encontros}:{clubeId:string;livros:LivroDoClube[];fichas:Ficha[];encontros:Encontro[]}){
 const agora=new Date(),d=destaquesDoMes(livros,fichas,encontros,agora);
 return <section aria-label="Destaques do mês"><div className="mb-3 flex items-baseline justify-between gap-2"><h2 className="font-revista text-xl text-ameixa">O mês em destaque</h2><Link href={`/clubes/${clubeId}/jornada`} className="text-xs font-semibold text-bordo">Jornada ›</Link></div><p className="mb-2 text-xs capitalize text-cinza">{agora.toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</p><div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-meta-suave p-3 text-meta-tinta"><span className="block font-revista text-3xl tabular-nums">{d.lidos}</span><span className="text-xs">Leituras concluídas</span></div><div className="rounded-xl bg-diario-suave p-3 text-diario-tinta"><span className="block font-revista text-3xl tabular-nums">{d.nota===null?"—":d.nota.toLocaleString("pt-BR",{maximumFractionDigits:1})+" ★"}</span><span className="text-xs">{d.avaliacoes?("Nota média · "+d.avaliacoes+" notas"):"Sem avaliações das leituras do mês"}</span></div></div>{d.encontros>0?<p className="mt-2 text-xs text-cinza">{d.encontros} {d.encontros===1?"encontro agendado no mês":"encontros agendados no mês"}</p>:null}</section>
}
const CARTAS=[
 "O que mais mudou sua percepção da história ao longo da leitura?",
 "Qual personagem você gostaria de entrevistar? O que perguntaria?",
 "Que cena ficou na sua memória e por quê?",
 "O título do livro ganhou outro significado depois da leitura?",
 "Que escolha de um personagem você faria de outro jeito?",
 "Qual tema do livro merece uma conversa mais longa?",
 "O que a escrita da autora ou do autor fez você sentir?",
 "Que outro livro você colocaria em diálogo com este?",
 "Se você pudesse escrever uma carta para um personagem, o que diria?",
 "Qual trecho você escolheria para apresentar a obra a alguém?"
];
export function ParaOEncontro({clube,papel}:{clube:Clube;papel:Papel|null}){
 const [indice,setIndice]=useState<number|null>(null);
 const sortear=()=>setIndice(i=>i===null?Math.floor(Math.random()*CARTAS.length):(i+1+Math.floor(Math.random()*(CARTAS.length-1)))%CARTAS.length);
 return <section className="rounded-xl bg-creme-quente p-4"><h2 className="font-revista text-xl text-ameixa">Para o próximo encontro</h2><div className="mt-3 flex items-center gap-3"><svg aria-hidden width="64" height="72" viewBox="0 0 64 72" className="shrink-0"><rect x="6" y="9" width="38" height="54" rx="4" fill="#E4B4C8" transform="rotate(-12 25 36)"/><rect x="20" y="8" width="38" height="54" rx="4" fill="#692536" transform="rotate(8 39 35)"/><path d="m38 18 3 12 11 5-11 4-3 12-4-12-10-4 10-5Z" fill="#F3D58C"/><circle cx="48" cy="20" r="2" fill="#F3D58C"/></svg><div><p className="text-sm font-semibold text-ameixa">Cartas de discussão</p><p className="mt-1 text-xs text-cinza">Uma pergunta para começar a conversa sobre o livro.</p><button type="button" onClick={sortear} className="mt-1 min-h-10 text-sm font-semibold text-bordo">{indice===null?"Sortear uma carta":"Sortear outra"}</button></div></div>{indice!==null?<div aria-live="polite" className="mt-3 rounded-lg bg-citacao-suave p-4 text-citacao-tinta"><p className="font-revista text-lg leading-snug">{CARTAS[indice]}</p><p className="mt-2 text-xs">Conversem sem spoilers se alguém ainda estiver lendo.</p></div>:null}<Link href={`/clubes/${clube.id}/conversa`} className="mt-2 flex min-h-10 items-center justify-between text-sm text-bordo">Compartilhar uma citação <span>›</span></Link>{organiza(papel)?<Link href={`/clubes/${clube.id}/agenda`} className="flex min-h-10 items-center justify-between text-sm text-bordo">Organizar encontro <span>›</span></Link>:null}</section>
}
