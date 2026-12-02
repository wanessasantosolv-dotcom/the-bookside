"use client";
import dynamic from "next/dynamic";
import {useRef,useEffect,useState,createContext,useContext,type ReactNode,type MouseEvent} from "react";
import {usePathname} from "next/navigation";
const Agenda=dynamic(()=>import("@/app/clubes/[id]/agenda/page"));
const Sugestoes=dynamic(()=>import("@/app/clubes/[id]/sugestoes/page"));
const Sugerir=dynamic(()=>import("@/app/clubes/[id]/sugerir/page"));
const Escolher=dynamic(()=>import("@/app/clubes/[id]/escolher/page"));
const Convite=dynamic(()=>import("@/app/clubes/[id]/convidar/page"));
const Adicionar=dynamic(()=>import("@/app/clubes/[id]/adicionar-lido/page"));
const Favoritos=dynamic(()=>import("@/app/clubes/[id]/favoritos/page"));
const nomes={agenda:"Agenda",sugestoes:"Próximas leituras",sugerir:"Sugerir livro",escolher:"Definir próxima leitura",convidar:"Convites e membros","adicionar-lido":"Adicionar leitura anterior",favoritos:"Favoritos"} as const;
type Tipo=keyof typeof nomes;
const Contexto=createContext<{abrir:(t:Tipo)=>void;fechar:(mudou?:boolean)=>void}|null>(null);
export const usePainelClube=()=>useContext(Contexto);
export function PaineisDoClube({base,children,aoAtualizar}:{base:string;children:ReactNode;aoAtualizar:()=>void}){
 const [painel,setPainel]=useState<Tipo|null>(null),[versao,setVersao]=useState(0);
 const ref=useRef<HTMLDialogElement>(null),pathname=usePathname();
 const abrir=(t:Tipo)=>setPainel(t);
 const fechar=(mudou=false)=>{setPainel(null);if(mudou){aoAtualizar();setVersao(v=>v+1)}};
 useEffect(()=>{setPainel(null)},[pathname]);
 useEffect(()=>{if(painel&&!ref.current?.open)ref.current?.showModal();else if(!painel&&ref.current?.open)ref.current.close()},[painel]);
 function clique(e:MouseEvent<HTMLDivElement>){
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const link=(e.target as Element).closest("a[href]");if(!link||link.getAttribute("target")==="_blank")return;
  const url=new URL(link.getAttribute("href")!,window.location.origin);
  if(url.origin!==window.location.origin||!url.pathname.startsWith(base+"/")||url.search)return;
  const t=url.pathname.slice(base.length+1) as Tipo;
  if(Object.prototype.hasOwnProperty.call(nomes,t)){e.preventDefault();abrir(t)}
 }
 return <div onClickCapture={clique} className="flex flex-1 flex-col min-w-0">
 <div key={versao} className="contents">{children}</div>
 {painel?<dialog ref={ref} aria-label={nomes[painel]} onCancel={e=>{e.preventDefault();fechar(true)}} className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,640px)] overflow-auto rounded-2xl border border-linha bg-creme text-ameixa p-4 sm:p-6 backdrop:bg-black/45">
 <div className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-creme pb-3 border-b border-linha"><h2 className="font-revista text-xl">{nomes[painel]}</h2><button type="button" aria-label="Fechar" className="size-10 rounded-full border border-linha text-xl" onClick={()=>fechar(true)}>×</button></div>
 <Contexto.Provider value={{abrir,fechar}}><div className="[&>div]:min-h-0 [&>form]:min-h-0">{painel==="agenda"?<Agenda/>:painel==="sugestoes"?<Sugestoes/>:painel==="sugerir"?<Sugerir/>:painel==="escolher"?<Escolher/>:painel==="convidar"?<Convite/>:painel==="adicionar-lido"?<Adicionar/>:<Favoritos/>}</div></Contexto.Provider>
 </dialog>:null}
 </div>
}
