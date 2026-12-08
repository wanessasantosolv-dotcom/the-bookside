"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { MapaPaises } from "@/components/numeros/MapaPaises";
import { autoriaConhecida, linkDaAutoria } from "@/lib/autores";
import { corDoLivro } from "@/lib/cores";
import { autoresDoLivro, diversidadeDeAutoria, MESES, rankingDeAutores, rotuloAutoria, type CategoriaAutoria } from "@/lib/jornada";
import { generosDasAutoras, type GeneroAutoria, type Pais } from "@/lib/nacionalidade";
import { generoDoLivro, numero, textoDias, type Numeros } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { Capas, contar, Estrela, Folha, juntar, mesDe, nota } from "./Pecas";
import css from "./Jornada.module.css";

const palco = "px-5 pb-6 lg:px-10 lg:pb-10";
const titulo = "text-[17px] font-semibold";
const acao = "inline-flex min-h-11 items-center text-[15px] font-semibold text-bordo";

// ───────── o ano: a xícara da meta e a pilha de livros ─────────

/** cores das lombadas, sempre em pares com contraste */
const LOMBADAS = [
  ["#8297d1", "#272725"], ["#404b37", "#f6f0e5"], ["#ecaabb", "#272725"], ["#35466c", "#f6f0e5"],
  ["#d5dd76", "#272725"], ["#f4c429", "#272725"], ["#75132c", "#f6f0e5"], ["#e39a5b", "#272725"], ["#f6f0e5", "#75132c"],
];

function Xicara({ parte }: { parte: number }) {
  const id = useId();
  const nivel = 258 - 158 * Math.min(1, parte);
  return (
    <svg aria-hidden viewBox="0 0 270 278" className="block w-[230px] flex-none overflow-visible">
      <g fill="none" stroke="var(--texto)" strokeOpacity=".35" strokeWidth="8" strokeLinecap="round">
        <path className={css.vapor} d="M112 70c-16-16 14-26 0-46" />
        <path className={css.vapor} d="M148 70c-18-20 16-32 0-58" />
      </g>
      <path d="M204 122h14a34 34 0 0 1 0 84h-22" fill="none" stroke="var(--acento)" strokeWidth="17" />
      <path d="M48 88h164v112a70 70 0 0 1-70 70h-24a70 70 0 0 1-70-70z" fill="var(--acento)" />
      <clipPath id={id}><path d="M60 100h140v98a60 60 0 0 1-60 60h-20a60 60 0 0 1-60-60z" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x="60" y="100" width="140" height="160" fill="#f6f0e5" />
        {parte > 0 ? (
          <g className={css.cha}><path d={`M20 ${nivel}q20-9 40 0t40 0 40 0 40 0 40 0 40 0v180H20z`} fill="#d98a4b" /></g>
        ) : null}
      </g>
    </svg>
  );
}

