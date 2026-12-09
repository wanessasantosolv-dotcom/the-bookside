"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatar } from "@/components/social/Pessoas";
import { fichasComAntigas, fichasDoClube, pessoaDaFicha, type Ficha, type LivroDoClube } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";
import { ranking, useDadosDoClube } from "@/components/clube/Conquistas";
import { Historia } from "@/components/retrospectiva/Historia";
import { telasDoClube } from "@/components/retrospectiva/telas";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const num = (n: number, casas = 1) => n.toLocaleString("pt-BR", { maximumFractionDigits: casas });
const quando = (l: LivroDoClube) => l.encerrado_em ?? l.iniciado_em ?? l.criado_em;

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="rounded-2xl bg-creme-quente px-4 py-3">
      <p className="font-revista text-[30px] leading-none text-ameixa">{valor}</p>
      <p className="mt-1 text-[12px] text-cinza">{rotulo}</p>
    </div>
  );
}

function Destaque({ titulo, l, detalhe }: { titulo: string; l: LivroDoClube; detalhe: string }) {
  return (
    <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} className="flex items-center gap-3 rounded-2xl border border-linha bg-creme-quente p-3">
      <CapaAuto livro={l.livro} className="h-[72px] w-12 flex-none rounded-[3px] shadow-sm" />
      <span className="min-w-0">
        <span className="block text-[12px] font-semibold text-cinza">{titulo}</span>
        <span className="block truncate font-revista text-[19px] leading-tight text-ameixa">{l.livro.titulo}</span>
        <span className="block text-[12px] text-cinza">{detalhe}</span>
      </span>
    </Link>
  );
}

