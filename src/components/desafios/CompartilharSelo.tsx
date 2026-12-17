"use client";
import { useEffect, useRef, useState } from "react";
import { ALTURA, Painel } from "@/components/compartilhar/Painel";
import { temaApp } from "@/lib/temas";
import { unidade, type Desafio } from "@/lib/desafios";
import { SeloIlustrado } from "./SeloIlustrado";

/** A arte contém apenas os dados escolhidos pela pessoa; nunca convite, mural ou membros. */
export function CompartilharSelo({ d, fechar }: { d: Desafio; fechar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [incluirNome, setIncluirNome] = useState(d.visibilidade === "publico");
  const tema = temaApp(d.config?.tema);
  const data = d.meuParticipante?.concluido_em;
  const mes = data ? new Date(data).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "") : "";
  const titulo = incluirNome ? d.titulo : "meu desafio de leitura";
  useEffect(() => { const el = dialogo.current; el?.showModal(); return () => el?.close(); }, []);
  return <dialog ref={dialogo} onCancel={e => { e.preventDefault(); fechar(); }} aria-label="Compartilhar conquista"
    className="m-auto max-h-[92dvh] w-[calc(100%_-_24px)] max-w-[460px] overflow-y-auto rounded-3xl bg-creme p-5 text-ameixa backdrop:bg-black/50">
    <header className="flex items-center justify-between gap-3"><h2 className="font-revista text-2xl">meu selo conquistado</h2><button type="button" onClick={fechar} className="min-h-11 text-sm font-semibold text-bordo">fechar</button></header>
    <label className="my-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={incluirNome} onChange={e => setIncluirNome(e.target.checked)} className="accent-bordo" /> Incluir o nome do desafio na imagem</label>
    <p className="text-xs text-cinza">A imagem não inclui convites, nomes de outros leitores nem mensagens do mural.</p>
    <Painel nome="conquista-literaria" versao={`${d.id}-${data}-${incluirNome}`} corInicial={tema ? "capa" : "vinho"} corDaCapa={tema?.claro.primaria} permitirCopiar arte={({ref,pal,formato}) => (
      <div ref={ref} style={{ width:360,height:ALTURA[formato],background:pal.fundo,color:pal.texto,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:28,textAlign:"center",position:"relative",overflow:"hidden" }}>
        <div aria-hidden style={{position:"absolute",inset:15,border:`1px solid ${pal.acento}`,borderRadius:16,opacity:.5}}/>
        <p style={{fontSize:12,letterSpacing:"0.16em",fontWeight:700,color:pal.acento,marginBottom:18}}>DESAFIO CONCLUÍDO</p>
        <div style={{width:formato==="story"?136:106}}><SeloIlustrado d={d} carimbo={mes} /></div>
        <p className="font-revista" style={{fontSize:titulo.length>55?23:30,lineHeight:1.15,marginTop:18,maxWidth:300,overflowWrap:"anywhere"}}>{titulo}</p>
        <p style={{fontSize:16,fontWeight:600,color:pal.acento,marginTop:9}}>{d.meta.toLocaleString("pt-BR")} {d.config?.filtro === "autor-novo" ? (d.meta===1?"autor novo":"autores novos") : unidade[d.tipo][d.meta===1?0:1]}{d.config?.juntos?" · meta coletiva":""}</p>
        {data?<p style={{fontSize:12,marginTop:8}}>{new Date(data).toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</p>:null}
        <p className="font-revista" style={{fontSize:20,marginTop:formato==="story"?32:20,color:pal.acento}}>the bookside.</p>
      </div>
    )} />
  </dialog>;
}
