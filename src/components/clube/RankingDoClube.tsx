"use client";

import { Titulo } from "@/components/ui/Titulo";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { useState } from "react";
import { useDadosDoClube } from "@/components/clube/Conquistas";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { useFontesDoRanking } from "@/components/clube/dadosDoRanking";
import { calcularPlacar, type Periodo } from "@/components/clube/pontos";
import { RegrasDoRanking } from "@/components/clube/RegrasDoRanking";
import { Avatar } from "@/components/social/Pessoas";

/** Ranking do clube: a corrida de cometas, por semana, mês ou ano. */

const PERIODOS: [Periodo, string][] = [["semana", "semana"], ["mes", "mês"], ["ano", "ano"]];

function quandoZera(p: Periodo) {
  const hoje = new Date();
  if (p === "ano") return "até 31 de dez";
  const dias = p === "semana" ? 7 - ((hoje.getDay() + 6) % 7) : new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate() - hoje.getDate() + 1;
  return dias === 1 ? "zera à meia-noite" : `zera em ${dias} dias`;
}

/** como cada origem de ponto se escreve quando é uma só */
const UM: Record<string, string> = { "dias lendo": "dia lendo", recados: "recado", "reações": "reação", "livros terminados": "livro terminado", notas: "nota", resenhas: "resenha", "sugestões": "sugestão", encontros: "encontro", votos: "voto", "calhamaços": "calhamaço" };

export function RankingDoClube() {
  const { membros, livros, eu } = useClube();
  const d = useDadosDoClube();
  const fontes = useFontesDoRanking();
  const [periodo, setPeriodo] = useState<Periodo>("semana");
  const placar = d && fontes ? calcularPlacar({ periodo, membros, livros, progresso: d.progresso, fichas: d.fichas, fontes }) : null;

  const pessoa = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa ?? null;
  const nome = (id: string) => (id === eu ? "você" : (nomeCurto(pessoa(id)?.nome) || "alguém").toLowerCase());
  const lider = placar?.[0]?.pontos ?? 0;

  return (
    <section id="ranking" aria-labelledby="titulo-ranking" className="mx-auto w-full max-w-[720px] scroll-mt-16 px-4 pt-2 pb-8 lg:max-w-none lg:px-0 lg:pt-4">
      <Titulo id="titulo-ranking" destaque="na frente" className="mb-3">quem tá na frente</Titulo>
      <div className="flex items-center gap-2">
        {PERIODOS.map(([p, rotulo]) => (
          <button key={p} type="button" aria-pressed={periodo === p} onClick={() => setPeriodo(p)} className={`min-h-10 rounded-full px-4 text-[13px] font-semibold ${periodo === p ? "bg-bordo text-creme" : "bg-papel text-ameixa"}`}>
            {rotulo}
          </button>
        ))}
        <span className="ml-auto text-[12px] text-cinza">{quandoZera(periodo)}</span>
      </div>

      {!placar ? <Carregamento texto="contando os pontos…" className="py-8" /> : null}
      {placar && !lider ? <p className="mt-4 text-[13px] text-cinza">ninguém pontuou ainda. um recado já tira você da largada.</p> : null}

      {/* os pontos de cada uma, de onde vieram */}
      {placar?.length ? (
        <section aria-label="pontos de cada pessoa" className="mt-4">
          <ol className="space-y-4">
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
              return (
                <li key={p.id} className="flex items-start gap-3">
                  <Avatar pessoa={pessoa(p.id)} tamanho={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[15px] font-semibold">{nome(p.id)}</p>
                      <p className="flex-none text-[15px] font-semibold tabular-nums">{p.pontos}<span className="sr-only"> pontos</span></p>
                    </div>
                    <span aria-hidden className="mt-2 block h-2 overflow-hidden rounded-full bg-bordo/10"><span className={`block h-full rounded-full ${p.posicao === 1 ? "bg-bordo" : "bg-manteiga"}`} style={{ width: `${lider ? (p.pontos / lider) * 100 : 0}%` }} /></span>
                    {origens.some(([, n]) => n > 0) ? (
                      <p className="mt-2 text-[12px] leading-snug text-cinza">{origens.filter(([, n]) => n > 0).map(([rotulo, n]) => `${n} ${n === 1 ? UM[rotulo] ?? rotulo : rotulo}`).join(" · ")}</p>
                    ) : (
                      <p className="mt-1 text-[12px] text-cinza">ainda sem pontos neste período</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      <RegrasDoRanking />
    </section>
  );
}
