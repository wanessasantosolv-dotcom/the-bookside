"use client";

import Link from "next/link";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { useClube } from "@/components/clube/ClubeContexto";
import { LigaDosLeitores, NaMesmaPagina, PequenasGlorias, QuemLeComAGente, useConsolidar, useDadosDaLiga, useSelecaoDaLiga } from "@/components/liga/Liga";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { tirarMembro } from "@/lib/clubes";
import { useMeuId } from "@/lib/social";

/*
 * Membros, numa página contínua:
 *  celular: quem lê com a gente → liga dos leitores → pequenas glórias → na mesma página;
 *  computador: coluna principal (60%) com participantes, glórias e afinidades,
 *  coluna complementar (40%) com a liga.
 */
export default function MembrosPage() {
  const { clube, papel, identidade } = useClube();
  const eu = useMeuId();
  const router = useRouter();
  const consulta = useDadosDaLiga();
  const selecao = useSelecaoDaLiga();
  const [aba,setAba]=useState<"membros"|"ranking">("membros");
  useEffect(()=>{if(window.location.hash==="#t-liga"||new URLSearchParams(window.location.search).get("aba")==="ranking")setAba("ranking")},[]);
  useConsolidar(consulta.dados?.d, consulta.dados?.datas);

  async function sair() {
    if (!eu || !confirm(`sair do clube ${clube.nome}?`)) return;
    await tirarMembro(clube.id, eu);
    router.push("/clubes");
  }

  const acoes = (
    <>
      <Link href={`/clubes/${clube.id}/convidar`} className="flex min-h-10 items-center font-semibold text-bordo hover:underline">
        + convidar
      </Link>
      {papel === "moderadora" ? (
        <Link href={`/clubes/${clube.id}/convidar`} className="flex min-h-10 items-center text-ameixa hover:text-bordo">
          gerenciar membros
        </Link>
      ) : null}
      <button type="button" onClick={sair} className="flex min-h-10 items-center text-cinza hover:text-bordo">
        sair do clube
      </button>
    </>
  );

  if (consulta.carregando && !consulta.dados) return <Carregando texto="reunindo os leitores…" linhas={3} />;
  if (consulta.erro && !consulta.dados) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  const { d, cartas } = consulta.dados!;
  const comLiga = !identidade?.semRanking;
  const temRegistro = d.livros.some((l) => l.estado !== "sugerido") || [...(d.pessoais?.values() ?? [])].some((ls) => ls?.some((l) => l.status === "lido"));

  return <div className="space-y-6 px-4 pt-5 pb-8 sm:px-5 lg:px-0">
    <header className="flex items-center justify-between gap-3"><h1 className="font-revista text-[26px] text-ameixa">Membros</h1><Link href={`/clubes/${clube.id}/convidar`} className="rounded-full bg-bordo px-4 py-2 text-sm font-semibold text-creme">+ Convidar</Link></header>
    {comLiga?<nav aria-label="Seções dos membros" className="mx-auto flex w-fit gap-1 rounded-full bg-creme-quente p-1">{(["membros","ranking"] as const).map(a=><button key={a} type="button" aria-pressed={aba===a} onClick={()=>{setAba(a);const u=new URL(window.location.href);if(a==="ranking")u.searchParams.set("aba","ranking");else u.searchParams.delete("aba");u.hash="";window.history.replaceState(null,"",u)}} className={`min-h-10 rounded-full px-5 text-sm ${aba===a?"bg-creme font-semibold text-bordo shadow-sm":"text-cinza"}`}>{a==="membros"?"Participantes":"Ranking"}</button>)}</nav>:null}
    {aba==="ranking"&&comLiga?<div className="grid gap-6 lg:grid-cols-2 lg:gap-8">{temRegistro?<><LigaDosLeitores d={d} selecao={selecao}/><PequenasGlorias d={d} periodo={selecao.periodo}/></>:<p className="text-sm text-cinza">Nenhum registro de leitura para o ranking.</p>}</div>:<div className="grid gap-6 lg:grid-cols-2 lg:gap-8"><QuemLeComAGente cartas={cartas} acoes={papel==="moderadora"?<Link href={`/clubes/${clube.id}/convidar#gerenciar-membros`} className="text-sm font-semibold text-bordo">Gerenciar membros</Link>:null}/><NaMesmaPagina d={d}/></div>}
  </div>;

}
