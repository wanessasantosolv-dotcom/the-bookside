"use client";

import type { ReactNode, Ref } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { Conta } from "@/components/Conta";
import { corDoLivro } from "@/lib/cores";
import { MESES } from "@/lib/jornada";
import { numero, type Numeros } from "@/lib/numeros";
import type { LivroSalvo } from "@/lib/perfil-store";
import type { GeneroLido, PaisLido } from "./Detalhes";
import { mesDe, tituloLimpo } from "./Pecas";
import { Lombadas } from "./Lombadas";
import css from "./AnoEmCapas.module.css";

const Capa = ({ l, className = "" }: { l: LivroSalvo; className?: string }) => (
  <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} oculto={l.oculto} cor={corDoLivro(l.id)} className={`[&>span:last-child]:hidden ${className}`} />
);

/** o ano numa prateleira: o total no alto, uma lombada por livro e a meta embaixo; tocar abre os detalhes do ano */
export function AnoEmCapas({ livros, n, autores, botao, abrir }: { livros: LivroSalvo[]; n: Numeros; autores: number; botao: Ref<HTMLButtonElement>; abrir: () => void }) {
  const pct = n.meta ? Math.min(100, Math.round((n.total / n.meta) * 100)) : 0;
  const dados = [
    ...(n.paginasConhecidas ? [{ v: numero(n.paginas), r: "páginas" }] : []),
    ...(autores ? [{ v: numero(autores), r: autores === 1 ? "autor" : "autores" }] : []),
  ];
  const ultimo = livros.find((l) => l.lidoEm && !l.lidoSoAno && !l.oculto);
  return (
    <button ref={botao} data-jornada-ano type="button" onClick={abrir} className={`${css.ano} block w-full min-w-0 overflow-hidden rounded-3xl p-5 text-left transition-transform duration-150 active:scale-[.99] motion-reduce:transition-none lg:p-7`}>
      <span className="sr-only">ver detalhes do ano: </span>
      <span className="flex items-start justify-between gap-4">
        <span data-jornada-total className="flex min-w-0 items-baseline gap-2">
          <span className="text-[56px] leading-[.85] font-semibold tracking-[-.04em] tabular-nums lg:text-[72px]"><Conta valor={numero(n.total)} /></span>
          <span className="text-[17px] font-medium lg:text-[20px]">{n.total === 1 ? "livro" : "livros"}</span>
        </span>
        <span className="flex-none text-right text-[13px] leading-[1.6] lg:text-[15px]">
          {dados.map((d) => <span key={d.r} className="block"><b className="text-[15px] font-semibold tabular-nums lg:text-[17px]">{d.v}</b> {d.r}</span>)}
        </span>
      </span>
      {livros.length ? <span className="mt-6 block"><Lombadas livros={livros} /></span> : null}
      {ultimo ? <span className="mt-4 block truncate text-[13px]">o último: <b className="font-semibold">{tituloLimpo(ultimo.titulo)}</b></span> : null}
      {n.meta ? (
        <span className="mt-4 block">
          <span className="flex items-baseline justify-between gap-2 text-[13px]"><span>meta do ano</span><span className="font-semibold">{numero(n.total)} de {numero(n.meta)} · {n.total >= n.meta ? "batida" : `${n.meta - n.total === 1 ? "falta" : "faltam"} ${numero(n.meta - n.total)}`}</span></span>
          <span aria-hidden className="mt-2 block h-2 overflow-hidden rounded-full bg-current/15"><span className="block h-full rounded-full bg-current" style={{ width: `${pct}%` }} /></span>
        </span>
      ) : null}
    </button>
  );
}

/** o papel dos cartões de assunto: creme, com o dado em bordô e amarelo */
export const papelDoAssunto = css.assunto;

