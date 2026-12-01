"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { leiturasConcluidas, registrosUnicos } from "@/lib/leituras";
import type { LivroSalvo } from "@/lib/perfil-store";

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** "AAAA-MM-DD" do jeito local (sem fuso bagunçar o dia) */
const dia = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const diaDe = (iso?: string) => (iso ? dia(new Date(iso)) : undefined);

export function CalendarioDeLeitura({ livros, anoSelecionado, compacto = false }: {
  livros: LivroSalvo[];
  anoSelecionado?: number;
  compacto?: boolean;
}) {
  const hoje = new Date();
  const [ref, setRef] = useState(
    () => new Date(anoSelecionado ?? hoje.getFullYear(), anoSelecionado && anoSelecionado !== hoje.getFullYear() ? 0 : hoje.getMonth(), 1),
  );

  // para cada livro: o intervalo de dias em que esteve sendo lido
  const intervalos = useMemo(
    () =>
      [...leiturasConcluidas(livros).filter((l) => !l.lidoSoAno && !l.lidoSoMes), ...registrosUnicos(livros).filter((l) => l.status === "lendo")]
        .map((l) => {
          const fim = l.status === "lido" ? diaDe(l.lidoEm) : dia(new Date());
          const inicio = diaDe(l.iniciadoEm) ?? fim;
          return { l, inicio, fim };
        })
        .filter(
          (x): x is { l: LivroSalvo; inicio: string; fim: string } =>
            !!x.inicio && !!x.fim,
        ),
    [livros],
  );

  const ano = ref.getFullYear();
  const mes = ref.getMonth();
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  const celulas: (number | null)[] = [
    ...Array.from({ length: primeiroDiaSemana }, () => null),
    ...Array.from({ length: diasNoMes }, (_, i) => i + 1),
  ];
  while (celulas.length % 7) celulas.push(null);

  const doDia = (d: number) => {
    const chave = dia(new Date(ano, mes, d));
    const terminou = intervalos.filter(
      (x) => x.l.status === "lido" && x.fim === chave,
    );
    const lendo = intervalos.filter(
      (x) => x.inicio <= chave && x.fim >= chave && !terminou.includes(x),
    );
    return {
      chave,
      terminou: terminou.map((x) => x.l),
      lendo: lendo.map((x) => x.l),
    };
  };

  const prefixo = `${ano}-${String(mes + 1).padStart(2, "0")}`;
  const terminadosNoMes = intervalos.filter(
    (x) => x.l.status === "lido" && x.fim.startsWith(prefixo),
  ).length;
  const diasLendo = celulas.filter(
    (d) => d && (doDia(d).lendo.length || doDia(d).terminou.length),
  ).length;
  const ehHoje = (d: number) =>
    ano === hoje.getFullYear() &&
    mes === hoje.getMonth() &&
    d === hoje.getDate();
  const futuro = (d: number) => new Date(ano, mes, d) > hoje;

  const mudarMes = (delta: number) =>
    setRef((r) => new Date(r.getFullYear(), r.getMonth() + delta, 1));

  const Titulo = compacto ? "h3" : "h1";
  return (
    <section aria-label="Calendário de leitura" className={compacto ? "rounded-[22px] border border-linha bg-creme-quente p-3 sm:p-5" : undefined}>
    <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[10px] font-semibold tracking-[.2em] text-bordo uppercase lg:text-grafite">
          calendário de leitura
        </p>
        <Titulo className="mt-1 font-display text-[34px] leading-none font-semibold italic text-bordo lg:font-revista lg:text-[44px] lg:font-normal lg:text-tinta">
          {MESES[mes]} <span className="text-cinza">{ano}</span>
        </Titulo>
        <p className="mt-2 font-accent text-sm italic text-cinza">
          {terminadosNoMes
            ? `${terminadosNoMes} ${terminadosNoMes === 1 ? "livro terminado" : "livros terminados"} · ${diasLendo} ${diasLendo === 1 ? "dia" : "dias"} com livro aberto`
            : diasLendo
              ? `${diasLendo} ${diasLendo === 1 ? "dia" : "dias"} com livro aberto`
              : "nenhuma leitura marcada neste mês"}
        </p>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => mudarMes(-1)}
          disabled={anoSelecionado !== undefined && mes === 0}
          aria-label="mês anterior"
          className="flex size-11 items-center justify-center rounded-full border border-bege text-bordo hover:border-bordo disabled:opacity-35"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => setRef(new Date(anoSelecionado ?? hoje.getFullYear(), anoSelecionado && anoSelecionado !== hoje.getFullYear() ? 0 : hoje.getMonth(), 1))}
          className="h-11 rounded-pill border border-bege px-4 text-xs font-semibold text-ameixa hover:border-bordo"
        >
          {anoSelecionado && anoSelecionado !== hoje.getFullYear() ? "Janeiro" : "Hoje"}
        </button>
        <button
          type="button"
          onClick={() => mudarMes(1)}
          disabled={anoSelecionado !== undefined && mes === 11}
          aria-label="próximo mês"
          className="flex size-11 items-center justify-center rounded-full border border-bege text-bordo hover:border-bordo disabled:opacity-35"
        >
          ›
        </button>
      </div>
    </div>

    <div className="mt-6 grid grid-cols-7 gap-1 sm:gap-2">
      {SEMANA.map((s) => (
        <span
          key={s}
          className="pb-1 text-center text-[10px] font-semibold tracking-[.12em] text-cinza uppercase"
        >
          {s}
        </span>
      ))}
      {celulas.map((d, i) => {
        if (!d) return <span key={`v${i}`} />;
        const { terminou, lendo } = doDia(d);
        const exibidos = [...terminou, ...lendo];
        return (
          <div key={d} className={`relative flex min-w-0 flex-col items-center rounded-md border bg-creme-quente px-1 pb-1.5 pt-1 ${compacto ? "min-h-[72px]" : "min-h-[90px]"} ${ehHoje(d) ? "border-bordo" : "border-linha"} ${futuro(d) ? "opacity-40" : ""}`}>
            <div className="flex w-full items-center justify-between gap-0.5 px-0.5">
              <span className={`text-[10px] font-medium tabular-nums ${ehHoje(d) ? "text-bordo" : "text-cinza"}`}>{d}</span>
              {terminou.length ? <span aria-label="Leitura concluída" className="text-[10px] font-semibold text-bordo">✓</span> : null}
            </div>
            <div className="flex w-full flex-1 items-center justify-center gap-0.5 py-1">
              {exibidos.slice(0,2).map((l,i) => (
                <Link key={`${l.id}-${i}`} href={`/livro/${l.id}`} title={`${i < terminou.length ? "Concluiu" : "Lendo"}: ${l.titulo}`} className={`min-w-0 ${exibidos.length > 1 ? "w-[48%] max-w-[40px]" : "w-[72%] max-w-[48px]"}`}>
                  <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="!aspect-[2/3] w-full !rounded-[2px] [&_img]:!object-contain [&>span:last-child]:hidden"/>
                </Link>
              ))}
            </div>
            {exibidos.length > 2 ? <span className="text-[9px] text-cinza">+{exibidos.length-2}</span> : null}
          </div>
        );
      })}
    </div>

    <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-cinza">
      <span className="flex items-center gap-1.5">
        <span className="flex size-4 items-center justify-center rounded-full bg-bordo text-[9px] font-bold text-creme">
          ✓
        </span>
        dia em que terminou
      </span>
      <span>
        Capas dos livros em leitura naquele dia
      </span>
    </p>
    </section>
  );
}
