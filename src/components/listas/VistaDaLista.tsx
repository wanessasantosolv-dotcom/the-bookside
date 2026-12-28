"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Leque } from "@/components/listas/Pecas";
import { chaveTitulo } from "@/lib/catalogo";
import type { LivroSalvo } from "@/lib/perfil-store";

export type ModoDaLista = "grade" | "lista";

/** grade ou lista, lembrando a última escolha (vale para todas as listas) */
export function useModoDaLista(): [ModoDaLista, (v: ModoDaLista) => void] {
  const [modo, setModo] = useState<ModoDaLista>("lista");
  useEffect(() => {
    try {
      if (localStorage.getItem("bookside-lista-modo") === "grade") setModo("grade");
    } catch {
      /* sem armazenamento */
    }
  }, []);
  const escolher = (v: ModoDaLista) => {
    setModo(v);
    try {
      localStorage.setItem("bookside-lista-modo", v);
    } catch {
      /* sem armazenamento */
    }
  };
  return [modo, escolher];
}

/** o topo de uma lista: cor das capas, leque, e o que vier em `children` embaixo do leque */
export function CabecaDaLista({ livros, esquerda, direita, children }: { livros: LivroSalvo[] | null; esquerda: ReactNode; direita?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden pb-6" style={livros ? undefined : { background: "var(--color-rosa-fundo)" }}>
      {livros ? (
        <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [transform:translateZ(0)]">
          <span className="absolute inset-0 bg-creme-quente" />
          {livros.slice(0, 3).map((l, i) => (
            <span key={l.id} className="absolute block h-[120%] w-[62%] opacity-70 blur-3xl" style={{ left: `${i * 34 - 10}%`, top: i % 2 ? "-6%" : "-20%" }}>
              <CapaAuto livro={l} className="h-full w-full [&>span:last-child]:hidden" />
            </span>
          ))}
          <span className="absolute inset-0 bg-creme/40" />
          <span className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-b from-transparent to-creme" />
        </span>
      ) : null}
      <div data-topo-proprio className="largura-app mx-auto box-content flex h-13 items-center justify-between px-3 pt-[env(safe-area-inset-top)]" style={{ maxWidth: 680 }}>
        {esquerda}
        {direita ?? null}
      </div>
      {livros ? (
        <div className="px-6 text-center">
          <Leque livros={livros} />
          {children}
        </div>
      ) : children}
    </div>
  );
}

/** nome da lista e de quem ela é */
export function TitulosDaLista({ nome, criador, total }: { nome: string; criador: string; total: number }) {
  return (
    <>
      <h1 className="mt-2 font-revista text-[29px] leading-[1.08]">{nome}</h1>
      <p className="mt-2.5 flex items-center justify-center gap-2 text-[12.5px] text-cinza">
        <span aria-hidden className="grid size-[22px] place-items-center rounded-full bg-bordo text-[11px] font-bold text-creme">{criador.slice(0, 1).toLowerCase()}</span>
        <span>de <b className="text-ameixa">{criador}</b> · {total} {total === 1 ? "livro" : "livros"}</span>
      </p>
    </>
  );
}

/** quanto da lista você já leu, o seletor grade/lista e os livros */
export function LivrosDaLista({ livros, lidos, guardados, aoGuardar, modo, aoMudarModo }: {
  livros: LivroSalvo[];
  lidos: Set<string>;
  guardados: Set<string>;
  aoGuardar: (b: LivroSalvo) => void;
  modo: ModoDaLista;
  aoMudarModo: (v: ModoDaLista) => void;
}) {
  const quantos = livros.filter((l) => lidos.has(chaveTitulo(l.titulo))).length;
  return (
    <div className="largura-app mx-auto w-full px-5 pt-4 pb-8" style={{ maxWidth: 680 }}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] font-bold">você já leu {quantos} de {livros.length}</p>
            <span role="group" aria-label="jeito de ver" className="flex rounded-full bg-creme-quente p-0.5">
              {([["grade", "ver em grade"], ["lista", "ver em lista"]] as const).map(([v, nome]) => (
                <button key={v} type="button" aria-label={nome} aria-pressed={modo === v} onClick={() => aoMudarModo(v)} className={`grid h-8 w-10 place-items-center rounded-full ${modo === v ? "bg-bordo text-creme" : "text-bordo"}`}>
                  <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    {v === "grade" ? (<><rect x="1" y="1" width="6" height="6" rx="1.5" /><rect x="9" y="1" width="6" height="6" rx="1.5" /><rect x="1" y="9" width="6" height="6" rx="1.5" /><rect x="9" y="9" width="6" height="6" rx="1.5" /></>) : (<><rect x="1" y="2" width="14" height="2.4" rx="1.2" /><rect x="1" y="6.8" width="14" height="2.4" rx="1.2" /><rect x="1" y="11.6" width="14" height="2.4" rx="1.2" /></>)}
                  </svg>
                </button>
              ))}
            </span>
          </div>
          <span aria-hidden className="mt-2 block h-1.5 rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${(100 * quantos) / Math.max(1, livros.length)}%` }} /></span>
          <ul className={modo === "grade" ? "mt-5 grid grid-cols-3 gap-x-2.5 gap-y-5 sm:grid-cols-4 lg:grid-cols-5" : "mt-2"}>
            {livros.map((b, i) => {
              const k = chaveTitulo(b.titulo);
              const lido = lidos.has(k);
              const ja = lido || guardados.has(k);
              const acao = ja ? (
                <span className="flex min-h-10 items-center justify-center gap-1 text-center text-[11px] font-medium text-cinza">✓ {lido ? "lido" : "na sua estante"}</span>
              ) : (
                <button type="button" aria-label={`adicionar ${b.titulo} à estante quero ler`} onClick={() => aoGuardar(b)} className="flex min-h-10 w-full items-center justify-center gap-1 rounded-full border border-bordo/40 px-3 text-center text-[12px] font-bold text-bordo">
                  <span aria-hidden className="text-[15px] leading-none">+</span> quero ler
                </button>
              );
              const selo = lido ? <span role="img" aria-label="você já leu" className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-bordo text-[13px] font-bold text-creme">✓</span> : null;
              return modo === "grade" ? (
                <li key={b.id} className="relative">
                  <Link href={`/livro/${b.id}`} aria-label={b.titulo} className="block"><CapaAuto livro={b} className="w-full" /></Link>
                  {selo}
                  <p className="mt-2 line-clamp-2 font-revista text-[14px] leading-tight">{b.titulo}</p>
                  <p className="mt-0.5 truncate text-[11px] text-cinza">{b.autor}</p>
                  <div className="mt-1.5">{acao}</div>
                </li>
              ) : (
                <li key={b.id} className="flex items-center gap-3.5 border-b border-linha py-3">
                  <span aria-hidden className="w-5 flex-none text-center font-revista text-[17px] text-cinza/70">{i + 1}</span>
                  <Link href={`/livro/${b.id}`} aria-label={b.titulo} className="relative block w-11 flex-none"><CapaAuto livro={b} className="w-full" />{selo ? <span aria-hidden className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-bordo text-[11px] font-bold text-creme">✓</span> : null}</Link>
                  <Link href={`/livro/${b.id}`} className="min-w-0 flex-1">
                    <span className="line-clamp-2 block font-revista text-[17px] leading-tight">{b.titulo}</span>
                    <span className="mt-0.5 block truncate text-[12px] text-cinza">{b.autor}</span>
                  </Link>
                  <div className="w-[104px] flex-none">{acao}</div>
                </li>
              );
            })}
          </ul>
    </div>
  );
}
