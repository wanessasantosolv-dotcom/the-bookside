"use client";

import Link from "next/link";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { anoDe } from "@/components/clube/Conquistas";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { emOrdem, ondeEsta } from "@/components/clube/QuemFazOClube";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import styles from "@/components/perfil/carteirinha.module.css";
import { Avatar } from "@/components/social/Pessoas";
import { fichasComAntigas, fichasDoClube, type Ficha } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

/*
 * O perfil do clube, no mesmo estilo da carteirinha pessoal: capa, foto, frase,
 * quem está nele e o que amou; tocar vira e mostra o verso. Aparece na primeira aba.
 */

const redondo = "absolute top-2.5 z-10 grid size-10 place-items-center rounded-full bg-creme/90 text-lg text-bordo shadow-sm";

export function CartaoDoClube({ foto }: { foto: React.ReactNode }) {
  const { clube, membros, livros, organizo, progresso, lendo: atual, encontros, eu } = useClube();
  const [virada, setVirada] = useState(false);
  const lidos = livros.filter((l) => l.estado === "lido");
  const lendo = livros.find((l) => l.estado === "lendo");
  const ano = new Date().getFullYear();
  const noAno = lidos.filter((l) => anoDe(l) === ano).length;
  const ids = lidos.map((l) => l.id);
  const fichas = useConsulta(() => (ids.length ? fichasDoClube(ids) : Promise.resolve([] as Ficha[])), [ids.join()]);

  // o que o clube amou: as maiores médias, sem escolha à mão
  const media = (id: string) => {
    const l = lidos.find((x) => x.id === id)!;
    const ns = fichasComAntigas(l, (fichas.dados ?? []).filter((f) => f.clube_livro_id === id), membros).flatMap((f) => (f.nota ? [Number(f.nota)] : []));
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0;
  };
  const amados = lidos.filter((l) => media(l.id) > 0).sort((a, b) => media(b.id) - media(a.id)).slice(0, 4);
  const desde = new Date(clube.criado_em).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const pessoas = emOrdem(membros, eu);
  const nome = (id: string, n?: string | null) => (id === eu ? "você" : nomeCurto(n) || "alguém");
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const organiza = pessoas.filter((m) => m.papel !== "membro").map((m) => nome(m.usuario_id, m.pessoa.nome)).join(", ");
  const proximo = encontros.filter((e) => Date.parse(e.quando) > Date.now()).sort((a, b) => a.quando.localeCompare(b.quando))[0];
  const linhas = [
    ...(lendo ? [["lendo", lendo.livro.titulo]] : []),
    ...(noAno ? [[`em ${ano}`, `${noAno} ${noAno === 1 ? "livro" : "livros"}`]] : []),
    ...(paginas ? [["juntas", `${paginas.toLocaleString("pt-BR")} páginas`]] : []),
    ...(organiza ? [["organiza", organiza]] : []),
    ...(proximo ? [["encontro", new Date(proximo.quando).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })]] : []),
  ];
  const toque = (rotulo: string) => <button type="button" aria-label={rotulo} onClick={() => setVirada((v) => !v)} className="absolute inset-0 z-0 rounded-[20px]" />;
  const virar = "pointer-events-none flex h-8 items-center rounded-full px-3 text-[13px] font-semibold backdrop-blur-sm";

  return (
    <div className="mx-auto w-full max-w-[1000px] px-5 pt-3 lg:px-0 lg:pt-6">
      <section aria-label={`cartão do clube ${clube.nome}`} className="relative [perspective:1400px]">
        <Link href="/comunidade" aria-label="Voltar para seus clubes" className={`${redondo} left-3`}>
          ←
        </Link>
        <Link href={`/clubes/${clube.id}/ajustes`} aria-label="Ajustes do clube" className={`${redondo} right-3`}>
          ⋯
        </Link>
        <div className={styles.cartao} data-virada={virada}>
          {/* frente */}
          <div inert={virada} className={`grid ${styles.lado} ${styles.frente}`}>
            {/* a carteirinha na cor do clube: o selo é a estrela, sem foto de capa */}
            <div className="relative flex min-w-0 flex-col justify-center overflow-hidden rounded-[20px] bg-bordo text-creme">
              {toque("ver o verso do cartão do clube")}
              <span aria-hidden className={`${virar} absolute top-3.5 right-[60px] bg-creme/15`}>virar ↻</span>
              <div className="pointer-events-none relative px-5 pt-16 pb-5 lg:flex lg:items-center lg:gap-10 lg:px-8 lg:pb-7 [&_a]:pointer-events-auto">
                <div className="flex min-w-0 flex-1 flex-col items-center text-center sm:flex-row sm:gap-6 sm:text-left">
                  <div className="flex-none">{foto}</div>
                  <div className="min-w-0 max-w-full">
                    <h1 className="nome-do-clube mt-2 text-[27px] leading-[1.12] break-words sm:mt-0 lg:text-[32px]">{clube.nome}</h1>
                    {clube.descricao ? (
                      <p className="mt-2 font-revista text-[19px] leading-[1.3] break-words italic">{clube.descricao}</p>
                    ) : organizo ? (
                      <Link href={`/clubes/${clube.id}/ajustes`} className="mt-1 inline-flex min-h-10 items-center text-[13px] font-semibold underline underline-offset-4">
                        escrever a frase do clube
                      </Link>
                    ) : null}
                    <p className="mt-1.5 flex items-center justify-center gap-1.5 text-[12px] opacity-75 sm:justify-start"><Estrela className="size-2.5" />desde {desde}</p>
                    <Link href={`/clubes/${clube.id}/jornada#membros`} className="mt-3 inline-flex items-center gap-3">
                      <span className="flex -space-x-2">
                        {pessoas.slice(0, 5).map((m) => (
                          <span key={m.usuario_id} className="rounded-full ring-2 ring-bordo">
                            <Avatar pessoa={m.pessoa} tamanho={30} />
                          </span>
                        ))}
                      </span>
                      <span className="text-[13px] font-semibold">
                        {membros.length} {membros.length === 1 ? "pessoa" : "pessoas"}
                      </span>
                    </Link>
                  </div>
                </div>
                {amados.length ? (
                  <div className="mt-5 flex flex-col items-center border-t border-creme/20 pt-4 lg:mt-0 lg:flex-none lg:items-start lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-[.1em] text-manteiga uppercase"><Estrela className="size-3" />o que a gente amou</p>
                    <ul className="flex gap-2">
                      {amados.map((l) => (
                        <li key={l.id} className="w-[52px] lg:w-[64px]">
                          <Link href={`/clubes/${clube.id}/livro/${l.id}`} aria-label={l.livro.titulo} className="block">
                            <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[4px] shadow-sm [&>span:last-child]:hidden" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
          {/* verso */}
          <div inert={!virada} className={`relative flex min-w-0 flex-col overflow-hidden rounded-[20px] bg-bordo p-5 pt-16 text-creme lg:p-8 lg:pt-16 ${styles.lado} ${styles.verso}`}>
            {toque("ver a frente do cartão do clube")}
            <span aria-hidden className={`${virar} absolute top-3.5 right-[60px] bg-creme/15`}>virar ↻</span>
            <div className="pointer-events-none relative flex flex-1 flex-col justify-between gap-6 lg:flex-row lg:gap-10">
              <div className="min-w-0 flex-1">
                <p className="font-revista text-[22px] italic">quem está aqui</p>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {pessoas.slice(0, 8).map((m) => {
                    const p = progresso.find((x) => x.usuario_id === m.usuario_id);
                    return (
                      <li key={m.usuario_id} className="flex min-w-0 items-center gap-2.5">
                        <Avatar pessoa={m.pessoa} tamanho={32} />
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-semibold">{nome(m.usuario_id, m.pessoa.nome)}</span>
                          {atual ? <span className="block truncate text-[11.5px] opacity-75">{ondeEsta(p?.numero, p?.status, atual.livro.paginas)}</span> : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {pessoas.length > 8 ? <p className="mt-2 text-[12px] opacity-75">e mais {pessoas.length - 8}</p> : null}
              </div>
              {linhas.length ? (
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] content-end gap-x-[18px] gap-y-2 border-t border-creme/20 pt-4 text-[15px] leading-snug lg:w-[340px] lg:flex-none lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                  {linhas.map(([rotulo, valor]) => (
                    <div key={rotulo} className="contents">
                      <dt className="text-manteiga">{rotulo}</dt>
                      <dd className="break-words">{valor}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
