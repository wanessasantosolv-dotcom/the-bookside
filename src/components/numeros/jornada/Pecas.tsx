"use client";

import { diaDaData } from "@/lib/datas";
import Link from "next/link";
import type { ReactNode } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";
import css from "./Jornada.module.css";
import { tituloLimpo } from "@/lib/titulo-limpo";

export const contar = (n: number) => `${n.toLocaleString("pt-BR")} ${n === 1 ? "livro" : "livros"}`;
export const nota = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
/** "a, b e c" */
export const juntar = (l: string[]) => (l.length < 2 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} e ${l.at(-1)}`);
/** o mês (0–11) de uma leitura, ou -1 quando só se sabe o ano */
export const mesDe = (l: LivroSalvo) => (!l.lidoSoAno && l.lidoEm ? Number(diaDaData(l.lidoEm)!.slice(5, 7)) - 1 : -1);

/** a estrela de sete pontas do i da marca */
export function Estrela({ className = "", cor = "currentColor" }: { className?: string; cor?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill={cor} aria-hidden className={className}>
      <polygon points="12,.5 14.73,6.32 20.99,4.83 18.14,10.6 23.21,14.56 16.93,15.93 16.99,22.36 12,18.3 7.01,22.36 7.07,15.93 .79,14.56 5.86,10.6 3.01,4.83 9.27,6.32" />
    </svg>
  );
}

/** capas em fila; quando não cabem, rolam de lado */
export function Capas({ livros, largura = "w-20" }: { livros: LivroSalvo[]; largura?: string }) {
  return (
    <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 pt-1 pb-3 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
      {livros.map((l, i) => (
        <li key={`${l.id}-${i}`} className="flex-none">
          <Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} className="block">
            <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className={largura} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** capas numa grade que usa a largura toda, no celular e no computador */
export function Parede({ livros, grande = false, rotulo }: { livros: LivroSalvo[]; grande?: boolean; rotulo?: string }) {
  return (
    <ul aria-label={rotulo} className={`grid gap-2 lg:gap-3 ${grande ? "grid-cols-[repeat(auto-fill,minmax(88px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(128px,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(56px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(76px,1fr))]"}`}>
      {livros.map((l, i) => (
        <li key={`${l.id}-${i}`} className="min-w-0">
          <Link href={`/livro/${l.id}`} title={tituloLimpo(l.titulo)} aria-label={tituloLimpo(l.titulo)} className="block transition-transform hover:-translate-y-1 motion-reduce:transition-none">
            <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} oculto={l.oculto} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export { tituloLimpo } from "@/lib/titulo-limpo";

/** nomes guardados todos em minúsculas ganham as maiúsculas só na hora de mostrar */
export const nomeDePessoa = (n: string) =>
  n !== n.toLowerCase() ? n : n.replace(/(^|[\s.'’-])(?!(?:de|da|do|das|dos|e)\s)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());

/** capas sobrepostas, como um leque fechado; `passo` é quanto de cada uma aparece */
export function Leque({ livros, largura, passo, links = true }: { livros: LivroSalvo[]; largura: number; passo: number; links?: boolean }) {
  return (
    <span className="flex max-w-full">
      {livros.map((l, i) => {
        const capa = <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" />;
        const estilo = { width: largura, marginLeft: i ? passo - largura : 0 };
        return links ? (
          <Link key={`${l.id}-${i}`} href={`/livro/${l.id}`} title={tituloLimpo(l.titulo)} aria-label={tituloLimpo(l.titulo)} style={estilo} className="relative block flex-none transition-transform hover:z-10 hover:-translate-y-2 focus-visible:z-10">{capa}</Link>
        ) : <span key={`${l.id}-${i}`} style={estilo} className="relative block flex-none">{capa}</span>;
      })}
    </span>
  );
}

/** a segunda parte das telas de detalhe: no celular sobe como uma folha clara; no computador segue na cor */
export function Folha({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`flex-1 rounded-t-3xl px-5 py-6 lg:rounded-none lg:px-10 lg:pt-0 lg:pb-10 ${css.folha} ${className}`}>{children}</div>
  );
}
