"use client";

import Link from "next/link";
import { useState } from "react";
import { useDadosDoClube } from "@/components/clube/Conquistas";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { useFontesDoRanking } from "@/components/clube/dadosDoRanking";
import { DesenhoDoPremio } from "@/components/clube/DesenhoDoPremio";
import { calcularPlacar, REGRAS, type Periodo, type Placar } from "@/components/clube/pontos";
import type { PremioId } from "@/components/clube/retrato";
import { Avatar } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";

/** Ranking do clube: a corrida de cometas, os troféus e de onde vieram os pontos. */

const PERIODOS: [Periodo, string][] = [["semana", "semana"], ["mes", "mês"], ["ano", "ano"]];
const CORES = ["#d3ac5c", "#e9b8c2", "#b98a98", "#8297d1", "#c9785a", "#9db08a"];

/** a estrela de sete pontas, do mesmo tipo das do app */
const estrela = (cx: number, cy: number, r: number) =>
  Array.from({ length: 14 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 7;
    const k = i % 2 ? r * 0.62 : r;
    return `${i ? "L" : "M"}${(cx + k * Math.cos(a)).toFixed(1)} ${(cy + k * Math.sin(a)).toFixed(1)}`;
  }).join("") + "Z";

const plural = (n: number, um: string, mais: string) => `${n} ${n === 1 ? um : mais}`;

function quandoZera(p: Periodo) {
  const hoje = new Date();
  if (p === "ano") return "até 31 de dez";
  const dias = p === "semana" ? 7 - ((hoje.getDay() + 6) % 7) : new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate() - hoje.getDate() + 1;
  return dias === 1 ? "zera à meia-noite" : `zera em ${dias} dias`;
}

const feitos = (p: Placar) =>
  [
    p.terminou ? `terminou ${plural(p.terminou, "livro", "livros")}` : null,
    p.dias ? `${plural(p.dias, "dia", "dias")} lendo` : null,
    p.recados ? plural(p.recados, "recado", "recados") : null,
    p.reacoes ? plural(p.reacoes, "reação", "reações") : null,
    p.notas ? plural(p.notas, "nota", "notas") : null,
    p.resenhas ? plural(p.resenhas, "resenha", "resenhas") : null,
    p.sugestoes ? plural(p.sugestoes, "sugestão", "sugestões") : null,
    p.encontros ? "vai ao encontro" : null,
    p.votos ? plural(p.votos, "voto", "votos") : null,
    p.sequencia >= 3 ? "bônus de sequência" : null,
    p.calhamacos ? "bônus de calhamaço" : null,
  ]
    .filter(Boolean)
    .join(" · ") || "ainda na largada";

type Trofeu = { rotulo: string; desenho: PremioId; valor: (p: Placar) => number; texto: (n: number) => string };
const TROFEUS: Trofeu[] = [
  { rotulo: "mais falante", desenho: "matraca", valor: (p) => p.recados, texto: (n) => plural(n, "recado", "recados") },
  { rotulo: "mais carinhosa", desenho: "pe-quente", valor: (p) => p.reacoes, texto: (n) => plural(n, "reação", "reações") },
  { rotulo: "leu mais dias", desenho: "traca", valor: (p) => p.dias, texto: (n) => plural(n, "dia", "dias") },
  { rotulo: "devoradora", desenho: "foguete", valor: (p) => p.terminou, texto: (n) => plural(n, "livro", "livros") },
  { rotulo: "crítica", desenho: "faro", valor: (p) => p.resenhas, texto: (n) => plural(n, "resenha", "resenhas") },
];

