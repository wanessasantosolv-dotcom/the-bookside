"use client";
import {ArteClube} from "@/components/clube/ArteClube";

import {useRef,useState} from "react";
import {useClube} from "@/components/clube/ClubeContexto";
import {fotografarPng} from "@/lib/fotografar";
import {paletaDe,emblemaDe} from "@/lib/identidade";
import {Emblema} from "@/components/clube/Emblema";
export function CartaoConviteClube({link,disponivel}:{link:string;disponivel:boolean}){
 const {clube,identidade}=useClube(),ref=useRef<HTMLDivElement>(null),[modelo,setModelo]=useState<"postal"|"marcador">("postal"),[ocupado,setOcupado]=useState(false),[msg,setMsg]=useState("");
 const p=paletaDe(identidade??{v:1,tema:"the-original",modo:"tema"},false);
 async function exportar(){
 if(!ref.current||!disponivel||ocupado)return;setOcupado(true);setMsg("");
 try{await document.fonts.ready;const png=await fotografarPng(ref.current,{pixelRatio:3,includeQueryParams:true});const a=document.createElement("a");a.href=png;a.download="bookside-convite-"+modelo+".png";a.click();setMsg("Convite baixado. Envie a imagem junto com o link de entrada.")}catch{setMsg("Não foi possível gerar a imagem. Tente novamente.")}finally{setOcupado(false)}}
 return <section className="min-w-0"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-revista text-xl text-ameixa">Convite personalizado</h2><div role="group" aria-label="Modelo do convite" className="flex gap-1">{(["postal","marcador"] as const).map(m=><button key={m} type="button" disabled={ocupado} onClick={()=>setModelo(m)} aria-pressed={modelo===m} className={`min-h-9 rounded-full px-3 text-xs capitalize ${modelo===m?"bg-bordo text-creme":"bg-papel text-cinza"}`}>{m}</button>)}</div></div>
 <div ref={ref} className={`relative mx-auto w-full overflow-hidden border ${modelo==="postal"?"max-w-[460px] rounded-xl p-5 sm:p-6":"max-w-[280px] rounded-t-[120px] rounded-b-xl px-5 pb-6 pt-10"}`} style={{background:p.fundo,color:p.texto,borderColor:p.borda}}>
  <div className={`relative overflow-hidden border text-center ${modelo==="postal"?"p-4":"rounded-t-[100px] px-4 pb-5 pt-8"}`} style={{borderColor:p.primaria}}>
   <div className="text-[10px] font-semibold uppercase tracking-[.16em]" style={{color:p.primaria}}>The Bookside · Clube de leitura</div>
   <div className={`mt-4 ${modelo==="postal"?"grid grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] items-center gap-3 text-left":"flex flex-col items-center gap-3"}`}>
    <div className="flex flex-col items-center justify-center"><ArteClube tipo={modelo==="postal"?"convite":"livro"} className="w-full max-w-[165px]"/><span aria-hidden className="mt-1 text-lg" style={{color:p.primaria}}>✧</span></div>
    <div className="min-w-0">
     <div className={`flex items-center gap-2 ${modelo==="marcador"?"flex-col":"flex-wrap"}`}>{clube.foto?<img src={clube.foto} alt="" className="size-10 rounded-full object-cover"/>:identidade?<Emblema e={emblemaDe(identidade,clube.nome)} paleta={p} tamanho={40}/>:null}<p className="text-[11px] font-semibold" style={{color:p.primaria}}>Você foi convidado</p></div>
     <h3 className="mt-2 break-words font-revista text-[25px] leading-tight">{clube.nome}</h3>
     {clube.descricao?<p className="mt-2 line-clamp-3 break-words text-xs leading-relaxed" style={{color:p.textoSuave}}>{clube.descricao}</p>:null}
    </div>
   </div>
   <div className="mt-5 rounded-md border border-dashed px-3 py-3" style={{background:p.superficie,borderColor:p.borda}}>
    <p className="text-[10px] font-semibold uppercase tracking-wider" style={{color:p.textoSuave}}>Código de entrada</p><p className="mt-1 break-all font-revista text-2xl tracking-wider" style={{color:p.primaria}}>{disponivel?clube.codigo:"Indisponível"}</p>
    <p className="mt-2 text-[11px]" style={{color:p.textoSuave}}>Entre em Clubes no The Bookside</p>{clube.codigo_expira_em?<p className="mt-1 text-[10px]" style={{color:p.textoSuave}}>Válido até {new Date(clube.codigo_expira_em).toLocaleDateString("pt-BR")}</p>:null}
   </div>
   <div aria-hidden className="mt-4 flex justify-center gap-1.5">{[p.primaria,p.complementar,p.destaque].map((cor,i)=><span key={i} className="size-2 rounded-full" style={{background:cor}}/>)}</div>
  </div>
 </div>
 <button type="button" disabled={ocupado||!disponivel||!link} onClick={exportar} className="mt-3 min-h-11 w-full rounded-full bg-bordo px-4 text-sm font-semibold text-creme disabled:opacity-45">{ocupado?"Preparando imagem…":"Baixar convite ilustrado"}</button>{msg?<p role="status" className="mt-2 text-xs text-cinza">{msg}</p>:null}<p className="mt-2 text-xs text-cinza">Compartilhe apenas com quem deseja convidar. A imagem contém o código de entrada.</p></section>
}
