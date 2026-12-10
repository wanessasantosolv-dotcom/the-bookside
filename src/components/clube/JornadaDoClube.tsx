"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlbumDoClube } from "@/components/clube/AlbumDoClube";
import { useClube } from "@/components/clube/Contexto";
import { anoDe, selos, useDadosDoClube } from "@/components/clube/Conquistas";
import { PeriodoDoClube, useAnosDoClube } from "@/components/clube/Periodo";
import { RetratoDoClube } from "@/components/clube/RetratoDoClube";
import { QuemFazOClube } from "@/components/clube/QuemFazOClube";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Titulo } from "@/components/ui/Titulo";

/** A jornada do clube: o ano em números, as curiosidades, o álbum de selos e as pessoas. */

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

      <section className="relative mt-3 overflow-hidden rounded-[24px] bg-bordo p-5 text-creme">
        <Estrela className="pointer-events-none absolute -top-8 -right-8 size-44 text-creme/10" />
        <p className="font-revista text-[26px] leading-tight italic">{ano === null ? "o clube até aqui" : "o ano do clube"}</p>
        <p className="mt-3 flex flex-wrap gap-x-7 gap-y-2">
          {numeros.map(([n, rotulo]) => (
            <span key={rotulo}>
              <b className="block font-revista text-[38px] leading-none font-normal">{num(n)}</b>
              <span className="text-[12px] opacity-80">{rotulo}</span>
            </span>
          ))}
        </p>
        {lidos.length ? (
          <Link href={`/clubes/${clube.id}/ano${ano === null ? "" : `?ano=${ano}`}`} className="inverso mt-4 inline-flex min-h-11 items-center rounded-pill bg-creme px-5 text-[14px] font-semibold text-bordo">
            ver retrospectiva
          </Link>
        ) : (
          <p className="mt-3 text-[13px] opacity-90">a retrospectiva aparece quando o clube terminar o primeiro livro{ano === null ? "" : ` de ${ano}`}.</p>
        )}
      </section>

      <RetratoDoClube d={d} ano={ano} parte="curiosidades" />
      {listaSelos.length ? <AlbumDoClube lista={listaSelos} /> : null}
      {/* as pessoas */}
      <QuemFazOClube />
      <RetratoDoClube d={d} ano={ano} parte="pessoas" />
    </div>
  );
}
