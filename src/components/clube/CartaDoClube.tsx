"use client";

import Link from "next/link";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { useAmados } from "@/components/clube/OQueAmamos";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Emblema } from "@/components/clube/Emblema";
import { emOrdem } from "@/components/clube/QuemFazOClube";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import { emblemaDe, lerIdentidade, paletaDe } from "@/lib/identidade";

/*
 * A carta do clube. Na frente, quem ele é: foto ou selo, nome e frase. No verso,
 * os números e quem faz parte. No computador ela fica numa coluna ao lado.
 */

const face = "absolute inset-0 flex flex-col rounded-[24px] bg-[color-mix(in_srgb,var(--color-bordo)_12%,var(--color-creme-quente))] px-4 py-3 text-ameixa [backface-visibility:hidden]";
const canto = "grid size-10 place-items-center text-[22px] leading-none text-bordo";

/** a foto do clube; sem foto, o selo escolhido nos ajustes ou a estrela */
function Medalhao() {
  const { clube } = useClube();
  const ident = lerIdentidade(clube.identidade);
  const e = ident ? emblemaDe(ident, clube.nome) : null;
  if (clube.foto && !ident?.emblema?.noAvatar)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={clube.foto} alt="" className="size-[128px] rounded-full border-4 border-creme-quente object-cover" />;
  if (ident && e && e.formato !== "estrela") return <Emblema nome={clube.nome} e={e} paleta={paletaDe(ident)} tamanho={128} className="block" />;
  return (
    <span aria-hidden className="grid size-[128px] place-items-center rounded-full bg-creme-quente">
      <Estrela className="size-[92px] text-bordo" />
    </span>
  );
}

