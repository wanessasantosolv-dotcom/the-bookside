"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useClube } from "@/components/clube/Contexto";
import { anoDe, type Dados } from "@/components/clube/Conquistas";
import { dividiuOpinioes, extrasDoRetrato } from "@/components/clube/retrato";
import { generoGenerico, useClassificacoes } from "@/lib/generos";
import type { LivroSalvo } from "@/lib/perfil-store";
import { useConsulta } from "@/lib/social";

const semGeneroBase = () => undefined;
const tile = "block min-w-0 rounded-[18px] p-3.5";
const destaque = "mt-1 line-clamp-2 font-revista text-[21px] leading-tight break-words text-ameixa";

/** o retrato do grupo (o que o clube lê, o que dividiu, o que deu conversa) */
export function RetratoDoClube({ d, ano }: { d: Dados | null | undefined; ano: number | null }) {
  const { clube, membros, livros } = useClube();
  const extras = useConsulta(() => extrasDoRetrato(clube.id, membros, livros, ano), [clube.id, membros.length, livros.length, ano]);
  const lidos = useMemo(() => livros.filter((l) => l.estado === "lido" && (ano === null || anoDe(l) === ano)), [livros, ano]);
  const classificacaoDe = useClassificacoes(lidos.map((l) => l.livro as LivroSalvo), semGeneroBase);

  // o gênero que mais se repete; só vale quando aparece pelo menos duas vezes
  const generos = new Map<string, number>();
  for (const l of lidos) {
    const g = classificacaoDe(l.livro as LivroSalvo).genero;
    if (g && !generoGenerico(g)) generos.set(g, (generos.get(g) ?? 0) + 1);
  }
  const [genero, vezes] = [...generos].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  const dividiu = d ? dividiuOpinioes(lidos, d) : undefined;
  const conversado = lidos
    .map((l) => ({ l, n: extras.dados?.porLivro.get(l.livro.id) ?? 0 }))
    .filter((x) => x.n > 1)
    .sort((a, b) => b.n - a.n)[0];
  const temRetrato = vezes > 1 || !!dividiu || !!conversado;
  const livro = (id: string) => `/clubes/${clube.id}/livro/${id}`;

  return (
    <>
      {temRetrato ? (
        <section aria-label={ano === null ? "a gente até aqui" : `a gente em ${ano}`} className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2.5">
          {vezes > 1 ? (
            <div className={tile + " bg-creme-quente"}>
              <p className="text-[12px] text-cinza">o que mais lemos</p>
              <p className={destaque}>{genero}</p>
              <p className="mt-1 text-[12px] text-cinza">{vezes} de {lidos.length} livros</p>
            </div>
          ) : null}
          {dividiu ? (
            <Link href={livro(dividiu.l.id)} className={tile + " bg-[color-mix(in_srgb,var(--color-bordo)_12%,var(--color-creme-quente))]"}>
              <p className="text-[12px] text-cinza">dividiu opiniões</p>
              <p className={destaque}>{dividiu.l.livro.titulo}</p>
              <p className="mt-1 text-[12px] text-cinza">de {dividiu.min} a {dividiu.max} estrelas</p>
            </Link>
          ) : null}
          {conversado ? (
            <Link href={livro(conversado.l.id)} className={tile + " bg-rosa-claro/50"}>
              <p className="text-[12px] text-cinza">rendeu conversa</p>
              <p className={destaque}>{conversado.l.livro.titulo}</p>
              <p className="mt-1 text-[12px] text-cinza">{conversado.n} recados</p>
            </Link>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
