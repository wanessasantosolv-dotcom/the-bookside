"use client";
import {useState} from "react";
import {TEMAS_CLUBE,paletaDe,temaDoId,emblemaDe,type Identidade,type TemaClubeId} from "@/lib/identidade";
import {temaApp,bannerDoTema} from "@/lib/temas";
import {useModoEscuro} from "@/components/Aparencia";
import {Emblema} from "@/components/clube/Emblema";
import {CampoCapa} from "@/components/clube/CampoCapa";
import {CampoFoto} from "@/components/clube/CampoFoto";
import {ArteClube} from "@/components/clube/ArteClube";
const antigos=["botanical","dark-academia","cherry-club","paperback","after-hours","the-editor"];
const nomeLimpo=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1).replace(/\.$/,"");
export function AparenciaClube({ident,nome,foto,capa,onTema,onFoto,onCapa,editarFoto=false,compacto=false}:{compacto?:boolean;ident:Identidade;nome:string;foto:string|null;capa:string|null;onTema:(id:TemaClubeId)=>void;onFoto?:(v:string|null)=>void;onCapa:(v:string|null)=>void;editarFoto?:boolean}){
 const escuro=useModoEscuro(),[mais,setMais]=useState(!antigos.includes(ident.tema)&&ident.tema!=="the-original");
 const p=paletaDe(ident,escuro),t=temaDoId(ident.tema),app=temaApp(ident.tema);
 const banner=app?bannerDoTema(app,escuro?app.escuro:app.claro):t.banner;
 const temas=TEMAS_CLUBE.filter(x=>antigos.includes(x.id)||x.id==="the-original"||mais||x.id===ident.tema);
 return <div className={`grid min-w-0 gap-5 ${compacto?"sm:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] sm:items-start":"xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start"}`}>
 <div className={`space-y-4 ${compacto?"order-2 sm:order-1 sm:sticky sm:top-4":"xl:sticky xl:top-4"}`}><p className="text-xs font-semibold text-cinza">Prévia do clube</p><div className="overflow-hidden rounded-xl border" style={{background:p.fundo,color:p.texto,borderColor:p.borda}}>
 <div className="h-28 sm:h-36" style={{background:capa?'center / cover no-repeat url("'+capa+'")':banner}}/>
 <div className="px-4 pb-4"><div className="relative -mt-8 mb-2 w-fit rounded-full" style={{background:p.fundo}}>{foto?<img src={foto} alt="" className="size-16 rounded-full border-4 object-cover" style={{borderColor:p.fundo}}/>:<Emblema e={emblemaDe(ident,nome||"Clube")} paleta={p} tamanho={64}/>}</div><h3 className="font-revista text-xl leading-tight" style={{color:p.primaria}}>{nome||"Seu clube"}</h3><p className="mt-2 flex gap-4 text-xs" style={{color:p.textoSuave}}><span>Início</span><span>Estante</span><span>Conversa</span><span>Membros</span></p><div className="mt-4 rounded-lg p-3" style={{background:p.superficie}}><div className="flex items-center gap-3"><ArteClube tipo="livro" className="h-14 w-14 shrink-0"/><div><p className="text-xs font-semibold">Nossa próxima leitura</p><p className="mt-1 text-[11px]" style={{color:p.textoSuave}}>Escolham um livro para começar</p></div></div></div></div>
 </div><details className="rounded-lg border border-linha p-3"><summary className="cursor-pointer text-sm font-semibold text-bordo">{capa?"Alterar capa":"Adicionar capa personalizada"}</summary><div className="mt-3"><CampoCapa valor={capa} onMudar={onCapa}/></div></details>{editarFoto&&onFoto?<details className="rounded-lg border border-linha p-3"><summary className="cursor-pointer text-sm font-semibold text-bordo">Foto do clube</summary><div className="mt-3"><CampoFoto valor={foto} onMudar={onFoto}/></div></details>:null}</div>
 <div className={compacto?"order-1 sm:order-2":""}><p className="mb-3 text-sm font-semibold text-ameixa">Escolha um tema</p><div className="grid grid-cols-2 gap-2.5">{temas.map(x=>{const a=temaApp(x.id),pp=paletaDe({v:1,tema:x.id,modo:"tema"},escuro),on=ident.tema===x.id;return <button key={x.id} type="button" aria-pressed={on} onClick={()=>onTema(x.id)} className="overflow-hidden rounded-lg border text-left focus-visible:outline-2 focus-visible:outline-bordo" style={{background:pp.fundo,color:pp.texto,borderColor:on?"var(--color-bordo)":pp.borda,boxShadow:on?"0 0 0 1px var(--color-bordo)":undefined}}><span className="block h-12" style={{background:a?bannerDoTema(a,escuro?a.escuro:a.claro):x.banner}}/><span className="block p-2.5"><span className="flex items-start justify-between gap-1 font-revista text-[15px] leading-tight" style={{color:pp.primaria}}>{nomeLimpo(x.nome)}{on?<span aria-label="Selecionado">✓</span>:null}</span><span className="mt-2 flex gap-1">{[pp.primaria,pp.complementar,pp.destaque,pp.estante].map((c,i)=><span key={i} className="size-3.5 rounded-full border border-black/10" style={{background:c}}/>)}</span></span></button>})}</div><button type="button" onClick={()=>setMais(x=>!x)} className="mt-2 min-h-10 text-xs font-semibold text-bordo">{mais?"Ver menos temas":"Ver todos os temas"}</button></div>
 </div>
}
