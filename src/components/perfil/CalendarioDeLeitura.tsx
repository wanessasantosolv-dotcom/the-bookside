"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { diaDaData } from "@/lib/datas";
import { leiturasConcluidas, registrosUnicos } from "@/lib/leituras";
import type { LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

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
const diaDe = diaDaData;

export function CalendarioDeLeitura({ livros, anoSelecionado, compacto = false }: {
  livros: LivroSalvo[];
  anoSelecionado?: number;
  compacto?: boolean;
}) {
  const hoje = new Date();
  const [ref, setRef] = useState(
    () => new Date(anoSelecionado ?? hoje.getFullYear(), anoSelecionado && anoSelecionado !== hoje.getFullYear() ? 0 : hoje.getMonth(), 1),
  );

  // Apenas datas registradas; o intervalo entre início e fim não prova leitura diária.
  const concluidas = useMemo(() => leiturasConcluidas(livros).filter(l => !l.lidoSoAno && !l.lidoSoMes && !!l.lidoEm), [livros]);
  const registros = useMemo(() => registrosUnicos(livros), [livros]);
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
    const terminou = concluidas.filter(l => diaDe(l.lidoEm) === chave);
    const ids = new Set(terminou.map(l=>l.id));
    const lendo = registros.filter(l => !ids.has(l.id) && l.diasLeitura?.includes(chave));
    return { chave, terminou, lendo };
  };

  const prefixo = `${ano}-${String(mes + 1).padStart(2, "0")}`;
  const terminadosNoMes = concluidas.filter(l => diaDe(l.lidoEm)?.startsWith(prefixo)).length;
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
        <p className="text-[11px] font-semibold tracking-[.2em] text-bordo uppercase lg:text-grafite">
          calendário de leitura
        </p>
        <Titulo className="mt-1 font-texto text-xl leading-tight font-semibold capitalize text-ameixa">
          {MESES[mes]} <span className="text-cinza">{ano}</span>
        </Titulo>
        <p className="mt-2 text-sm text-cinza">
          {terminadosNoMes
            ? `${terminadosNoMes} ${terminadosNoMes === 1 ? "livro terminado" : "livros terminados"} · ${diasLendo} ${diasLendo === 1 ? "dia" : "dias"} com leitura registrada`
            : diasLendo
              ? `${diasLendo} ${diasLendo === 1 ? "dia" : "dias"} com leitura registrada`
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
          className="pb-1 text-center text-[11px] font-semibold tracking-[.12em] text-cinza uppercase"
        >
          {s}
        </span>
      ))}
      {celulas.map((d, i) => {
        if (!d) return <span key={`v${i}`} />;
        const { terminou, lendo } = doDia(d);
        const exibidos = [...terminou, ...lendo];
        return (
          <div key={d} className={`relative aspect-[2/3] min-w-0 overflow-hidden rounded-md border bg-creme-quente ${ehHoje(d) ? "border-bordo ring-1 ring-bordo" : "border-linha"} ${futuro(d) ? "opacity-40" : ""}`}>
            {exibidos.length === 1 ? (
              <Link href={`/livro/${exibidos[0].id}`} title={exibidos[0].titulo} aria-label={exibidos[0].titulo} className="absolute inset-0">
                <CapaLivro titulo={exibidos[0].titulo} capa={exibidos[0].capa} cor={corDoLivro(exibidos[0].id)} className="!h-full !w-full !rounded-none !shadow-none [&_img]:!object-cover"/>
              </Link>
            ) : exibidos.length > 1 ? (
              <div className="absolute inset-0 grid gap-px" style={{gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gridTemplateRows: `repeat(${Math.ceil(exibidos.length / 2)}, minmax(0, 1fr))`}}>
                {exibidos.map((l,i) => (
                  <Link key={`${l.id}-${i}`} href={`/livro/${l.id}`} title={tituloLimpo(l.titulo)} aria-label={tituloLimpo(l.titulo)} className={`h-full min-h-0 min-w-0 overflow-hidden ${exibidos.length > 2 && exibidos.length % 2 === 1 && i === exibidos.length - 1 ? "col-span-2" : ""}`}>
                    <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="!h-full !w-full !rounded-none !shadow-none [&_img]:!object-cover"/>
                  </Link>
                ))}
              </div>
            ) : null}
            <span className={`pointer-events-none absolute left-0.5 top-0.5 rounded px-1 text-[11px] font-medium tabular-nums ${exibidos.length ? "bg-creme/90 text-ameixa" : "text-cinza"}`}>{d}</span>
            {terminou.length ? <span aria-label="Leitura concluída" className="pointer-events-none absolute bottom-0.5 right-0.5 grid size-4 place-items-center rounded-full bg-bordo text-[11px] text-creme">✓</span> : null}

          </div>
        );
      })}
    </div>

    <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-cinza">
      <span className="flex items-center gap-1.5">
        <span className="flex size-4 items-center justify-center rounded-full bg-bordo text-[11px] font-bold text-creme">
          ✓
        </span>
        dia em que terminou
      </span>
      <span>
        Capas dos livros com progresso registrado naquele dia
      </span>
    </p>
    </section>
  );
}
