"use client";

import Link from "next/link";
import { Suspense,useState } from "react";
import {useRouter,useSearchParams} from "next/navigation";
import {MemoriasClube} from "@/components/clube/MemoriasClube";
import { useClube } from "@/components/clube/ClubeContexto";
import { EscreverNoClube } from "@/components/clube/EscreverNoClube";
import { FeedDoClube } from "@/components/clube/FeedDoClube";

/** Conversa do clube: o mural (mensagens, fichas, encontros e leituras) num lugar só. */
function ConteudoConversa() {
  const { clube } = useClube();
  const [versao, setVersao] = useState(0);
  const router=useRouter(),params=useSearchParams(),memorias=params.get("ver")==="memorias";
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pt-5 pb-10 sm:px-5 lg:px-0 lg:pt-6">
      <header className="mb-4"><h1 className="font-revista text-[26px] text-ameixa">Conversa do clube</h1></header><div className="mb-4 flex gap-2" role="group" aria-label="Conversa e memórias">{["Conversa","Memórias"].map((v,i)=><button key={v} type="button" aria-pressed={memorias===(i===1)} onClick={()=>router.replace("/clubes/"+clube.id+"/conversa"+(i?"?ver=memorias":""),{scroll:false})} className={`min-h-10 rounded-full px-4 text-sm ${memorias===(i===1)?"bg-bordo text-creme font-semibold":"bg-papel text-cinza"}`}>{v}</button>)}</div>{memorias?<MemoriasClube/>:<><EscreverNoClube aoPublicar={() => setVersao((v) => v + 1)} />
      <div className="mt-5">
        <FeedDoClube key={versao} />
      </div>
      <p className="mt-6 text-[13px] text-cinza">
        Fichas e opiniões de cada leitura também ficam na página do livro, em{" "}
        <Link href={`/clubes/${clube.id}/livros?ver=lidos`} className="font-semibold text-bordo hover:underline">
          Estante
        </Link>
        .
      </p></>}
    </div>
  );
}

export default function ConversaDoClubePage(){return <Suspense fallback={null}><ConteudoConversa/></Suspense>}
