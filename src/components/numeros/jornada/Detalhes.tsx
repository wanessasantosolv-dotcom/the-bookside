"use client";

import { useRef, useState } from "react";
import { MapaInterativo } from "@/components/numeros/MapaInterativo";
import lavado from "@/components/ui/Lavado.module.css";
import { useBloco } from "@/components/ui/TelaCheia";
import { Titulo } from "@/components/ui/Titulo";
import { quantosContinentes } from "@/lib/conquistas";
import { MESES } from "@/lib/jornada";
import { type Pais } from "@/lib/nacionalidade";
import { numero, textoDias, diasDeLeitura, paginasDoLivro, type Numeros } from "@/lib/numeros";
import { type LivroSalvo } from "@/lib/perfil-store";
import { extremosDeNota, bandeira } from "@/lib/destaques-leitura";
import { contar, nota, Parede } from "./Pecas";

export type GeneroLido = { nome: string; livros: LivroSalvo[] };

// ───────── os que marcaram ─────────

const diaPorExtenso = (iso: string) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1].toLowerCase()}`;

export function marcantesDoAno(n: Numeros) {
  const { maior, menor, melhores, menores } = extremosDeNota(n.lidos);
  const por = (rotulo: string, valor: string, livros: LivroSalvo[]) => livros.length ? { rotulo, valor, livro: livros[0], livros } : null;
  const pag = n.lidos.filter(l => (paginasDoLivro(l) ?? 0) > 0);
  const maxPag = Math.max(0, ...pag.map(l => paginasDoLivro(l)!));
  const minPag = Math.min(...pag.map(l => paginasDoLivro(l)!));
  const antigos = n.lidos.filter(l => l.ano && l.ano > 0);
  const velho = Math.min(...antigos.map(l => l.ano!));
  const recentes = n.lidos.filter(l => l.lidoEm && !l.lidoSoAno && !l.lidoSoMes);
  const ultimo = recentes.map(l => l.lidoEm!.slice(0,10)).sort().at(-1);
  return [
    por("maior nota", maior !== null ? `${nota(maior)} ★` : "", melhores),
    por("mais longo", `${numero(maxPag)} páginas`, pag.filter(l => paginasDoLivro(l) === maxPag)),
    minPag !== maxPag ? por("mais curto", `${numero(minPag)} páginas`, pag.filter(l => paginasDoLivro(l) === minPag)) : null,
    n.maisRapido ? por("mais rápido", textoDias(n.maisRapido.dias), n.lidos.filter(l => diasDeLeitura(l) === n.maisRapido!.dias)) : null,
    n.maisDemorado ? por("mais demorado", textoDias(n.maisDemorado.dias), n.lidos.filter(l => diasDeLeitura(l) === n.maisDemorado!.dias)) : null,
    por("menor nota", menor !== null ? `${nota(menor)} ★` : "", menores),
    por("mais antigo", String(velho), antigos.filter(l => l.ano === velho)),
    ultimo ? por("mais recente", diaPorExtenso(ultimo), recentes.filter(l => l.lidoEm!.slice(0,10) === ultimo)) : null,
  ].filter((d): d is NonNullable<typeof d> => !!d);
}

// ───────── países ─────────

export type PaisLido = { pais: Pais; qtd: number; livros: LivroSalvo[] };

const cartao = "rounded-3xl p-5 lg:p-7";

export function DetalhePaises({ lista, total, alheia }: { lista: PaisLido[]; total: number; alheia?: boolean }) {
  const [nome, setNome] = useState(lista[0].pais.nome);
  const topo = useRef<HTMLDivElement>(null);
  const p = lista.find((x) => x.pais.nome === nome) ?? lista[0];
  const sem = total - lista.reduce((t, x) => t + x.qtd, 0);
  const continentes = quantosContinentes(lista.map((x) => x.pais.codigo));
  const daLista = (x: string) => { setNome(x); topo.current?.scrollIntoView({ block: "start", behavior: "smooth" }); };
  return (
    <div className="w-full px-5 pb-10 lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start lg:gap-x-8 lg:px-10">
      <div ref={topo} className="min-w-0 scroll-mt-20">
        <div style={useBloco()} className={`${lavado.azul} ${cartao}`}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="flex items-baseline gap-2"><b className="text-[44px] leading-none font-semibold tracking-[-.04em] tabular-nums">{lista.length}</b><span className="text-[17px] font-medium">{lista.length === 1 ? "país" : "países"}</span></p>
            {continentes ? <p className="text-[13px]">{continentes} {continentes === 1 ? "continente" : "continentes"}</p> : null}
          </div>
          <div className="mt-3"><MapaInterativo limpo paises={lista.map((x) => ({ ...x.pais, qtd: x.qtd }))} selecionado={p.pais.nome} selecionar={(x) => setNome(x.nome)} destaque="currentColor" /></div>
        </div>
        <div role="group" aria-label="escolher um país" className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
          {lista.map((x) => <button key={x.pais.nome} type="button" aria-pressed={x === p} onClick={() => setNome(x.pais.nome)} className={`min-h-11 flex-none rounded-full px-4 text-[14px] font-semibold ${x === p ? "bg-[var(--color-texto-post)] text-creme" : "bg-papel text-texto-post"}`}>{bandeira(x.pais.codigo)} {x.pais.nome} {x.qtd}</button>)}
        </div>
      </div>
      <div className="min-w-0">
        <section aria-live="polite" className={`mt-3 bg-creme-quente ${cartao} lg:mt-0`}>
          <div className="flex items-baseline justify-between gap-3"><Titulo className="min-w-0 break-words">{p.pais.nome}</Titulo><span className="flex-none text-[13px] text-cinza">{contar(p.qtd)}</span></div>
          <div className="mt-4"><Parede livros={p.livros} /></div>
        </section>
        {lista.length > 1 ? <ul className="mt-4">
          {lista.map((x) => (
            <li key={x.pais.nome}>
              <button type="button" aria-label={`${x.pais.nome}, ${contar(x.qtd)}`} onClick={() => daLista(x.pais.nome)} className="flex min-h-14 w-full items-center gap-4 text-left text-texto-post">
                <span aria-hidden className="w-8 flex-none text-[26px] leading-none">{bandeira(x.pais.codigo)}</span>
                <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{x.pais.nome}</span>
                <span className="flex-none text-[13px] text-cinza tabular-nums">{contar(x.qtd)}</span>
                <svg aria-hidden className="size-4 flex-none text-cinza" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
              </button>
            </li>
          ))}
        </ul> : null}
        <p className="mt-3 text-[12px] text-cinza">{sem > 0 ? `${contar(sem)} sem país identificado. ` : ""}{alheia ? "pelo Wikidata." : "pelo Wikidata e pelas suas correções."}</p>
      </div>
    </div>
  );
}

// ───────── jeito de ler ─────────

export const DESENHO = {
  fisico: ["M8 2h34a3 3 0 0 1 3 3v50a3 3 0 0 1-3 3H8a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z", "M11 2v56M20 16h16M20 22h10"],
  ebook: ["M8 2h32a5 5 0 0 1 5 5v46a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z", "M9 8h30v38H9zM21 52h6M15 17h18M15 24h18M15 31h11"],
  audio: ["M24 12A21 21 0 0 0 3 33v18a5 5 0 0 0 5 5h3a4 4 0 0 0 4-4V39a4 4 0 0 0-4-4H8v-2a16 16 0 0 1 32 0v2h-3a4 4 0 0 0-4 4v13a4 4 0 0 0 4 4h3a5 5 0 0 0 5-5V33A21 21 0 0 0 24 12z", "M9 42v7M39 42v7"],
} as const;
