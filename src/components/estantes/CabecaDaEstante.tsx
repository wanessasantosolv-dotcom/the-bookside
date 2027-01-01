"use client";

import { Filtros } from "@/components/ui/Alternar";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { usePintura } from "@/components/comunidade/cores";
import { Voltar } from "@/components/Voltar";
import type { LivroSalvo } from "@/lib/perfil-store";

const semBarra = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

/** troca de estante sem voltar: cada uma com quantos livros tem */
export function TrocaDeEstante({ estantes, ativa, base = "/estantes" }: { estantes: { id: string; nome: string; n: number }[]; ativa: string; /** onde as estantes moram: as da pessoa ou as de um clube */ base?: string }) {
  const atual = useRef<HTMLAnchorElement>(null);
  const fila = useRef<HTMLDivElement>(null);
  // a estante aberta fica à vista mesmo quando é das últimas
  useEffect(() => {
    const a = atual.current, f = fila.current;
    if (a && f) f.scrollLeft = a.offsetLeft - (f.clientWidth - a.offsetWidth) / 2;
  }, [ativa]);
  return (
    <nav aria-label="trocar de estante" className="flex items-center gap-1 pl-2 lg:pl-0">
      <Voltar padrao={base} />
      <div ref={fila} className={`relative flex min-w-0 flex-1 gap-2 overflow-x-auto py-1 pr-4 lg:pr-0 ${semBarra}`}>
        {estantes.map((e) => {
          const on = e.id === ativa;
          return (
            <Link key={e.id} ref={on ? atual : undefined} href={`${base}/${e.id}`} replace aria-current={on ? "page" : undefined} className={`flex min-h-10 flex-none items-center gap-2 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap ${on ? "bg-bordo text-creme" : "bg-papel text-ameixa"}`}>
              {e.nome}<span className="text-[11px] font-medium opacity-70 tabular-nums">{e.n}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export type AcaoDoResumo = { nome: string; rotulo: string } & ({ href: string; aoTocar?: never } | { href?: never; aoTocar: () => void });

/** o resumo da estante, nas cores do livro mais recente dela */
export function ResumoDaEstante({ nome, sub, livros, media, acao }: { nome: string; /** de quem é a estante, quando não é da pessoa */ sub?: string; livros: LivroSalvo[]; /** no lugar da média da pessoa; null não mostra nenhuma */ media?: { valor: number | null; rotulo: string } | null; acao?: AcaoDoResumo | null }) {
  const pintura = usePintura(livros[0] ?? { id: nome, titulo: "", autor: "" });
  const notas = livros.flatMap((l) => (l.nota ? [l.nota] : []));
  const aMedia = media === undefined ? { valor: notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : null, rotulo: "sua média" } : media;
  const pilula = "flex min-h-10 flex-none items-center gap-1 rounded-full bg-white/60 px-4 text-[13px] font-semibold [[data-modo=escuro]_&]:bg-white/20";
  const paginas = livros.reduce((s, l) => s + (Number(l.paginas) || 0), 0);
  const autores = new Map<string, { nome: string; n: number }>();
  for (const l of livros) {
    const autor = l.autor?.trim();
    if (!autor) continue;
    const a = autores.get(autor.toLowerCase());
    autores.set(autor.toLowerCase(), { nome: a?.nome ?? autor, n: (a?.n ?? 0) + 1 });
  }
  const maisLido = [...autores.values()].sort((a, b) => b.n - a.n)[0];
  const numeros = [
    { v: livros.length.toLocaleString("pt-BR"), r: livros.length === 1 ? "livro" : "livros" },
    ...(aMedia?.valor ? [{ v: aMedia.valor.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), r: aMedia.rotulo }] : []),
    ...(paginas ? [{ v: paginas.toLocaleString("pt-BR"), r: "páginas" }] : []),
  ];
  return (
    <header style={{ background: "var(--fundo)", color: "var(--tinta)", ...pintura }} className="rounded-3xl p-4 lg:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0"><h1 className="truncate !text-[22px] leading-tight font-medium !text-inherit lg:!text-[28px]">{nome}</h1>{sub ? <p className="mt-0.5 truncate text-[13px] opacity-80">{sub}</p> : null}</div>
        {acao ? acao.href !== undefined ? <Link href={acao.href} aria-label={acao.rotulo} className={pilula}><span aria-hidden>+</span> {acao.nome}</Link> : <button type="button" onClick={acao.aoTocar} aria-label={acao.rotulo} className={pilula}><span aria-hidden>+</span> {acao.nome}</button> : null}
      </div>
      <div className="mt-3 flex items-end justify-between gap-4 lg:mt-5">
        <dl className="flex gap-5 lg:gap-10">
          {numeros.map((n) => (
            <div key={n.r} className="flex flex-col-reverse">
              <dt className="mt-1 text-[12px] opacity-80">{n.r}</dt>
              <dd className="text-[22px] leading-none font-semibold tabular-nums lg:text-[34px]">{n.v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex min-w-0 items-end gap-6">
          {maisLido && maisLido.n > 1 ? (
            <p className="hidden min-w-0 text-right text-[12px] lg:block"><span className="opacity-80">mais presente aqui</span><b className="mt-1 block truncate text-[15px] font-semibold">{maisLido.nome} · {maisLido.n} livros</b></p>
          ) : null}
          {livros.length > 2 ? (
            <span aria-hidden className="flex flex-none max-[359px]:hidden">
              {livros.slice(0, 3).map((l, i) => <span key={l.id} className={`relative block w-9 lg:w-14 ${i ? "-ml-4 lg:-ml-5" : ""}`} style={{ zIndex: 3 - i }}><CapaAuto livro={l} className="w-full shadow-[0_8px_14px_-8px_rgba(30,5,15,.6)] [&>span:last-child]:hidden" /></span>)}
            </span>
          ) : null}
        </div>
      </div>
    </header>
  );
}

/** os recortes da estante (anos, nota, favoritos) numa fila de botões */
export function Recortes({ opcoes, valor, onMudar }: { opcoes: { id: string; nome: string }[]; valor: string; onMudar: (id: string) => void }) {
  if (opcoes.length < 2) return null;
  return (
    <Filtros rotulo="mostrar" rola valor={valor} aoMudar={onMudar} opcoes={opcoes} className="-mx-4 px-4 lg:mx-0 lg:px-0" />
  );
}

const linha = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export type Jeito = "grade" | "prateleira" | "movel" | "lista";
const JEITOS: { id: Jeito; nome: string; desenho: ReactNode }[] = [
  { id: "grade", nome: "grade", desenho: <><rect x="4" y="4" width="6.5" height="7" rx="1.2" /><rect x="13.5" y="4" width="6.5" height="7" rx="1.2" /><rect x="4" y="13.500" width="6.5" height="7" rx="1.2" /><rect x="13.5" y="13.500" width="6.5" height="7" rx="1.2" /></> },
  { id: "prateleira", nome: "prateleira", desenho: <path d="M3 19.500h18M5.500 19.500V7h4v12.500M9.500 19.500V4.500h4v15M15 19.300l-1-12 3.800-.5 1.200 12.500" /> },
  { id: "movel", nome: "móvel", desenho: <path d="M4 3.500h16v17H4zM4 12h16M8 12V7M11 12V6M15 12V7.500M9 20.500V16M13 20.500V15M16.500 20.500V16" /> },
  { id: "lista", nome: "lista", desenho: <path d="M4 5h3.500v4H4zM4 15h3.500v4H4zM11 6h9M11 9h6M11 16h9M11 19h6" /> },
];

/** as formas de ver a estante, todas à vista; a escolhida mostra o nome */
export function JeitoDeVer({ valor, onMudar }: { valor: Jeito; onMudar: (j: Jeito) => void }) {
  return (
    <div role="radiogroup" aria-label="forma de ver" className="flex flex-none rounded-full bg-linha/60 p-1">
      {JEITOS.map((j) => {
        const on = valor === j.id;
        return (
          <button key={j.id} type="button" role="radio" aria-checked={on} aria-label={j.nome} title={j.nome} onClick={() => onMudar(j.id)} className={`flex min-h-9 min-w-10 items-center justify-center gap-2 rounded-full text-[13px] font-semibold ${on ? "bg-creme-quente px-3 text-bordo shadow-[0_2px_6px_-2px_rgba(60,10,25,.35)]" : "text-cinza lg:px-3"}`}>
            <svg aria-hidden className="size-5 flex-none" viewBox="0 0 24 24" {...linha}>{j.desenho}</svg>
            <span className={on ? "" : "hidden lg:inline"}>{j.nome}</span>
          </button>
        );
      })}
    </div>
  );
}
