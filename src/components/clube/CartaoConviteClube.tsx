"use client";
import {ArteClube} from "@/components/clube/ArteClube";

import {useRef,useState} from "react";
import {useClube} from "@/components/clube/ClubeContexto";
import {fotografarPng} from "@/lib/fotografar";
export function CartaoConviteClube({link,disponivel}:{link:string;disponivel:boolean}){
 const {clube}=useClube(),ref=useRef<HTMLDivElement>(null),[modelo,setModelo]=useState<"postal"|"marcador">("postal"),[ocupado,setOcupado]=useState(false),[msg,setMsg]=useState("");
 async function exportar(){
 if(!ref.current||!disponivel||ocupado)return;setOcupado(true);setMsg("");
 try{await document.fonts.ready;const png=await fotografarPng(ref.current,{pixelRatio:3,includeQueryParams:true});const a=document.createElement("a");a.href=png;a.download="bookside-convite-"+modelo+".png";a.click();setMsg("Convite baixado. Envie a imagem junto com o link de entrada.")}catch{setMsg("Não foi possível gerar a imagem. Tente novamente.")}finally{setOcupado(false)}}
 return <section className="min-w-0"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-revista text-xl text-ameixa">Convite personalizado</h2><div role="group" aria-label="Modelo do convite" className="flex gap-1">{(["postal","marcador"] as const).map(m=><button key={m} type="button" disabled={ocupado} onClick={()=>setModelo(m)} aria-pressed={modelo===m} className={`min-h-9 rounded-full px-3 text-xs capitalize ${modelo===m?"bg-bordo text-creme":"bg-papel text-cinza"}`}>{m}</button>)}</div></div>
 <div ref={ref} className={`relative mx-auto w-full overflow-hidden border border-linha bg-creme-quente text-ameixa ${modelo==="postal"?"max-w-[460px] rounded-xl p-6":"max-w-[300px] rounded-t-[100px] rounded-b-xl px-6 pb-7 pt-12"}`}>
 <div className="relative flex flex-col items-center gap-3 border border-bordo/40 p-4 text-center"><div className="text-[10px] font-semibold tracking-[.16em] text-bordo uppercase">The Bookside · Clube de leitura</div>
 <ArteClube tipo="convite" className={modelo==="postal"?"h-36 w-48":"h-28 w-36"}/>
 <p className="text-xs font-semibold text-bordo">Você foi convidado</p>{clube.foto?<img src={clube.foto} alt="" className="size-14 rounded-full object-cover"/>:null}<h3 className="max-w-full break-words font-revista text-[27px] leading-tight">{clube.nome}</h3>
 {clube.descricao?<p className="line-clamp-3 break-words text-xs leading-relaxed text-cinza">{clube.descricao}</p>:null}
 <div className="mt-2 w-full border-t border-dashed border-linha pt-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-cinza">Código de entrada</p><p className="mt-1 break-all font-revista text-2xl tracking-widest text-bordo">{disponivel?clube.codigo:"Indisponível"}</p><p className="mt-2 text-[11px] text-cinza">Entre em Clubes no The Bookside</p>{clube.codigo_expira_em?<p className="mt-1 text-[10px] text-cinza">Válido até {new Date(clube.codigo_expira_em).toLocaleDateString("pt-BR")}</p>:null}</div></div></div>
 <button type="button" disabled={ocupado||!disponivel||!link} onClick={exportar} className="mt-3 min-h-11 w-full rounded-full bg-bordo px-4 text-sm font-semibold text-creme disabled:opacity-45">{ocupado?"Preparando imagem…":"Baixar convite ilustrado"}</button>{msg?<p role="status" className="mt-2 text-xs text-cinza">{msg}</p>:null}<p className="mt-2 text-xs text-cinza">Compartilhe apenas com quem deseja convidar. A imagem contém o código de entrada.</p></section>
}
