"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { EstanteColetiva } from "@/components/clube/HomeEditorial";
import {VazioEditorialClube} from "@/components/clube/VazioEditorialClube";
import { useState } from "react";
import { useClube } from "@/components/clube/ClubeContexto";
import {ErroOuFalta} from "@/components/social/Estados";
import { ProximasDoClube, useLivrosDoClube } from "@/components/clube/Proximas";
import { fichasComAntigas, fichasDoClube, livrosDoClube, media, organiza, type LivroDoClube } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

/*
 * Livros do clube, num lugar só: Próximas (sugestões e o jeito de escolher),
 * Lidos (a estante do clube, com a meta e a jornada) e Favoritos.
 */

const SECOES = [
  { id: "proximas", nome: "Próximas" },
  { id: "lidos", nome: "Lidos" },
  { id: "favoritos", nome: "Favoritos" },
] as const;
type Secao = (typeof SECOES)[number]["id"];

const linkLinha = "flex min-h-12 items-center justify-between gap-3 border-t border-linha text-[14px] text-ameixa hover:text-bordo";

function Grade({ livros, clubeId }: { livros: LivroDoClube[]; clubeId: string }) {
  const [vista,setVista]=useState<"estante"|"grade">("estante");
  return <><div className="mb-3 flex justify-end gap-1" role="group" aria-label="Visualização dos livros">{(["estante","grade"] as const).map(v=><button key={v} type="button" aria-pressed={vista===v} onClick={()=>setVista(v)} className={`min-h-9 rounded-full px-3 text-xs capitalize ${vista===v?"bg-bordo text-creme":"bg-papel text-cinza"}`}>{v}</button>)}</div>{vista==="estante"?<EstanteColetiva livros={livros} clubeId={clubeId} mostrarTitulos/>:(
    <ul className="grid grid-cols-4 gap-3 sm:grid-cols-5 lg:grid-cols-6">
      {livros.map((l) => (
        <li key={l.id}>
          <Link href={`/clubes/${clubeId}/livro/${l.id}`} className="group block">
            <CapaAuto livro={l.livro} className="w-full transition-transform group-hover:-translate-y-0.5 [&>span:last-child]:hidden" />
            <span className="mt-1 line-clamp-2 block text-[12px] leading-tight text-tinta-suave group-hover:text-bordo">{l.livro.titulo}</span>
          </Link>
        </li>
      ))}
    </ul>
  )}</>;
}

function Lidos() {
  const { clube, papel } = useClube();
  const consulta = useLivrosDoClube();
  const ano = String(new Date().getFullYear());
  const lidos = useMemo(
    () => (consulta.dados ?? []).filter((l) => l.estado === "lido").sort((a, b) => (b.encerrado_em ?? b.criado_em).localeCompare(a.encerrado_em ?? a.criado_em)),
    [consulta.dados],
  );
  const noAno = lidos.filter((l) => (l.encerrado_em ?? "").startsWith(ano)).length;
  const meta = Number((clube.metas as Record<string, number> | null | undefined)?.[ano]) || null;
  if (consulta.carregando && !consulta.dados) return <div aria-busy className="h-40 animate-pulse rounded-[16px] bg-papel" />;
  if(consulta.erro)return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar}/>;
  return (
    <div>
      <p className="text-[13px] text-cinza tabular-nums">
        {lidos.length} {lidos.length === 1 ? "livro lido" : "livros lidos"} pelo clube · {meta ? `${noAno} de ${meta} em ${ano}` : `${noAno} em ${ano}`}
      </p>
      {meta ? (
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-papel" role="progressbar" aria-valuenow={Math.min(100, Math.round((noAno / meta) * 100))} aria-valuemin={0} aria-valuemax={100} aria-label={`Meta de ${ano}`}>
          <span className="block h-full rounded-full bg-bordo" style={{ width: `${Math.min(100, (noAno / meta) * 100)}%` }} />
        </span>
      ) : null}
      <div className="mt-4">{lidos.length ? <Grade livros={lidos} clubeId={clube.id} /> : <VazioEditorialClube arte="estante" titulo="A estante de leituras concluídas" descricao="Os livros aparecem aqui assim que o clube concluir uma leitura." acao={organiza(papel)?{href:`/clubes/${clube.id}/adicionar-lido`,texto:"Adicionar uma leitura anterior"}:undefined}/>}</div>
      <details className="mt-6 rounded-xl border border-linha p-3"><summary className="cursor-pointer text-sm font-semibold text-bordo">Histórico e opções da estante</summary><nav aria-label="Mais sobre os livros do clube" className="mt-3 border-b border-linha">
        <Link href={`/clubes/${clube.id}/biblioteca`} className={linkLinha}>
          Estante completa, com filtros <span aria-hidden>›</span>
        </Link>
        <Link href={`/clubes/${clube.id}/jornada`} className={linkLinha}>
          Jornada e retrospectiva do clube <span aria-hidden>›</span>
        </Link>
        {organiza(papel) ? (
          <>
            <Link href={`/clubes/${clube.id}/adicionar-lido`} className={linkLinha}>
              Adicionar um livro que o clube já leu <span aria-hidden>›</span>
            </Link>
            <Link href={`/clubes/${clube.id}/importar`} className={linkLinha}>
              Importar histórico de leituras <span aria-hidden>›</span>
            </Link>
          </>
        ) : null}
      </nav></details>
    </div>
  );
}