export function DetalheAno({ n, dias, semData, atual }: { n: Numeros; dias: number; semData: number; atual: boolean }) {
  const meses = [...MESES.keys()].reverse().map((m) => ({ m, livros: n.lidos.filter((l) => mesDe(l) === m) }));
  const grupos = [...meses, { m: -1, livros: n.lidos.filter((l) => mesDe(l) < 0) }].filter((g) => g.livros.length);
  const incompleto = n.paginasConhecidas < n.total;
  return (
    <>
      <div className={`${palco} flex items-end justify-between gap-2 lg:flex-col lg:items-start lg:justify-start`}>
        <div className="min-w-0 self-start">
          <p className="text-[64px] leading-none font-medium tracking-tight text-[var(--acento)] tabular-nums">{numero(n.total)}</p>
          <p className="mt-1 text-[16px] leading-snug font-medium">{n.total === 1 ? "livro" : "livros"} em {n.ano}</p>
          {n.meta ? (
            <p className="mt-4 text-[14px] leading-snug">
              {n.faltam ? <><strong className="block text-[var(--acento)]">{n.faltam === 1 ? "falta 1" : `faltam ${numero(n.faltam)}`}</strong>para {numero(n.meta)}, cerca de {n.porSemana.toLocaleString("pt-BR")} por semana</> : <strong className="text-[var(--acento)]">meta de {numero(n.meta)} alcançada</strong>}
            </p>
          ) : null}
          {atual ? <Link href="/perfil/editar" className="mt-1 inline-flex min-h-11 items-center text-[14px] font-semibold text-[var(--acento)]">{n.meta ? "editar meta" : "definir meta"}</Link> : null}
        </div>
        {n.meta ? <Xicara parte={n.total / n.meta} /> : null}
      </div>
      <Folha>
        {n.total ? (
          <p className="text-[18px] leading-snug font-medium">
            {juntar([
              n.paginasConhecidas ? `${incompleto ? "pelo menos " : ""}${numero(n.paginas)} páginas` : "",
              dias ? `cerca de ${numero(dias)} ${dias === 1 ? "dia" : "dias"} de leitura` : "",
              n.media != null ? `nota média ${nota(n.media)}` : "",
            ].filter(Boolean))}
          </p>
        ) : null}
        <div className="mt-5 space-y-[3px]">
          {grupos.map((g) => (
            <div key={g.m} className="flex gap-2.5">
              <span className="w-8 flex-none pt-3 text-[13px] font-semibold">{g.m < 0 ? <><span aria-hidden>—</span><span className="sr-only">sem mês</span></> : MESES[g.m].slice(0, 3).toLowerCase()}</span>
              <ul className="min-w-0 flex-1 space-y-[3px]">
                {g.livros.map((l, i) => {
                  const h = [...l.id].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7);
                  const [fundo, tinta] = LOMBADAS[h % LOMBADAS.length];
                  return (
                    <li key={`${l.id}-${i}`} style={{ width: `${[96, 90, 100, 86, 94][h % 5]}%`, marginLeft: `${[2, 5, 0, 7, 3][h % 5]}%` }}>
                      <Link href={`/livro/${l.id}`} style={{ background: fundo, color: tinta }} className="flex min-h-11 items-center justify-between gap-2.5 rounded-[4px_8px_8px_4px] px-3.5 shadow-[inset_5px_0_0_rgba(0,0,0,.14),0_1px_0_rgba(39,39,37,.25)]">
                        <span className="truncate font-revista text-[16px]">{l.titulo}</span>
                        {l.nota ? <span className="flex-none text-[13px] font-semibold">{nota(l.nota)} ★</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        {semData ? <p className="mt-5 text-[14px] text-cinza">{contar(semData)} sem data. <Link href="/estantes/lidos" className="font-semibold text-bordo">Preencher datas</Link></p> : null}
      </Folha>
    </>
  );
}

// ───────── mês a mês ─────────

export function DetalheMeses({ n, inicial }: { n: Numeros; inicial: number }) {
  const [mes, setMes] = useState(inicial);
  const doMes = (m: number) => n.lidos.filter((l) => mesDe(l) === m).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0));
  const livros = doMes(mes);
  const notas = livros.map((l) => l.nota).filter((x): x is number => !!x);
  const semMes = n.lidos.filter((l) => mesDe(l) < 0).length;
  return (
    <>
      <div aria-live="polite" className={`${palco} min-h-[236px]`}>
        <h3 className="text-[46px] leading-none font-medium tracking-tight text-[var(--acento)]">{MESES[mes].toLowerCase()}</h3>
        <p className="mt-2 mb-4 text-[15px]">
          {contar(livros.length)}
          {notas.length ? ` · maior nota ${nota(notas[0])} ★` : ""}
          {notas.length > 1 && notas.at(-1)! < notas[0] ? ` · menor ${nota(notas.at(-1)!)} ★` : ""}
        </p>
        <Capas livros={livros} />
      </div>
      <Folha>
        <h3 className={titulo}>a maior nota de cada mês</h3>
        <div className="mt-3.5 grid grid-cols-4 gap-2.5">
          {MESES.map((nome, m) => {
            const lista = doMes(m);
            const on = m === mes;
            return (
              <button key={nome} type="button" aria-pressed={on} disabled={!lista.length} aria-label={`${nome.toLowerCase()}, ${contar(lista.length)}`} onClick={() => setMes(m)} className={`flex flex-col items-center gap-2 rounded-[14px] px-1 py-2 text-[13px] font-semibold disabled:text-cinza ${on ? "bg-bordo text-creme-quente" : lista.length ? "bg-creme-quente" : ""}`}>
                {lista[0] ? <CapaLivro titulo={lista[0].titulo} capa={lista[0].capa} cor={corDoLivro(lista[0].id)} className="w-[56px]" /> : <span className="aspect-[2/3] w-[56px] rounded-[3px] border border-dashed border-bege" />}
                <span>{nome.slice(0, 3).toLowerCase()}{lista.length ? ` · ${lista.length}` : ""}</span>
              </button>
            );
          })}
        </div>
        {semMes ? <p className="mt-3 text-[14px] text-cinza">{contar(semMes)} sem mês definido.</p> : null}
        <Link href={`/numeros/calendario?ano=${n.ano}`} className={`mt-2 ${acao}`}>abrir calendário →</Link>
      </Folha>
    </>
  );
}

// ───────── gêneros e autoria ─────────

const COR_AUTORIA: Record<CategoriaAutoria, string> = {
  feminina: "var(--color-grafico-1)", masculina: "var(--color-grafico-2)", "nao-binaria": "var(--color-grafico-4)",
  outra: "var(--color-grafico-5)", mista: "var(--color-grafico-6)", desconhecida: "var(--color-bege)",
};

export function DetalheGeneros({ n }: { n: Numeros }) {
  const generos = n.generos.filter((g) => g.nome !== "sem gênero");
  const sem = n.total - generos.reduce((t, g) => t + g.qtd, 0);
  const [escolhido, setEscolhido] = useState(generos[0]?.nome);
  const [todos, setTodos] = useState(false);
  const livros = n.lidos.filter((l) => generoDoLivro(l) === escolhido);
  const maior = generos[0]?.qtd ?? 1;

  const chave = [...new Set(n.lidos.flatMap((l) => autoresDoLivro(l.autor)))].sort().join("|");
  const [autorias, setAutorias] = useState<Record<string, GeneroAutoria | null> | null>(null);
  useEffect(() => {
    let vivo = true;
    generosDasAutoras(chave ? chave.split("|") : [])
      .then((g) => vivo && setAutorias({ ...g }))
      .catch(() => vivo && setAutorias({}));
    return () => { vivo = false; };
  }, [chave]);
  const partes = autorias ? diversidadeDeAutoria(n.lidos, (a) => autorias[a.toLowerCase()]).filter((p) => p.qtd) : [];
  const ranking = rankingDeAutores(n.lidos).filter((a) => autoriaConhecida(a.nome)).slice(0, 5);
  return (
    <>
      <div className={palco}>
        {generos.length ? (
          <>
            <div className="flex flex-wrap items-baseline gap-x-4">
              {(todos ? generos : generos.slice(0, 6)).map((g) => (
                <button key={g.nome} type="button" aria-pressed={g.nome === escolhido} onClick={() => setEscolhido(g.nome)} style={{ fontSize: 18 + Math.round((22 * g.qtd) / maior) }} className={`min-h-11 max-w-full text-left font-revista leading-[1.2] break-words lowercase decoration-[3px] underline-offset-[6px] ${g.nome === escolhido ? "text-[var(--acento)] underline" : ""}`}>
                  {g.nome}
                </button>
              ))}
              {generos.length > 6 && !todos ? <button type="button" onClick={() => setTodos(true)} className="min-h-11 text-[14px] font-semibold">+ {generos.length - 6} gêneros</button> : null}
            </div>
            <p aria-live="polite" className="mt-3 mb-2 text-[15px] font-semibold">{contar(livros.length)} · {Math.round((livros.length / n.total) * 100)}% do ano</p>
            <Capas livros={livros} largura="w-[88px]" />
          </>
        ) : <p className="text-[15px]">Nenhum gênero registrado.</p>}
        {sem && generos.length ? <p className="text-[13px]">{contar(sem)} sem gênero registrado.</p> : null}
      </div>
      <Folha>
        <h3 className={titulo}>quem escreveu</h3>
        {!autorias ? <p role="status" className="mt-3 text-[14px] text-cinza">Consultando autorias…</p> : (
          <>
            {n.total <= 60 ? (
              <div aria-hidden className="mt-3.5 grid grid-cols-12 gap-x-1.5 gap-y-2">
                {partes.flatMap((p) => Array.from({ length: p.qtd }, (_, i) => <Estrela key={`${p.categoria}-${i}`} cor={COR_AUTORIA[p.categoria]} className="w-full max-w-7" />))}
              </div>
            ) : null}
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
              {partes.map((p) => <li key={p.categoria} className="flex items-center gap-1.5"><Estrela cor={COR_AUTORIA[p.categoria]} className="size-3.5" />{rotuloAutoria[p.categoria]} · {p.qtd}</li>)}
            </ul>
            <p className="mt-2 text-[12px] text-cinza">Só o que está declarado no Wikidata.</p>
          </>
        )}
        {ranking.length ? (
          <>
            <h3 className={`mt-7 ${titulo}`}>quem você mais leu</h3>
            <ol className="mt-1">
              {ranking.map((a, i) => (
                <li key={a.nome}>
                  <Link href={linkDaAutoria(a.nome)} className="flex min-h-12 items-center justify-between gap-3">
                    <span className={`min-w-0 font-revista leading-tight break-words ${i ? "text-[18px]" : "text-[24px]"}`}>{a.nome}</span>
                    <span className="flex-none text-[14px] text-cinza">{contar(a.qtd)}{a.media ? ` · ${nota(a.media)} ★` : ""}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        ) : null}
      </Folha>
    </>
  );
}

// ───────── os que marcaram ─────────

const diaPorExtenso = (iso: string) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1].toLowerCase()}`;

export function marcantesDoAno(n: Numeros) {
  const recente = n.lidos.filter((l) => l.lidoEm && !l.lidoSoAno && !l.lidoSoMes).sort((a, b) => b.lidoEm!.localeCompare(a.lidoEm!))[0];
  const menor = n.menosAmados[0];
  return [
    n.livroDoAno ? { rotulo: "maior nota", valor: `${nota(n.livroDoAno.nota!)} ★`, livro: n.livroDoAno } : null,
    n.maisLongo ? { rotulo: "mais longo", valor: `${numero(n.maisLongoPaginas ?? 0)} páginas`, livro: n.maisLongo } : null,
    n.maisRapido ? { rotulo: "mais rápido", valor: textoDias(n.maisRapido.dias), livro: n.maisRapido.l } : null,
    n.maisDemorado ? { rotulo: "mais demorado", valor: textoDias(n.maisDemorado.dias), livro: n.maisDemorado.l } : null,
    menor ? { rotulo: "menor nota", valor: `${nota(menor.nota!)} ★`, livro: menor } : null,
    recente ? { rotulo: "mais recente", valor: diaPorExtenso(recente.lidoEm!), livro: recente } : null,
  ].filter((d): d is { rotulo: string; valor: string; livro: LivroSalvo } => !!d);
}

export function DetalheMarcantes({ n }: { n: Numeros }) {
  const lista = marcantesDoAno(n);
  const [i, setI] = useState(0);
  const d = lista[i] ?? lista[0];
  return (
    <>
      <div aria-live="polite" className={`${palco} flex flex-col items-center text-center`}>
        <h3 className="text-[17px] font-medium">{d.rotulo}</h3>
        <p className="mb-4 text-[40px] leading-tight font-medium tracking-tight text-[var(--acento)]">{d.valor}</p>
        <Link key={d.livro.id} href={`/livro/${d.livro.id}`} className={`flex flex-col items-center ${css.surge}`}>
          <CapaLivro titulo={d.livro.titulo} capa={d.livro.capa} cor={corDoLivro(d.livro.id)} className="w-[168px] lg:w-[220px]" />
          <span className="mt-3 max-w-[300px] font-revista text-[20px] leading-tight break-words">{d.livro.titulo}</span>
          <span className="mt-0.5 text-[14px]">{d.livro.autor}</span>
        </Link>
      </div>
      <Folha>
        <div className="grid grid-cols-3 gap-2.5">
          {lista.map((x, k) => (
            <button key={x.rotulo} type="button" aria-pressed={k === i} onClick={() => setI(k)} className={`flex min-h-[112px] flex-col justify-between gap-2 rounded-2xl p-3 text-left text-[14px] leading-tight font-semibold ${k === i ? "bg-bordo text-creme-quente" : "bg-creme-quente"}`}>
              {x.rotulo}
              <CapaLivro titulo={x.livro.titulo} capa={x.livro.capa} cor={corDoLivro(x.livro.id)} className="w-8" />
            </button>
          ))}
        </div>
      </Folha>
    </>
  );
}

// ───────── países ─────────

export type PaisLido = { pais: Pais; qtd: number; livros: LivroSalvo[] };

export function DetalhePaises({ lista, total }: { lista: PaisLido[]; total: number }) {
  const [nome, setNome] = useState(lista[0].pais.nome);
  const p = lista.find((x) => x.pais.nome === nome) ?? lista[0];
  const sem = total - lista.reduce((t, x) => t + x.qtd, 0);
  return (
    <>
      <div className={palco}>
        <div className="-mx-5 lg:mx-0 [--color-bege:var(--texto)] [--color-papel:var(--faixa)]">
          <MapaPaises lista={lista} semMoldura corDoPais={(x) => (x.nome === p.pais.nome ? "var(--acento)" : "var(--apoio)")} onSelecionar={(x) => setNome(x.nome)} />
        </div>
        <div aria-live="polite" className="mt-3">
          <h3 className="text-[34px] leading-tight font-medium tracking-tight break-words text-[var(--acento)]">{p.pais.nome}</h3>
          <p className="mt-0.5 mb-3 text-[15px]">{contar(p.qtd)}</p>
          <Capas livros={p.livros} />
        </div>
      </div>
      <Folha>
        <div className="flex flex-wrap gap-x-4">
          {lista.map((x) => (
            <button key={x.pais.nome} type="button" aria-pressed={x === p} onClick={() => setNome(x.pais.nome)} className={`min-h-11 text-left font-revista text-[19px] underline-offset-[5px] ${x === p ? "text-bordo underline" : ""}`}>
              {x.pais.nome} <span className="font-sans text-[13px] font-semibold">{x.qtd}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-cinza">{sem > 0 ? `${contar(sem)} sem país identificado. ` : ""}Nacionalidades identificadas pelo Wikidata.</p>
      </Folha>
    </>
  );
}

// ───────── jeito de ler ─────────

const DESENHO = {
  fisico: ["M8 2h34a3 3 0 0 1 3 3v50a3 3 0 0 1-3 3H8a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z", "M11 2v56M20 16h16M20 22h10"],
  ebook: ["M8 2h32a5 5 0 0 1 5 5v46a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z", "M9 8h30v38H9zM21 52h6M15 17h18M15 24h18M15 31h11"],
  audio: ["M24 12A21 21 0 0 0 3 33v18a5 5 0 0 0 5 5h3a4 4 0 0 0 4-4V39a4 4 0 0 0-4-4H8v-2a16 16 0 0 1 32 0v2h-3a4 4 0 0 0-4 4v13a4 4 0 0 0 4 4h3a5 5 0 0 0 5-5V33A21 21 0 0 0 24 12z", "M9 42v7M39 42v7"],
} as const;

export function DetalheFormatos({ n }: { n: Numeros }) {
  const lista = n.porFormato.filter((f) => f.qtd).sort((a, b) => b.qtd - a.qtd);
  const [id, setId] = useState(lista[0].id);
  const f = lista.find((x) => x.id === id) ?? lista[0];
  const guardadas = usePerfil((s) => s.palavrasGuardadas) ?? [];
  const ultimas = [...guardadas].sort((a, b) => b.em.localeCompare(a.em));
  return (
    <>
      <div className={palco}>
        <div className="flex items-end gap-3">
          {lista.map((x) => (
            <button key={x.id} type="button" aria-pressed={x === f} onClick={() => setId(x.id)} style={{ width: Math.max(60, Math.round(150 * Math.sqrt(x.qtd / lista[0].qtd))) }} className={`min-w-0 text-center text-[14px] font-semibold ${x === f ? "text-[var(--acento)]" : "text-[var(--apoio)]"}`}>
              <svg aria-hidden viewBox="0 0 48 60" className="mb-2 block w-full">
                <path d={DESENHO[x.id][0]} fill="currentColor" />
                <path d={DESENHO[x.id][1]} fill="none" stroke="var(--faixa)" strokeWidth="2" strokeLinecap="round" />
              </svg>
              {x.curto}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-5 mb-2 text-[20px] font-medium">{contar(f.qtd)} {f.onde}</p>
        <Capas livros={n.lidos.filter((l) => l.formato === f.id)} />
        {n.semFormato ? <p className="text-[13px]">{contar(n.semFormato)} sem formato registrado.</p> : null}
      </div>
      <Folha>
        <h3 className={titulo}>citações salvas</h3>
        {ultimas.length ? (
          <>
            <Citacao c={ultimas[0]} grande />
            {ultimas.length > 1 ? (
              <details className="mt-3">
                <summary className={`cursor-pointer ${acao}`}>ver todas ({ultimas.length})</summary>
                {ultimas.slice(1).map((c) => <Citacao key={c.id} c={c} />)}
              </details>
            ) : null}
          </>
        ) : <p className="mt-2 text-[15px] text-cinza">As citações que você salvar aparecem aqui.</p>}
      </Folha>
    </>
  );
}

function Citacao({ c, grande = false }: { c: { texto: string; autor: string; obra: string }; grande?: boolean }) {
  return (
    <figure className="mt-4">
      <blockquote className={`font-revista leading-snug italic ${grande ? "text-[22px]" : "text-[18px]"}`}>“{c.texto}”</blockquote>
      <figcaption className="mt-1.5 text-[14px] text-cinza">{c.autor} · <cite>{c.obra}</cite></figcaption>
    </figure>
  );
}
