"use client";

import { Titulo } from "@/components/ui/Titulo";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { useState } from "react";
import { useDadosDoClube } from "@/components/clube/Conquistas";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { useFontesDoRanking } from "@/components/clube/dadosDoRanking";
import { calcularPlacar, REGRAS, type Periodo } from "@/components/clube/pontos";
import { Avatar } from "@/components/social/Pessoas";

/** Ranking do clube: a corrida de cometas, por semana, mês ou ano. */

const PERIODOS: [Periodo, string][] = [["semana", "semana"], ["mes", "mês"], ["ano", "ano"]];
const CORES = ["#d3ac5c", "#e9b8c2", "#b98a98", "#8297d1", "#c9785a", "#9db08a"];

/** a estrela de sete pontas, do mesmo tipo das do app */
const estrela = (cx: number, cy: number, r: number) =>
  Array.from({ length: 14 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 7;
    const k = i % 2 ? r * 0.62 : r;
    return `${i ? "L" : "M"}${(cx + k * Math.cos(a)).toFixed(1)} ${(cy + k * Math.sin(a)).toFixed(1)}`;
  }).join("") + "Z";

function quandoZera(p: Periodo) {
  const hoje = new Date();
  if (p === "ano") return "até 31 de dez";
  const dias = p === "semana" ? 7 - ((hoje.getDay() + 6) % 7) : new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate() - hoje.getDate() + 1;
  return dias === 1 ? "zera à meia-noite" : `zera em ${dias} dias`;
}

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
    <section id="ranking" aria-labelledby="titulo-ranking" className="mx-auto w-full max-w-[760px] scroll-mt-16 px-4 pt-2 pb-8 lg:max-w-none lg:px-0">
      <Titulo id="titulo-ranking" nivel="tela" className="mb-3 px-1">ranking do clube</Titulo>
      <div className="flex items-center gap-1.5">
        {PERIODOS.map(([p, rotulo]) => (
          <button key={p} type="button" aria-pressed={periodo === p} onClick={() => setPeriodo(p)} className={`min-h-9 rounded-pill px-4 text-[13px] ${periodo === p ? "bg-bordo font-semibold text-creme" : "bg-creme-quente text-cinza"}`}>
            {rotulo}
          </button>
        ))}
        <span className="ml-auto text-[12px] text-cinza">{quandoZera(periodo)}</span>
      </div>

      <section aria-label="corrida de cometas" className="relative mt-2.5 overflow-hidden rounded-[22px] bg-[color-mix(in_srgb,var(--color-bordo)_65%,#000)] pt-4 pb-3 text-creme">
        <svg aria-hidden className="absolute inset-0 size-full" viewBox="0 0 360 330" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 28 }, (_, i) => <path key={i} d={estrela((i * 89) % 350 + 5, (i * 53) % 270 + 58, 2 + (i % 3))} fill="#fffefa" opacity={0.15 + (i % 4) * 0.08} />)}
        </svg>
        <p className="relative text-center font-revista text-[22px] italic">corrida de cometas</p>
        {!placar ? <Carregamento herdarCor texto="preparando a largada…" className="relative py-16"/> : null}
        <ul className="relative mt-1">
          {placar?.map((p, i) => {
            const cor = CORES[i % CORES.length];
            // onde está a cabeça do cometa: de 31px (largada) até o fim da pista (a líder)
            const pct = lider ? p.pontos / lider : 0;
            const x = `calc(31px + (100% - 62px) * ${pct.toFixed(3)})`;
            return (
              <li key={p.id} className="flex h-[84px] items-end pr-3">
                <div className="relative h-[66px] min-w-0 flex-1">
                  <span className="absolute -top-[14px] left-3.5 text-[12px] opacity-85">{p.posicao}º {nome(p.id)}</span>
                  <span aria-hidden className="absolute left-3 h-[38px] top-[14px]" style={{ width: `calc((100% - 62px) * ${pct.toFixed(3)} + 19px)`, background: `linear-gradient(90deg, transparent, ${cor})`, clipPath: "polygon(0 50%, 100% 0, 100% 100%)" }} />
                  <span className="absolute top-[2px] size-[62px] -translate-x-1/2" style={{ left: x }}>
                    <svg aria-hidden viewBox="0 0 62 62" className="size-full"><path d={estrela(31, 31, 29)} fill={cor} stroke={cor} strokeWidth="3.5" strokeLinejoin="round" /></svg>
                    <span className="absolute inset-0 grid place-items-center"><Avatar pessoa={pessoa(p.id)} tamanho={32} /></span>
                  </span>
                </div>
                <p className="mb-[20px] w-[52px] flex-none text-right font-revista text-[23px] leading-none text-rosa-claro">{p.pontos}<span className="sr-only"> pontos</span></p>
              </li>
            );
          })}
        </ul>
        {placar && !lider ? <p className="relative px-4 pt-1 text-center text-[12.5px] opacity-80">ninguém pontuou ainda. um recado já tira você da largada.</p> : null}
      </section>

      {/* os pontos de cada uma, de onde vieram */}
      {placar?.length ? (
        <section aria-label="pontos de cada uma" className="mt-4 rounded-[20px] border border-linha bg-creme-quente p-4">
          <h2 className="font-revista text-[18px] text-ameixa">quem pontuou</h2>
          <ol className="mt-3 divide-y divide-linha">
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
                <li key={p.id} className="flex gap-3 py-3">
                  <span className="w-5 flex-none pt-1 text-right font-revista text-[15px] text-cinza">{p.posicao}</span>
                  <Avatar pessoa={pessoa(p.id)} tamanho={34} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[14px] font-semibold text-tinta">{nome(p.id)}</p>
                      <p className="flex-none font-revista text-[20px] text-bordo tabular-nums">{p.pontos}<span className="ml-0.5 text-[11px] text-cinza">pts</span></p>
                    </div>
                    {origens.some(([, n]) => n > 0) ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {origens.filter(([, n]) => n > 0).map(([rotulo, n]) => (
                          <span key={rotulo} className="rounded-pill bg-creme px-2.5 py-0.5 text-[11.5px] text-cinza">{n} {rotulo}</span>
                        ))}
                      </div>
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

      {/* como ganhar pontos */}
      <section aria-label="como ganhar pontos" className="mt-4">
        <h2 className="px-1 font-revista text-[18px] text-ameixa">como ganhar pontos</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {REGRAS.map((grupo) => (
            <div key={grupo.titulo} className="rounded-[20px] border border-linha bg-creme-quente p-4">
              <p className="text-[11px] font-bold tracking-[.14em] text-bordo uppercase">{grupo.titulo}</p>
              <ul className="mt-2.5 space-y-2">
                {grupo.itens.map(([texto, pontos, limite]) => (
                  <li key={texto} className="flex items-start justify-between gap-3 text-[13.5px] leading-snug text-tinta">
                    <span className="min-w-0">
                      {texto}
                      {limite ? <span className="block text-[11.5px] text-cinza">{limite}</span> : null}
                    </span>
                    <span className="flex-none rounded-pill bg-bordo px-2.5 py-0.5 font-revista text-[13px] text-creme tabular-nums">+{pontos}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}