/** A retrospectiva do clube: o que leram no ano, em números e destaques. */
export default function AnoDoClubePage() {
  const { clube, livros, encontros, membros, eu } = useClube();
  const lidosTodos = useMemo(() => livros.filter((l) => l.estado === "lido" && l.encerrado_em), [livros]);
  const anos = useMemo(() => {
    const s = new Set(lidosTodos.map((l) => new Date(l.encerrado_em!).getFullYear()));
    s.add(new Date().getFullYear());
    return [...s].sort((a, b) => b - a);
  }, [lidosTodos]);
  const hoje = new Date();
  // em janeiro, sem nada lido ainda, abre o ano anterior
  const inicial = hoje.getMonth() === 0 && !lidosTodos.some((l) => new Date(l.encerrado_em!).getFullYear() === hoje.getFullYear()) && anos[1] ? anos[1] : anos[0];
  // a jornada manda o ano escolhido no endereço
  const [ano, setAno] = useState(() => (typeof window !== "undefined" && Number(new URLSearchParams(location.search).get("ano"))) || inicial);

  const doAno = lidosTodos.filter((l) => new Date(l.encerrado_em!).getFullYear() === ano).sort((a, b) => quando(a).localeCompare(quando(b)));
  const ids = doAno.map((l) => l.id);
  const fichasDb = useConsulta(() => fichasDoClube(ids), [ids.join()]);
  const fichas: Ficha[] = useMemo(
    () => doAno.flatMap((l) => fichasComAntigas(l, (fichasDb.dados ?? []).filter((f) => f.clube_livro_id === l.id), membros)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fichasDb.dados, ids.join(), membros],
  );

  const notasDe = (id: string) => fichas.filter((f) => f.clube_livro_id === id && f.nota).map((f) => f.nota as number);
  const media = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null);
  const paginas = doAno.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const todasNotas = fichas.map((f) => f.nota).filter((n): n is number => !!n);
  const encontrosDoAno = encontros.filter((e) => new Date(e.quando).getFullYear() === ano && Date.parse(e.quando) <= Date.now());

  const comMedia = doAno.map((l) => ({ l, ns: notasDe(l.id), m: media(notasDe(l.id)) })).filter((x) => x.m !== null);
  const amado = [...comMedia].sort((a, b) => b.m! - a.m! || b.ns.length - a.ns.length)[0];
  const dividiu = comMedia
    .filter((x) => x.ns.length >= 2)
    .map((x) => ({ ...x, d: Math.max(...x.ns) - Math.min(...x.ns) }))
    .filter((x) => x.d >= 1.5)
    .sort((a, b) => b.d - a.d)[0];
  const comPaginas = doAno.filter((l) => l.livro.paginas);
  const porTamanho = [...comPaginas].sort((a, b) => (b.livro.paginas ?? 0) - (a.livro.paginas ?? 0));
  // só vale destaque se um livro for mesmo o mais longo (sem empate)
  const maior = porTamanho.length > 1 && (porTamanho[0].livro.paginas ?? 0) > (porTamanho[1].livro.paginas ?? 0) ? porTamanho[0] : undefined;

  const porPessoa = new Map<string, number>();
  for (const f of fichas) porPessoa.set(f.autor, (porPessoa.get(f.autor) ?? 0) + 1);
  const leitoras = [...porPessoa.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  // a retrospectiva em telas, igual à pessoal: um assunto por tela
  const d = useDadosDoClube();
  const [vendo, setVendo] = useState(false);
  const telas = useMemo(() => {
    if (!vendo) return [];
    const notas: Record<string, number[]> = {};
    for (const l of doAno) notas[l.id] = notasDe(l.id);
    const linhas = d ? ranking(membros, livros, d, ano) : [];
    return telasDoClube({
      ano,
      clube: clube.nome,
      lidos: doAno.map((l) => ({ id: l.id, titulo: l.livro.titulo, capa: l.livro.capa ?? null, paginas: l.livro.paginas ?? null, mes: new Date(quando(l)).getMonth() })),
      notas,
      encontros: encontrosDoAno.length,
      fichas: fichas.length,
      leitoras: [...linhas].sort((a, b) => b.leituras - a.leituras).map((x) => ({ nome: x.m.usuario_id === eu ? "você" : nomeCurto(x.m.pessoa.nome) || x.m.pessoa.usuario || "alguém", leituras: x.leituras })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendo, d, ano, ids.join(), fichas, encontrosDoAno.length, membros]);

  return (
    <div className="px-6 pt-5 lg:px-0">
      {vendo ? <Historia telas={telas} nome={`clube-${ano}`} periodo={`o ${ano} do clube`} vazio={`nenhuma leitura terminada em ${ano}.`} aoFechar={() => setVendo(false)} /> : null}
      <Link href={`/clubes/${clube.id}`} className="-ml-1 inline-flex min-h-11 items-center px-1 text-[13px] font-semibold text-bordo">
        ← Voltar
      </Link>
      <p className="mt-2 text-[13px] font-semibold text-cinza">Retrospectiva</p>
      <h2 className="font-revista text-[34px] leading-[1.05] text-ameixa">
        O {ano} do {clube.nome}
      </h2>
      {anos.length > 1 ? (
        <div role="group" aria-label="Ano" className="mt-3 flex flex-wrap gap-2">
          {anos.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={a === ano}
              onClick={() => setAno(a)}
              className={`min-h-9 rounded-pill border px-3.5 text-[13px] font-semibold ${a === ano ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
            >
              {a}
            </button>
          ))}
        </div>
      ) : null}

      {doAno.length ? (
        <button type="button" onClick={() => setVendo(true)} className="mt-5 flex w-full items-center gap-3 rounded-2xl bg-bordo p-4 text-left text-creme">
          <span aria-hidden className="grid size-11 flex-none place-items-center rounded-full bg-creme/15">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          </span>
          <span className="min-w-0">
            <span className="block text-[16px] font-semibold">Ver a retrospectiva</span>
            <span className="block text-[12.5px] opacity-85">o ano do clube em telas, para passar e compartilhar</span>
          </span>
        </button>
      ) : null}
      {!doAno.length ? (
        <p className="mt-8 rounded-2xl bg-creme-quente px-5 py-6 text-center text-[14px] text-cinza">
          Nenhuma leitura terminada em {ano} ainda. Quando o clube encerrar a primeira, ela aparece aqui.
        </p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <Numero valor={String(doAno.length)} rotulo={doAno.length === 1 ? "livro lido" : "livros lidos"} />
            <Numero valor={paginas ? num(paginas, 0) : "—"} rotulo="páginas juntas" />
            <Numero valor={String(encontrosDoAno.length)} rotulo={encontrosDoAno.length === 1 ? "encontro" : "encontros"} />
            <Numero valor={todasNotas.length ? `${num(media(todasNotas)!)} ★` : "—"} rotulo="nota média" />
          </div>

          <section aria-labelledby="linha" className="mt-8">
            <h3 id="linha" className="font-revista text-[22px] text-ameixa">
              Mês a mês
            </h3>
            <ol className="mt-3 flex gap-3 overflow-x-auto pb-2">
              {doAno.map((l) => {
                const m = media(notasDe(l.id));
                return (
                  <li key={l.id} className="w-[92px] flex-none">
                    <p className="text-[11px] font-semibold tracking-wide text-cinza uppercase">{MESES[new Date(quando(l)).getMonth()]}</p>
                    <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} className="mt-1 block">
                      <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[4px] shadow-sm" />
                      <p className="mt-1.5 line-clamp-2 text-[12px] font-semibold leading-snug text-tinta">{l.livro.titulo}</p>
                      <p className="text-[11px] text-cinza">{m !== null ? `${num(m)} ★` : "sem notas"}</p>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>

          {amado || dividiu || maior ? (
            <section aria-labelledby="destaques" className="mt-8">
              <h3 id="destaques" className="font-revista text-[22px] text-ameixa">
                Destaques
              </h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {amado ? <Destaque titulo="O mais amado" l={amado.l} detalhe={`${num(amado.m!)} ★ · ${amado.ns.length === 1 ? "1 nota" : `${amado.ns.length} notas`}`} /> : null}
                {dividiu ? <Destaque titulo="O que dividiu o clube" l={dividiu.l} detalhe={`notas de ${num(Math.min(...dividiu.ns))} a ${num(Math.max(...dividiu.ns))} ★`} /> : null}
                {maior ? <Destaque titulo="O mais longo" l={maior} detalhe={`${maior.livro.paginas} páginas`} /> : null}
              </div>
            </section>
          ) : null}

          {leitoras.length ? (
            <section aria-labelledby="fichas" className="mt-8">
              <h3 id="fichas" className="font-revista text-[22px] text-ameixa">
                Quem deixou fichas
              </h3>
              <ul className="mt-3 space-y-2">
                {leitoras.map(([autor, n]) => {
                  const p = pessoaDaFicha(autor, membros);
                  return (
                    <li key={autor} className="flex items-center gap-3">
                      <Avatar pessoa={p} tamanho={32} />
                      <span className="flex-1 text-[14px] text-tinta">{autor === eu ? "Você" : nomeCurto(p?.nome) || p?.usuario || "Alguém"}</span>
                      <span className="text-[13px] text-cinza">
                        {n} de {doAno.length}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
