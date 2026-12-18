"use client";
import { useEffect, useRef, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { MapaInterativo } from "@/components/numeros/MapaInterativo";
import { bandeira, extremosDeNota } from "@/lib/destaques-leitura";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import type { Tela } from "./telas";

type Livro = NonNullable<NonNullable<Tela["celeste"]>["mesesCapas"]>[number]["livros"][number];
function Capas({livros}:{livros:Livro[]}) {
  return <ul className="flex min-w-0 gap-3 overflow-x-auto pb-3 lg:flex-wrap">{livros.map(l=><li key={l.id} className="w-[80px] flex-none"><CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-full"/><p className="mt-1 text-xs leading-tight">{l.titulo}</p></li>)}</ul>;
}
export function DetalhesRetro({t,detalhe,fechar}:{t:Tela;detalhe:"mapa"|number;fechar:()=>void}) {
  const paises=t.celeste?.paises??[];
  const [nome,setNome]=useState(paises[0]?.nome);
  const pais=paises.find(p=>p.nome===nome)??paises[0];
  const mes=typeof detalhe==="number"?t.celeste?.mesesCapas?.[detalhe]:undefined;
  const e=extremosDeNota(mes?.livros??[]);
  const ref=useRef<HTMLButtonElement>(null);
  useEffect(()=>{ref.current?.focus();},[]);
  return <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-5">
    <section role="dialog" aria-modal="true" aria-label={mes?.mes??"Países lidos"} className="max-h-[90dvh] w-full max-w-[700px] overflow-y-auto rounded-t-3xl bg-creme p-5 text-ameixa sm:rounded-3xl sm:p-7">
      <header className="mb-4 flex items-center justify-between gap-3"><h2 className="font-revista text-3xl">{mes?.mes??"seu passaporte literário"}</h2><button ref={ref} type="button" aria-label="Fechar detalhes" onClick={fechar} className="grid size-11 shrink-0 place-items-center rounded-full border border-current/30 text-xl">×</button></header>
      {detalhe==="mapa"?<>
        <MapaInterativo paises={paises} selecionar={p=>setNome(p.nome)} selecionado={nome} destaque="var(--color-bordo)" />
        <div className="my-3 flex flex-wrap gap-2">{paises.map(p=><button key={p.nome} type="button" aria-pressed={nome===p.nome} onClick={()=>setNome(p.nome)} className="rounded-full border border-current/30 px-3 py-2 text-sm aria-pressed:font-bold aria-pressed:bg-bordo aria-pressed:text-creme">{bandeira(p.codigo)} {p.nome} · {p.qtd}</button>)}</div>
        {pais?<section aria-live="polite"><h3 className="mb-2 font-semibold">{bandeira(pais.codigo)} {pais.nome} · {pais.qtd} {pais.qtd===1?"livro":"livros"}</h3><Capas livros={pais.livros}/><p className="text-sm opacity-80">{[...new Set(pais.livros.map(l=>l.autor).filter(Boolean))].join(" · ")}</p></section>:null}
      </>:mes?<><p className="mb-2 text-sm">{mes.livros.length} livros concluídos</p><Capas livros={mes.livros}/><div className="mt-4 grid gap-4 sm:grid-cols-2">{[{rotulo:"maior nota",livros:e.melhores,nota:e.maior},{rotulo:"menor nota",livros:e.menores,nota:e.menor}].filter(g=>g.livros.length).map(g=><section key={g.rotulo} aria-label={g.rotulo} className="min-w-0 rounded-xl border border-current/20 p-3"><p className="mb-2 flex items-center justify-between font-semibold">{g.rotulo}<span className="flex items-center gap-1"><Estrela className="size-4"/>{g.nota?.toLocaleString("pt-BR")} de 5</span></p><Capas livros={g.livros}/>{g.livros.length>1?<p className="text-xs">{g.livros.length} livros empatados</p>:null}</section>)}</div></>:null}
    </section>
  </div>;
}
