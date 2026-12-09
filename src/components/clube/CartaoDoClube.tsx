"use client";

import Link from "next/link";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { anoDe } from "@/components/clube/Conquistas";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { emOrdem, ondeEsta } from "@/components/clube/QuemFazOClube";
import styles from "@/components/perfil/carteirinha.module.css";
import { Avatar } from "@/components/social/Pessoas";
import { fichasComAntigas, fichasDoClube, type Ficha } from "@/lib/clubes";
import { lerIdentidade } from "@/lib/identidade";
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

  // escolhidos à mão, se houver; senão, as melhores médias do clube
  const media = (id: string) => {
    const l = lidos.find((x) => x.id === id)!;
    const ns = fichasComAntigas(l, (fichas.dados ?? []).filter((f) => f.clube_livro_id === id), membros).flatMap((f) => (f.nota ? [Number(f.nota)] : []));
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0;
  };
  const escolhidos = (clube.favoritos ?? []).flatMap((id) => lidos.filter((l) => l.id === id));
  const amados = (escolhidos.length ? escolhidos : lidos.filter((l) => media(l.id) >= 3.5).sort((a, b) => media(b.id) - media(a.id))).slice(0, 4);
  const banner = !clube.capa && !!lerIdentidade(clube.identidade);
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
            <div className="relative overflow-hidden rounded-[20px] bg-creme-quente">
              {toque("ver o verso do cartão do clube")}
              <div style={banner ? { background: "var(--club-banner)" } : undefined} className="pointer-events-none relative h-[120px] bg-rosa-fundo lg:h-[170px]">
                {clube.capa ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={clube.capa} alt="" className="size-full object-cover" />
                ) : null}
                <span aria-hidden className={`${virar} absolute right-3 bottom-3 bg-black/35 text-white`}>virar ↻</span>
              </div>
              <div className="pointer-events-none relative px-5 pb-5 lg:flex lg:items-end lg:gap-10 lg:px-8 lg:pb-7 [&_a]:pointer-events-auto">
                <div className="min-w-0 flex-1">
                  <div className="relative -mt-10 w-fit lg:-mt-12">{foto}</div>
                  <h1 className="mt-1.5 text-[24px] leading-[1.15] font-medium tracking-[-.025em] break-words text-ameixa lg:text-[30px]">{clube.nome}</h1>
                  <p className="text-[12.5px] text-cinza">desde {desde}</p>
                  {clube.descricao ? (
                    <p className="mt-3 font-revista text-[20px] leading-[1.3] break-words text-bordo lg:text-[24px]">{clube.descricao}</p>
                  ) : organizo ? (
                    <Link href={`/clubes/${clube.id}/ajustes`} className="mt-2 inline-flex min-h-10 items-center text-[13px] font-semibold text-bordo underline underline-offset-4">
                      escrever a frase do clube
                    </Link>
                  ) : null}
                  <Link href={`/clubes/${clube.id}/jornada#membros`} className="mt-4 flex w-fit items-center gap-3">
                    <span className="flex -space-x-2">
                      {pessoas.slice(0, 5).map((m) => (
                        <span key={m.usuario_id} className="rounded-full ring-2 ring-creme-quente">
                          <Avatar pessoa={m.pessoa} tamanho={34} />
                        </span>
                      ))}
                    </span>
                    <span className="text-[13px] font-semibold text-ameixa">
                      {membros.length} {membros.length === 1 ? "pessoa" : "pessoas"}
                    </span>
                  </Link>
                </div>
                {amados.length ? (
                  <div className="mt-5 lg:mt-0 lg:w-[440px] lg:flex-none">
                    <p className="mb-2 text-[12px] font-semibold tracking-[.02em] text-bordo uppercase">o que a gente amou</p>
                    <ul className="grid grid-cols-4 gap-2.5">
                      {amados.map((l) => (
                        <li key={l.id}>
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
            <span aria-hidden className={`${virar} absolute top-3 left-1/2 mt-0.5 -translate-x-1/2 bg-creme/15`}>virar ↻</span>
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