function Favoritos() {
  const { clube, membros, papel } = useClube();
  const consulta = useConsulta(async () => {
    const livros = await livrosDoClube(clube.id);
    const lidos = livros.filter((l) => l.estado === "lido");
    if (clube.favoritos?.length) return { manual: true, livros: clube.favoritos.map((id) => lidos.find((l) => l.id === id)).filter((l): l is LivroDoClube => !!l) };
    const fichas = await fichasDoClube(lidos.map((l) => l.id));
    const notas = lidos
      .map((l) => ({ l, m: media(fichasComAntigas(l, fichas.filter((f) => f.clube_livro_id === l.id), membros).map((f) => f.nota)) }))
      .filter((x) => (x.m ?? 0) >= 4)
      .sort((a, b) => (b.m ?? 0) - (a.m ?? 0));
    return { manual: false, livros: notas.slice(0, 12).map((x) => x.l) };
  }, [clube.id, clube.favoritos?.join()]);
  if (consulta.carregando && !consulta.dados) return <div aria-busy className="h-40 animate-pulse rounded-[16px] bg-papel" />;
  if(consulta.erro)return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar}/>;
  const d = consulta.dados;
  return (
    <div>
      <p className="text-[13px] text-cinza">{d?.manual ? "Escolhidos pelo clube" : "Os livros com nota 4 ou mais nas fichas do clube"}</p>
      <div className="mt-4">{d?.livros.length ? <Grade livros={d.livros} clubeId={clube.id} /> : <VazioEditorialClube arte="primeiro" titulo="Os favoritos do clube" descricao="As leituras mais bem avaliadas aparecem aqui depois que os membros preencherem as fichas."/>}</div>
      {organiza(papel) ? (
        <Link href={`/clubes/${clube.id}/favoritos`} className={`mt-6 ${linkLinha} border-b`}>
          Escolher os favoritos à mão <span aria-hidden>›</span>
        </Link>
      ) : null}
    </div>
  );
}

function Conteudo() {
  const { clube } = useClube();
  const router = useRouter();
  const params = useSearchParams();
  const ver = (SECOES.some((s) => s.id === params.get("ver")) ? params.get("ver") : "proximas") as Secao;
  return (
    <div className="mx-auto w-full max-w-[940px] px-4 pt-5 pb-10 sm:px-5 lg:px-0 lg:pt-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2"><h1 className="font-revista text-[26px] text-ameixa">Estante do clube</h1><Link href={`/clubes/${clube.id}/biblioteca`} className="min-h-10 content-center text-xs font-semibold text-bordo">Todos os livros e filtros ›</Link></header>
      <div role="tablist" aria-label="Livros do clube" className="flex flex-wrap gap-2">
        {SECOES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={ver === s.id}
            onClick={() => router.replace(`/clubes/${clube.id}/livros${s.id === "proximas" ? "" : `?ver=${s.id}`}`, { scroll: false })}
            className={`min-h-10 rounded-full px-4 text-[13px] ${ver === s.id ? "bg-ameixa font-semibold text-creme" : "bg-papel text-tinta-suave hover:text-ameixa"}`}
          >
            {s.nome}
          </button>
        ))}
      </div>
      <div className="mt-5" role="tabpanel">
        {ver === "proximas" ? <ProximasDoClube /> : ver === "lidos" ? <Lidos /> : <Favoritos />}
      </div>
    </div>
  );
}

export default function LivrosDoClubePage() {
  return (
    <Suspense fallback={null}>
      <Conteudo />
    </Suspense>
  );
}