/** um assunto do ano num cartão que já mostra o dado; tocar abre a tela dele */
export function CartaoDoAssunto({ titulo, resumo, className = "", children, ...resto }: { titulo: string; resumo: string; className?: string; children?: ReactNode; botao: Ref<HTMLButtonElement>; abrir: () => void }) {
  return (
    <button ref={resto.botao} type="button" onClick={resto.abrir} className={`${css.assunto} flex min-h-36 min-w-0 flex-col rounded-3xl p-4 text-left transition-transform duration-150 active:scale-[.98] motion-reduce:transition-none ${className}`}>
      <ConteudoDoAssunto titulo={titulo} resumo={resumo}>{children}</ConteudoDoAssunto>
    </button>
  );
}
export function ConteudoDoAssunto({ titulo, resumo, children }: { titulo: string; resumo: string; children?: ReactNode }) {
  return <>
    <span className="flex w-full items-start gap-1">
      <span className="min-w-0 flex-1"><span className={`${css.titulo} block text-[15px] leading-tight font-semibold`}>{titulo}</span><span className="mt-1 line-clamp-2 text-[12px] leading-snug text-cinza">{resumo}</span></span>
      <svg aria-hidden className="size-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
    </span>
    <span className="mt-auto block w-full pt-4">{children}</span>
  </>;
}

export function BarrasDosMeses({ n }: { n: Numeros }) {
  const porMes = MESES.map((_, m) => n.lidos.filter((l) => mesDe(l) === m).length);
  const max = Math.max(1, ...porMes);
  return <span aria-hidden className="flex h-14 items-end gap-1">{porMes.map((q, m) => <span key={m} style={{ height: q ? `${(q / max) * 100}%` : 3 }} className={`min-w-0 flex-1 rounded-t-[3px] ${q === max ? "bg-current" : css.segundo}`} />)}</span>;
}

export function BarrasDosGeneros({ generos }: { generos: GeneroLido[] }) {
  const tres = generos.slice(0, 3);
  const max = tres[0]?.livros.length ?? 1;
  return <span className="grid gap-2 text-[12px]">{tres.map((g, i) => (
    <span key={g.nome} className="flex items-center gap-2">
      <span className="w-[42%] max-w-28 truncate">{g.nome}</span>
      <span aria-hidden className="h-2 min-w-0 flex-1"><span className={`block h-full rounded-full ${i ? css.segundo : "bg-current"}`} style={{ width: `${(g.livros.length / max) * 100}%` }} /></span>
      <span className="w-4 text-right tabular-nums">{g.livros.length}</span>
    </span>
  ))}</span>;
}

export function CapasDoAssunto({ livros }: { livros: LivroSalvo[] }) {
  const cabem = livros.length > 4 ? 4 : livros.length;
  return <span aria-hidden className="flex items-center">{livros.slice(0, cabem).map((l, i) => <span key={l.id} className={`relative block w-11 ${i ? "-ml-3" : ""}`} style={{ zIndex: 5 - i }}><Capa l={l} className="w-full shadow-[0_8px_14px_-8px_rgba(30,5,15,.6)]" /></span>)}{livros.length > cabem ? <span className="ml-2 text-[13px] font-semibold">+{livros.length - cabem}</span> : null}</span>;
}

export function PilulasDosPaises({ paises }: { paises: PaisLido[] }) {
  const pilula = `${css.pilula} max-w-full truncate rounded-full px-3 py-1 text-[12px] font-semibold`;
  return <span className="flex flex-wrap gap-2">{paises.slice(0, 3).map((p) => <span key={p.pais.codigo || p.pais.nome} className={pilula}>{p.pais.nome} {p.qtd}</span>)}{paises.length > 3 ? <span className={pilula}>+{paises.length - 3}</span> : null}</span>;
}

export function FaixaDosFormatos({ formatos }: { formatos: { onde: string; qtd: number }[] }) {
  const tem = formatos.filter((f) => f.qtd).sort((a, b) => b.qtd - a.qtd);
  const tom = ["bg-current", css.segundo, css.terceiro, css.quarto];
  return <>
    <span aria-hidden className="flex h-3 gap-px overflow-hidden rounded-full">{tem.map((f, i) => <span key={f.onde} className={tom[i] ?? css.quarto} style={{ flexGrow: f.qtd, flexBasis: 0 }} />)}</span>
    <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px]">{tem.map((f, i) => <span key={f.onde} className="flex items-center gap-1"><span aria-hidden className={`size-2 rounded-full ${tom[i] ?? css.quarto}`} />{f.onde} {f.qtd}</span>)}</span>
  </>;
}
