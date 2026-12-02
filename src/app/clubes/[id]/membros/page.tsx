"use client";

import Link from "next/link";
import { useEffect } from "react";
import {VazioEditorialClube} from "@/components/clube/VazioEditorialClube";
import {ArteClube} from "@/components/clube/ArteClube";
import { useClube } from "@/components/clube/ClubeContexto";
import { LigaDosLeitores, NaMesmaPagina, PequenasGlorias, QuemLeComAGente, useConsolidar, useDadosDaLiga, useSelecaoDaLiga } from "@/components/liga/Liga";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";


/*
 * Membros, numa página contínua:
 *  celular: quem lê com a gente → liga dos leitores → pequenas glórias → na mesma página;
 *  computador: coluna principal (60%) com participantes, glórias e afinidades,
 *  coluna complementar (40%) com a liga.
 */
export default function MembrosPage() {
  const { clube, membros, papel, identidade } = useClube();
  const consulta = useDadosDaLiga();
  const selecao = useSelecaoDaLiga();
  useEffect(()=>{if(window.location.hash==="#t-liga"||new URLSearchParams(window.location.search).get("aba")==="ranking")requestAnimationFrame(()=>document.getElementById("ranking")?.scrollIntoView({block:"start"}))},[consulta.dados]);
  useConsolidar(consulta.dados?.d, consulta.dados?.datas);

  if (consulta.carregando && !consulta.dados) return <Carregando texto="Carregando as pessoas do clube…" linhas={3} />;
  if (consulta.erro && !consulta.dados) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  const { d, cartas } = consulta.dados!;
  const comLiga = !identidade?.semRanking;
  const temRegistro = d.livros.some((l) => l.estado !== "sugerido") || [...(d.pessoais?.values() ?? [])].some((ls) => ls?.some((l) => l.status === "lido"));

  return <div className="mx-auto w-full max-w-[1100px] space-y-5 px-4 pt-5 pb-8 sm:px-5 lg:px-0">
    <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl bg-rosa-fundo p-4 sm:p-5">
     <div className="flex min-w-0 flex-1 items-center gap-3"><ArteClube tipo="convite" className="h-20 w-24 shrink-0"/><div className="min-w-0"><h1 className="font-revista text-[26px] leading-tight text-ameixa">Membros</h1><p className="mt-1 text-xs text-cinza">{membros.length} {membros.length===1?"participante":"participantes"} no clube</p></div></div>
     <Link href={`/clubes/${clube.id}/convidar`} className="inline-flex min-h-11 items-center rounded-full bg-bordo px-4 text-sm font-semibold text-creme">+ Convidar</Link>
    </header>
    <div className={`grid min-w-0 gap-6 ${comLiga?"lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-7":""}`}>
     <section className="min-w-0 rounded-xl bg-creme-quente p-4 sm:p-5"><QuemLeComAGente cartas={cartas} acoes={papel==="moderadora"||papel==="organizadora"?<Link href={`/clubes/${clube.id}/convidar#gerenciar-membros`} className="inline-flex min-h-10 items-center text-sm font-semibold text-bordo">Gerenciar membros ›</Link>:null}/></section>
     {comLiga?<div id="ranking" className="min-w-0 space-y-5 scroll-mt-24"><section className="rounded-xl bg-creme-quente p-4 sm:p-5">{temRegistro?<LigaDosLeitores d={d} selecao={selecao}/>:<VazioEditorialClube arte="primeiro" titulo="Ranking de leitura" descricao="A classificação aparece quando os participantes registram e compartilham suas leituras."/>}</section>{temRegistro?<details className="rounded-xl border border-linha p-4"><summary className="cursor-pointer font-revista text-lg text-ameixa">Conquistas individuais</summary><div className="mt-4"><PequenasGlorias d={d} periodo={selecao.periodo}/></div></details>:null}</div>:null}
    </div>
    <NaMesmaPagina d={d}/>
  </div>;
}