/** `alta` é a versão da coluna do computador: com os números e os favoritos já na frente */
export function CartaDoClube({ alta = false, semTopo = false }: { alta?: boolean; semTopo?: boolean }) {
  const amados = useAmados();
  const { clube, membros, livros, encontros, organizo, eu } = useClube();
  const [virada, setVirada] = useState(false);
  const lidos = livros.filter((l) => l.estado === "lido");
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const pessoas = emOrdem(membros, eu);
  const nome = (id: string, n: string | null | undefined) => (id === eu ? "você" : (nomeCurto(n) || "alguém").toLowerCase());
  const desde = new Date(clube.criado_em).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replace(".", "").replace(" de ", " ");
  const organiza = pessoas.filter((m) => m.papel !== "membro").map((m) => nome(m.usuario_id, m.pessoa.nome)).join(", ");
  const proximo = encontros.filter((e) => Date.parse(e.quando) > Date.now()).sort((a, b) => a.quando.localeCompare(b.quando))[0];
  const numeros: [string, string][] = [
    [String(lidos.length), lidos.length === 1 ? "livro" : "livros"],
    [paginas.toLocaleString("pt-BR"), "páginas"],
    [String(membros.length), membros.length === 1 ? "pessoa" : "pessoas"],
  ];
  const linhas: [string, string][] = [
    ["desde", desde],
    ...(organiza ? [["organiza", organiza] as [string, string]] : []),
    ["encontro", proximo ? new Date(proximo.quando).toLocaleDateString("pt-BR", { day: "numeric", month: "long" }) : "nenhum marcado"],
  ];
  const virar = (
    <button type="button" onClick={() => setVirada((v) => !v)} className="mx-auto inline-flex min-h-9 items-center px-3 text-[12px] opacity-75">
      {virada ? "voltar ↻" : "virar ↻"}
    </button>
  );
  // os números em uma linha só, separados pela estrela da marca
  const placar = (
    <ul className="flex w-full flex-wrap items-baseline justify-center gap-x-2 gap-y-1 text-[12px] text-bordo">
      {numeros.map(([n, rotulo], i) => (
        <li key={rotulo} className="flex items-baseline gap-1 whitespace-nowrap">
          {i ? <Estrela className="mr-1 size-[10px] self-center text-bordo" /> : null}
          <b className="font-revista text-[19px] font-normal">{n}</b>
          <span className="opacity-80">{rotulo}</span>
        </li>
      ))}
    </ul>
  );
  const topo = semTopo ? null : (
    <div className="flex items-center justify-between">
      <Link href="/juntos" aria-label="Voltar para seus clubes" className={`${canto} -ml-2`}>←</Link>
      <Link href={`/clubes/${clube.id}/ajustes`} aria-label="Ajustes do clube" className={`${canto} -mr-2`}>⋯</Link>
    </div>
  );
  return (
    <section aria-label={`carta do clube ${clube.nome}`} className={`[perspective:1400px] ${alta ? (amados.length ? "h-[calc(100dvh-24px)] min-h-[600px]" : "h-[calc(100dvh-24px)] min-h-[520px]") : "h-[360px]"}`}>
      {/* tocar em qualquer parte vira; os links e o botão continuam funcionando sozinhos */}
      <div
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest("a,button")) setVirada((v) => !v);
        }}
        className={`relative h-full cursor-pointer transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none ${virada ? "[transform:rotateY(180deg)]" : ""}`}
      >
        <div inert={virada} className={`${face} text-center`}>
          {topo}
          <div className={`flex min-h-0 flex-1 flex-col items-center ${alta ? "justify-evenly" : "justify-center"}`}>
            <div className="flex w-full flex-col items-center">
            <Medalhao />
            <h1 style={{ fontStyle: "normal" }} className="nome-do-clube mt-4 line-clamp-2 text-[26px] leading-tight break-words text-bordo">{clube.nome}</h1>
            {clube.descricao ? (
              <p className="mt-1 line-clamp-2 text-[13px] opacity-80">{clube.descricao}</p>
            ) : organizo ? (
              <Link href={`/clubes/${clube.id}/ajustes`} className="mt-1 text-[13px] underline underline-offset-4 opacity-80">escrever a frase do clube</Link>
            ) : null}
            </div>
            {alta ? placar : null}
            {alta ? (
              <Link href={`/clubes/${clube.id}/jornada#membros`} aria-label="Quem faz parte do clube" className="flex w-full justify-center gap-2">
                {pessoas.slice(0, 4).map((m) => (
                  <span key={m.usuario_id} className="flex w-[54px] flex-col items-center gap-1 text-[11px]">
                    <Avatar pessoa={m.pessoa} tamanho={40} />
                    <span className="max-w-full truncate">{nome(m.usuario_id, m.pessoa.nome)}</span>
                  </span>
                ))}
                {pessoas.length > 4 ? <span className="grid size-10 place-items-center rounded-full border border-bordo/30 text-[12px]">+{pessoas.length - 4}</span> : null}
              </Link>
            ) : null}
            {alta && amados.length ? (
              <div className="w-full">
                <p className="font-revista text-[15px] italic">os favoritos</p>
                <ul className="mt-2 flex justify-center gap-2">
                  {amados.map((l) => (
                    <li key={l.id}>
                      <Link href={`/clubes/${clube.id}/livro/${l.id}`} aria-label={l.livro.titulo} className="block">
                        <CapaAuto livro={l.livro} className="h-[102px] w-[68px] rounded-[5px] shadow-md" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          {virar}
        </div>
        <div inert={!virada} className={`${face} [transform:rotateY(180deg)]`}>
          <p className="font-revista text-[18px] italic">sobre o clube</p>
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-4">
            {placar}
            <Link href={`/clubes/${clube.id}/jornada#membros`} aria-label="Quem faz parte do clube" className="flex justify-center gap-3">
              {pessoas.slice(0, 4).map((m) => (
                <span key={m.usuario_id} className="flex w-[52px] flex-col items-center gap-1 text-[11px]">
                  <Avatar pessoa={m.pessoa} tamanho={34} />
                  <span className="max-w-full truncate">{nome(m.usuario_id, m.pessoa.nome)}</span>
                </span>
              ))}
              {pessoas.length > 4 ? <span className="grid size-[34px] place-items-center rounded-full border border-bordo/30 text-[12px]">+{pessoas.length - 4}</span> : null}
            </Link>
            <dl>
              {linhas.map(([rotulo, valor]) => (
                <div key={rotulo} className="flex justify-between gap-3 border-b border-bordo/20 py-1.5 text-[12.5px]">
                  <dt className="opacity-70">{rotulo}</dt>
                  <dd className="min-w-0 truncate">{valor}</dd>
                </div>
              ))}
            </dl>
          </div>
          {virar}
        </div>
      </div>
    </section>
  );
}
