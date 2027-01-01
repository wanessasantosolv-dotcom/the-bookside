"use client";

import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { ConvidarPeloApp } from "@/components/clube/ConvidarPeloApp";
import { tempoJuntos } from "@/components/clube/Topo";
import { PainelContextual } from "@/components/PainelContextual";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { useState } from "react";
import { useDadosDoClube } from "@/components/clube/Conquistas";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { useFontesDoRanking } from "@/components/clube/dadosDoRanking";
import { calcularPlacar, type Periodo } from "@/components/clube/pontos";
import { RegrasDoRanking } from "@/components/clube/RegrasDoRanking";
import { Avatar } from "@/components/social/Pessoas";

/** As pessoas do clube, com os pontos de cada uma na semana, no mês ou no ano. */

const PERIODOS: [Periodo, string][] = [["semana", "esta semana"], ["mes", "este mês"], ["ano", "este ano"]];

function quandoZera(p: Periodo) {
  const hoje = new Date();
  if (p === "ano") return "até 31 de dez";
  const dias = p === "semana" ? 7 - ((hoje.getDay() + 6) % 7) : new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate() - hoje.getDate() + 1;
  return dias === 1 ? "zera à meia-noite" : `zera em ${dias} dias`;
}

/** como cada origem de ponto se escreve quando é uma só */
const UM: Record<string, string> = { "dias lendo": "dia lendo", recados: "recado", "reações": "reação", "livros terminados": "livro terminado", notas: "nota", resenhas: "resenha", "sugestões": "sugestão", encontros: "encontro", votos: "voto", "calhamaços": "calhamaço" };

export function RankingDoClube() {
  const { clube, membros, livros, eu } = useClube();
  const tempo = tempoJuntos(clube.criado_em);
  const [painel, setPainel] = useState<"convidar" | "regras" | null>(null);
  const d = useDadosDoClube();
  const fontes = useFontesDoRanking();
  const [periodo, setPeriodo] = useState<Periodo>("semana");
  const placar = d && fontes ? calcularPlacar({ periodo, membros, livros, progresso: d.progresso, fichas: d.fichas, fontes }) : null;

  const pessoa = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa ?? null;
  const nome = (id: string) => (id === eu ? "você" : nomeCurto(pessoa(id)?.nome) || pessoa(id)?.usuario || "alguém");
  const lider = placar?.[0]?.pontos ?? 0;

  return (
    <section id="ranking" aria-labelledby="titulo-ranking" className="mx-auto w-full max-w-[720px] scroll-mt-16 px-4 pt-4 pb-6 lg:max-w-none lg:px-0">
      <div className="mb-5 text-center">
        {clube.descricao?.trim() ? <p className="font-accent text-[20px] leading-snug italic [overflow-wrap:anywhere]">{clube.descricao.trim()}</p> : null}
        <p className="mt-1 text-[13px] text-cinza">{tempo.v} {tempo.r}</p>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Titulo id="titulo-ranking">quem leu mais</Titulo>
        <label className="relative flex-none"><span className="sr-only">período</span>
          <select value={periodo} onChange={(e) => setPeriodo(e.target.value as Periodo)} className="h-11 appearance-none bg-transparent pr-6 text-[14px] font-medium text-cinza">{PERIODOS.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select>
          <svg aria-hidden className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2 text-cinza" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
        </label>
      </div>

      {!placar ? <Carregamento texto="contando os pontos…" className="py-8" /> : null}
      {placar && !lider ? <p className="mt-4 text-[13px] text-cinza">ninguém pontuou ainda. um recado já tira você da largada.</p> : null}

      {/* os pontos de cada uma, de onde vieram */}
      {placar?.length ? (
        <section aria-label="pontos de cada pessoa" className="mt-4">
          <ol className="space-y-1">
            {placar.map((p) => {
              const origens: [string, number][] = [
                ["dias lendo", p.dias],
                ["recados", p.recados],
                ["reações", p.reacoes],
                ["livros terminados", p.terminou],
                ["notas", p.notas],
                ["resenhas", p.resenhas],
                ["sugestões", p.sugestoes],
                ["encontros", p.encontros],
                ["votos", p.votos],
                ["sequência", p.sequencia],
                ["calhamaços", p.calhamacos],
              ];
              const frente = !!lider && p.posicao === 1;
              const contas = origens.filter(([, n]) => n > 0).map(([rotulo, n]) => `${n} ${n === 1 ? UM[rotulo] ?? rotulo : rotulo}`).join(", ");
              const foto = <Avatar pessoa={pessoa(p.id)} tamanho={44} />, usuario = pessoa(p.id)?.usuario;
              return (
                <li key={p.id} className={frente ? `${lavado.amarelo} mb-2 flex items-center gap-4 rounded-3xl p-4` : "flex min-h-16 items-center gap-4 px-4 py-2 text-texto-post"}>
                  {usuario ? <Link href={`/u/${usuario}`} aria-label={`perfil de ${nome(p.id)}`} className="flex-none">{foto}</Link> : foto}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[15px] font-semibold">{nome(p.id)}</p>
                      <p className={`flex-none font-semibold tabular-nums ${frente ? "text-[20px] leading-none" : "text-[15px]"}`}>{p.pontos || frente ? <>{p.pontos}<span className="sr-only"> pontos</span></> : <span className="text-[13px] font-normal text-cinza">ainda não pontuou</span>}</p>
                    </div>
                    {frente ? <span aria-hidden className="mt-2 block h-2 rounded-full bg-current" /> : p.pontos ? <span aria-hidden className="mt-2 block h-2 overflow-hidden rounded-full bg-papel"><span className="block h-full rounded-full bg-[#efc45c]" style={{ width: `${(p.pontos / lider) * 100}%` }} /></span> : null}
                    {contas ? <p className={`mt-2 text-[12px] leading-snug ${frente ? "" : "text-cinza"}`}>{contas}</p> : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      <p className="mt-2 text-[12px] text-cinza">{quandoZera(periodo)}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {([["convidar", "convidar"], ["regras", "como pontuar"]] as const).map(([id, rotulo]) => <button key={id} type="button" aria-haspopup="dialog" onClick={() => setPainel(id)} className="min-h-12 rounded-full bg-papel px-4 text-[15px] font-semibold text-texto-post">{rotulo}</button>)}
      </div>
      {painel === "convidar" ? <PainelContextual titulo="convidar" aoFechar={() => setPainel(null)}><ConvidarPeloApp /></PainelContextual> : null}
      {painel === "regras" ? <PainelContextual titulo="como pontuar" aoFechar={() => setPainel(null)}><div className="mt-4"><RegrasDoRanking /></div></PainelContextual> : null}
    </section>
  );
}