/** a lateral do computador: quem está na frente nesta semana */
export function CorridaResumo() {
  const { clube, membros, livros, eu } = useClube();
  const d = useDadosDoClube();
  const fontes = useFontesDoRanking();
  const placar = d && fontes ? calcularPlacar({ periodo: "semana", membros, livros, progresso: d.progresso, fichas: d.fichas, fontes }).filter((p) => p.pontos > 0).slice(0, 3) : [];
  if (!placar.length) return null;
  return (
    <section aria-label="na frente da corrida" className="rounded-[22px] bg-creme-quente px-4 py-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[12px] font-bold text-bordo">na frente · corrida da semana</p>
        <Link href={`/clubes/${clube.id}/jornada`} className="text-[12px] font-semibold text-bordo">ver ›</Link>
      </div>
      <ol className="mt-1">
        {placar.map((p) => {
          const m = membros.find((x) => x.usuario_id === p.id);
          return (
            <li key={p.id} className="flex items-center gap-2.5 py-1.5">
              <span className="w-5 text-[12px] text-cinza">{p.posicao}º</span>
              {m ? <Avatar pessoa={m.pessoa} tamanho={28} /> : null}
              <span className="min-w-0 flex-1 truncate text-[13px] text-tinta">{p.id === eu ? "você" : (nomeCurto(m?.pessoa.nome) || "alguém").toLowerCase()}</span>
              <span className="font-revista text-[18px] text-bordo">{p.pontos}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** três troféus por vez, entre os que têm uma dona só; quais aparecem muda a cada semana */
function trofeusDa(placar: Placar[]) {
  const ganhos = TROFEUS.flatMap((t) => {
    const maior = Math.max(0, ...placar.map(t.valor));
    const donas = placar.filter((p) => t.valor(p) === maior);
    return maior && donas.length === 1 ? [{ t, id: donas[0].id, n: maior }] : [];
  });
  const semana = Math.floor((Date.now() / 86400000 + 3) / 7);
  return Array.from({ length: Math.min(3, ganhos.length) }, (_, i) => ganhos[(semana + i) % ganhos.length]);
}

/** `resumo` é a versão da aba "a gente": só a corrida, com o caminho para os detalhes */
export function RankingDoClube({ resumo = false }: { resumo?: boolean }) {
  const { clube, membros, livros, eu } = useClube();
  const d = useDadosDoClube();
  const fontes = useFontesDoRanking();
  const [periodo, setPeriodo] = useState<Periodo>("semana");
  const placar = d && fontes ? calcularPlacar({ periodo, membros, livros, progresso: d.progresso, fichas: d.fichas, fontes }) : null;

  const pessoa = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa ?? null;
  const nome = (id: string) => (id === eu ? "você" : (nomeCurto(pessoa(id)?.nome) || "alguém").toLowerCase());
  const lider = placar?.[0]?.pontos ?? 0;
  const trofeus = placar ? trofeusDa(placar) : [];

  return (
    <div className={resumo ? "" : "mx-auto w-full max-w-[760px] px-4 pt-4 pb-8 lg:px-0"}>
      {resumo ? null : (
        <header className="px-1">
          <Link href={`/clubes/${clube.id}/jornada`} className="inline-flex min-h-9 items-center text-[13px] font-semibold text-bordo">← a gente</Link>
          <Titulo nivel="tela">corrida de cometas</Titulo>
        </header>
      )}
      <div className="mt-2.5 flex items-center gap-1.5">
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
        {resumo ? <p className="relative text-center font-revista text-[22px] italic">corrida de cometas</p> : null}
        {!placar ? <p className="relative py-16 text-center text-[13px] opacity-70">preparando a largada…</p> : null}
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

      {resumo ? (
        <Link href={`/clubes/${clube.id}/ranking`} className="flex min-h-11 items-center justify-center text-[13px] font-semibold text-bordo">ver de onde vêm os pontos ›</Link>
      ) : null}
      {!resumo && trofeus.length ? (
        <ul className="mt-2.5 flex gap-2">
          {trofeus.map(({ t, id, n }) => (
            <li key={t.rotulo} className="flex min-w-0 flex-1 flex-col items-center rounded-[18px] bg-creme-quente px-1.5 py-3 text-center">
              <DesenhoDoPremio id={t.desenho} className="size-[58px]" />
              <span className="mt-1 text-[11px] text-cinza">{t.rotulo}</span>
              <span className="max-w-full truncate font-revista text-[17px] leading-tight text-ameixa">{nome(id)}</span>
              <span className="text-[11px] text-bordo">{t.texto(n)}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {!resumo && placar && lider ? (
        <section aria-label="de onde vieram os pontos" className="mt-2.5 rounded-[22px] bg-creme-quente px-4 pt-3.5 pb-1">
          <p className="pb-2 font-revista text-[19px] text-ameixa">de onde vieram os pontos</p>
          <ul>
            {placar.map((p) => (
              <li key={p.id} className="flex items-center gap-3 border-t border-linha py-2.5">
                <Avatar pessoa={pessoa(p.id)} tamanho={34} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-tinta">{nome(p.id)}</p>
                  <p className="text-[12px] leading-snug text-cinza">{feitos(p)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {resumo ? null : <details className="mt-2.5 rounded-[22px] bg-creme-quente px-4 py-3.5">
        <summary className="cursor-pointer font-revista text-[19px] text-ameixa">como ganhar pontos</summary>
        {REGRAS.map((g) => (
          <div key={g.titulo} className="mt-3">
            <p className="text-[12px] text-cinza">{g.titulo}</p>
            <ul>
              {g.itens.map(([t, v, teto]) => (
                <li key={t} className="flex items-center gap-3 border-t border-linha py-2">
                  <span className="flex-1 text-[13px] text-tinta">{t}{teto ? <span className="block text-[11px] text-cinza">{teto}</span> : null}</span>
                  <span className="font-revista text-[18px] text-bordo">+{v}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="mt-2 text-[11px] text-cinza">a semana vai de segunda a domingo.</p>
      </details>}
    </div>
  );
}
