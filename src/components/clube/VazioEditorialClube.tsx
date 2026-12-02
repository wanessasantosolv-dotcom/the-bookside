import Link from "next/link";
import {ArteClube,type ArteClubeTipo} from "@/components/clube/ArteClube";
export function VazioEditorialClube({arte,titulo,descricao,acao}:{arte:ArteClubeTipo;titulo:string;descricao:string;acao?:{href:string;texto:string}}){
 return <div className="flex min-w-0 flex-col items-center gap-3 rounded-xl bg-papel px-4 py-5 text-center sm:flex-row sm:gap-5 sm:px-6 sm:text-left">
  <ArteClube tipo={arte} className="h-28 w-32 shrink-0 sm:h-32 sm:w-36"/>
  <div className="min-w-0"><h3 className="font-revista text-xl leading-tight text-ameixa">{titulo}</h3><p className="mt-1 max-w-[44ch] text-sm leading-relaxed text-cinza">{descricao}</p>
  {acao?<Link href={acao.href} className="mt-2 inline-flex min-h-10 items-center font-semibold text-sm text-bordo">{acao.texto} <span aria-hidden className="ml-1">›</span></Link>:null}</div>
 </div>
}
