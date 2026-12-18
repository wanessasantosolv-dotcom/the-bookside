"use client";

import { useState } from "react";
import { MapaPaises } from "@/components/numeros/MapaPaises";
import { MESES } from "@/lib/jornada";
import { type Pais } from "@/lib/nacionalidade";
import { numero, textoDias, type Numeros } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { Capas, contar, Folha, nota } from "./Pecas";

const palco = "px-5 pb-6 lg:px-10 lg:pb-10";
const titulo = "text-[17px] font-semibold";

export type GeneroLido = { nome: string; livros: LivroSalvo[] };

// ───────── os que marcaram ─────────

const diaPorExtenso = (iso: string) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1].toLowerCase()}`;

export function marcantesDoAno(n: Numeros) {
  const recente = n.lidos.filter((l) => l.lidoEm && !l.lidoSoAno && !l.lidoSoMes).sort((a, b) => b.lidoEm!.localeCompare(a.lidoEm!))[0];
  const menor = n.menosAmados[0];
  // nota empatada: entram todos os livros com ela
  const comNota = n.lidos.filter((l) => l.nota);
  const maiores = n.livroDoAno ? [n.livroDoAno, ...comNota.filter((l) => l.nota === n.livroDoAno!.nota && l !== n.livroDoAno)] : [];
  const menores = menor ? [menor, ...comNota.filter((l) => l.nota === menor.nota && l !== menor)] : [];
  return [
    n.livroDoAno ? { rotulo: "maior nota", valor: `${nota(n.livroDoAno.nota!)} ★`, livro: n.livroDoAno, livros: maiores } : null,
    n.maisLongo ? { rotulo: "mais longo", valor: `${numero(n.maisLongoPaginas ?? 0)} páginas`, livro: n.maisLongo } : null,
    n.maisRapido ? { rotulo: "mais rápido", valor: textoDias(n.maisRapido.dias), livro: n.maisRapido.l } : null,
    n.maisDemorado ? { rotulo: "mais demorado", valor: textoDias(n.maisDemorado.dias), livro: n.maisDemorado.l } : null,
    menor ? { rotulo: "menor nota", valor: `${nota(menor.nota!)} ★`, livro: menor, livros: menores } : null,
    recente ? { rotulo: "mais recente", valor: diaPorExtenso(recente.lidoEm!), livro: recente } : null,
  ].filter((d): d is { rotulo: string; valor: string; livro: LivroSalvo; livros?: LivroSalvo[] } => !!d);
}

// ───────── países ─────────

export type PaisLido = { pais: Pais; qtd: number; livros: LivroSalvo[] };

export function DetalhePaises({ lista, total, alheia }: { lista: PaisLido[]; total: number; alheia?: boolean }) {
  const [nome, setNome] = useState(lista[0].pais.nome);
  const p = lista.find((x) => x.pais.nome === nome) ?? lista[0];
  const sem = total - lista.reduce((t, x) => t + x.qtd, 0);
  return (
    <div className="flex flex-1 flex-col lg:col-span-2 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:pb-8">
      <div className="[--color-bege:var(--texto)] [--color-papel:var(--faixa)] lg:pl-10">
        <div className="lg:mx-auto lg:max-w-[calc((100dvh-300px)*1.7)]">
          <MapaPaises lista={lista} semMoldura corDoPais={(x) => (x.nome === p.pais.nome ? "var(--acento)" : "var(--apoio)")} onSelecionar={(x) => setNome(x.nome)} />
        </div>
      </div>
      <div aria-live="polite" className={`${palco} mt-3 lg:row-span-2 lg:mt-0`}>
        <p className="text-[10.5px] font-bold tracking-[.16em] uppercase opacity-60">{p === lista[0] ? "o país que você mais leu" : "país"}</p>
        <h3 className="mt-1 text-[30px] leading-tight font-extrabold tracking-[-.01em] break-words lg:text-[40px]">{p.pais.nome}<i className="text-[var(--acento)]" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>.</i></h3>
        <p className="mt-0.5 mb-3 text-[13px] opacity-70">{contar(p.qtd)}</p>
        <Capas livros={p.livros} />
      </div>
      <Folha className="lg:pt-4! lg:pb-0!">
        <ul>
          {lista.map((x) => (
            <li key={x.pais.nome}>
              <button type="button" aria-pressed={x === p} onClick={() => setNome(x.pais.nome)} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 border-b border-current/12 py-2.5 text-left">
                <b className={`text-[14.5px] font-bold ${x === p ? "text-[var(--acento)]" : ""}`}>{x.pais.nome}</b>
                <small className="text-[12.5px] opacity-65 tabular-nums">{x.qtd}</small>
                <span aria-hidden className="col-span-2 h-[3px] overflow-hidden rounded-full bg-current/10"><span className="block h-full rounded-full bg-[var(--acento)]" style={{ width: `${(x.qtd * 100) / lista[0].qtd}%`, opacity: x === p ? 1 : .55 }} /></span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12px] text-cinza">{sem > 0 ? `${contar(sem)} sem país identificado. ` : ""}{alheia ? "Pelo Wikidata." : "Pelo Wikidata e pelas suas correções."}</p>
      </Folha>
    </div>
  );
}

// ───────── jeito de ler ─────────

export const DESENHO = {
  fisico: ["M8 2h34a3 3 0 0 1 3 3v50a3 3 0 0 1-3 3H8a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z", "M11 2v56M20 16h16M20 22h10"],
  ebook: ["M8 2h32a5 5 0 0 1 5 5v46a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z", "M9 8h30v38H9zM21 52h6M15 17h18M15 24h18M15 31h11"],
  audio: ["M24 12A21 21 0 0 0 3 33v18a5 5 0 0 0 5 5h3a4 4 0 0 0 4-4V39a4 4 0 0 0-4-4H8v-2a16 16 0 0 1 32 0v2h-3a4 4 0 0 0-4 4v13a4 4 0 0 0 4 4h3a5 5 0 0 0 5-5V33A21 21 0 0 0 24 12z", "M9 42v7M39 42v7"],
} as const;

/** as citações guardadas no Início e em Descobrir; a barra dos versos vira quebra de linha */
export function Frases() {
  const guardadas = usePerfil((s) => s.palavrasGuardadas) ?? [];
  if (!guardadas.length) return null;
  return (
    <section className="mt-8 lg:mt-0">
      <h3 className={`${titulo} lg:text-[21px] lg:font-bold`}>frases que você guardou</h3>
      <ul className="mt-4 grid gap-7 lg:grid-cols-2 lg:gap-x-12">
        {[...guardadas].sort((a, b) => b.em.localeCompare(a.em)).map((c) => (
          <li key={c.id}>
            <figure>
              <blockquote className="font-revista text-[20px] leading-snug whitespace-pre-line lg:text-[22px]">“{c.texto.replace(/\s+\/\s+/g, "\n")}”</blockquote>
              <figcaption className="mt-2 text-[14px] text-cinza">{c.autor}, <cite>{c.obra}</cite></figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
