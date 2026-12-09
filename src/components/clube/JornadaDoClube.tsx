"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { useClube } from "@/components/clube/Contexto";
import { anoDe, GradeSelos, selos, useDadosDoClube } from "@/components/clube/Conquistas";
import { PeriodoDoClube, useAnosDoClube } from "@/components/clube/Periodo";
import { RetratoDoClube } from "@/components/clube/RetratoDoClube";
import { QuemFazOClube } from "@/components/clube/QuemFazOClube";
import { Titulo } from "@/components/ui/Titulo";

/**
 * A jornada do clube: só o que é do clube inteiro. A retrospectiva vem na frente;
 * depois quem faz o clube, o retrato do grupo e o jeitinho de cada pessoa.
 */

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const num = (n: number) => n.toLocaleString("pt-BR");
const quando = (l: { encerrado_em?: string | null; criado_em: string }) => l.encerrado_em ?? l.criado_em;

export function JornadaDoClube() {
  const { clube, membros, livros, encontros } = useClube();
  const d = useDadosDoClube();
  const anos = useAnosDoClube(livros);
  const [ano, setAno] = useState<number | null>(() => new Date().getFullYear());

  const lidos = useMemo(() => livros.filter((l) => l.estado === "lido" && (ano === null || anoDe(l) === ano)).sort((a, b) => quando(a).localeCompare(quando(b))), [livros, ano]);
  const listaSelos = useMemo(() => (d ? selos(clube, membros, livros, encontros, d) : []), [d, clube, membros, livros, encontros]);
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const nEncontros = encontros.filter((e) => Date.parse(e.quando) <= Date.now() && (ano === null || new Date(e.quando).getFullYear() === ano)).length;
  const ganhos = listaSelos.filter((s) => s.valor >= s.meta).length;
  const numeros = [
    [lidos.length, lidos.length === 1 ? "livro" : "livros"],
    [paginas, "páginas"],
    [nEncontros, nEncontros === 1 ? "encontro" : "encontros"],
  ] as const;

  return (
    <div className="mx-auto w-full max-w-[760px] px-6 pt-5 pb-8 lg:px-0">
      <header className="flex items-center justify-between gap-3">
        <Titulo nivel="tela">nossa jornada</Titulo>
        <PeriodoDoClube anos={anos} ano={ano} onMudar={setAno} />
      </header>

      <section className="mt-3 rounded-2xl bg-bordo p-5 text-creme">
        <p className="font-revista text-[28px] leading-tight text-manteiga italic">o ano do clube em livros</p>
        {lidos.length ? (
          <>
            <p className="mt-1.5 text-[13px] opacity-90">{ano === null ? "a retrospectiva do ano mais recente, para ver e mandar no grupo" : `a retrospectiva de ${ano}, para ver e mandar no grupo`}</p>
            <Link href={`/clubes/${clube.id}/ano${ano === null ? "" : `?ano=${ano}`}`} className="inverso mt-4 inline-flex min-h-11 items-center rounded-pill bg-manteiga px-5 text-[14px] font-semibold text-bordo">
              ver retrospectiva
            </Link>
          </>
        ) : (
          <p className="mt-1.5 text-[13px] opacity-90">aparece quando o clube terminar o primeiro livro{ano === null ? "" : ` de ${ano}`}.</p>
        )}
      </section>

      <p className="mt-5 flex flex-wrap justify-center gap-x-4 text-[14px] text-cinza">
        {numeros.map(([n, rotulo]) => (
          <span key={rotulo}>
            <b className="text-[22px] font-semibold text-ameixa">{num(n)}</b> {rotulo}
          </span>
        ))}
      </p>

      {lidos.length ? (
        <>
          <Titulo className="mt-8">o que lemos</Titulo>
          <ol className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
            {lidos.map((l) => {
              const notas = d?.fichas.filter((f) => f.clube_livro_id === l.id && f.nota).map((f) => Number(f.nota)) ?? [];
              const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
              return (
                <li key={l.id}>
                  <Link href={`/clubes/${clube.id}/livro/${l.id}`} aria-label={l.livro.titulo} className="block">
                    <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[4px] shadow-sm" />
                    <span className="mt-1 block text-[12px] text-cinza">
                      {MESES[new Date(quando(l)).getMonth()]}
                      {media !== null ? ` · ${media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ★` : ""}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      ) : null}

      <QuemFazOClube />
      <RetratoDoClube d={d} ano={ano} />

      {listaSelos.length ? (
        <details className="mt-8 border-t border-linha pt-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
            <span className="text-[15px] font-semibold text-ameixa">
              selos do clube <span className="text-[13px] font-normal text-cinza">{ganhos} de {listaSelos.length}</span>
            </span>
            <span className="text-[13px] font-semibold text-bordo">ver ›</span>
          </summary>
          <div className="mt-3">
            <GradeSelos lista={listaSelos} />
          </div>
        </details>
      ) : null}
    </div>
  );
}
