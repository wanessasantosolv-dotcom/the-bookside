"use client";

import Link from "next/link";
import { useEffect, useId, useState, type CSSProperties } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { MapaPaises } from "@/components/numeros/MapaPaises";
import { autoriaConhecida, linkDaAutoria } from "@/lib/autores";
import { corDoLivro } from "@/lib/cores";
import { autoresDoLivro, diversidadeDeAutoria, MESES, rankingDeAutores, rotuloAutoria, type CategoriaAutoria } from "@/lib/jornada";
import { generosDasAutoras, type GeneroAutoria, type Pais } from "@/lib/nacionalidade";
import { numero, textoDias, type Numeros } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { Capas, contar, Estrela, Folha, juntar, Leque, mesDe, nomeDePessoa, nota, tituloLimpo } from "./Pecas";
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
    <svg aria-hidden viewBox="0 0 270 278" className="block w-[230px] flex-none overflow-visible lg:w-[190px]">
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

const lombadaDe = (id: string) => {
  const h = [...id].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { h, fundo: LOMBADAS[h % LOMBADAS.length][0], tinta: LOMBADAS[h % LOMBADAS.length][1] };
};

/** no computador, o ano vira uma estante: os livros em pé, de janeiro a dezembro */
function Estante({ grupos, total }: { grupos: { m: number; livros: LivroSalvo[] }[]; total: number }) {
  return (
    <div className="@container hidden lg:block">
      <ol className="flex flex-wrap items-end gap-y-7" style={{ "--lombada": `clamp(30px, calc((100cqw - ${grupos.length * 14}px) / ${total}), 48px)` } as CSSProperties}>
        {grupos.map((g) => (
          <li key={g.m} className="max-w-full">
            <ul className="flex flex-wrap items-end border-b-[6px] border-[var(--acento)] pr-3.5">
              {g.livros.map((l, i) => {
                const { h, fundo, tinta } = lombadaDe(l.id);
                return (
                  <li key={`${l.id}-${i}`} className="w-[var(--lombada)]" style={{ height: `calc(clamp(190px, 36vh, 320px) * ${[0.94, 0.86, 1, 0.9, 0.82][h % 5]})` }}>
                    <Link href={`/livro/${l.id}`} title={l.titulo} style={{ background: fundo, color: tinta }} className="flex size-full flex-col items-center justify-between gap-2 rounded-t-[4px] py-3 shadow-[inset_-3px_0_0_rgba(0,0,0,.14),inset_0_0_0_.5px_rgba(39,39,37,.25)] transition-transform hover:-translate-y-2">
                      <span className="min-h-0 truncate font-revista text-[15px] leading-none [writing-mode:vertical-rl]">{tituloLimpo(l.titulo)}</span>
                      {l.nota ? <span className="flex-none text-[11px] leading-none font-bold">{nota(l.nota)}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[14px] font-semibold whitespace-nowrap">{g.m < 0 ? "sem mês" : MESES[g.m].slice(0, 3)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function DetalheAno({ n, dias, semData, atual }: { n: Numeros; dias: number; semData: number; atual: boolean }) {
  const meses = [...MESES.keys()].reverse().map((m) => ({ m, livros: n.lidos.filter((l) => mesDe(l) === m) }));
  const grupos = [...meses, { m: -1, livros: n.lidos.filter((l) => mesDe(l) < 0) }].filter((g) => g.livros.length);
  const incompleto = n.paginasConhecidas < n.total;
  const resumo = juntar([
              n.paginasConhecidas ? `${incompleto ? "pelo menos " : ""}${numero(n.paginas)} páginas` : "",
              dias ? `cerca de ${numero(dias)} ${dias === 1 ? "dia" : "dias"} de leitura` : "",
              n.media != null ? `nota média ${nota(n.media)}` : "",
            ].filter(Boolean));
  return (
    <>
      <div className={`${palco} flex items-end justify-between gap-2 lg:col-span-2 lg:items-center lg:justify-start lg:gap-16 lg:pb-8`}>
        <div className="min-w-0 self-start lg:self-center">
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
        {n.total ? <p className="hidden max-w-[300px] text-[22px] leading-snug font-medium lg:block">{resumo}</p> : null}
      </div>
      <Folha className="lg:col-span-2">
        {n.total ? <p className="text-[18px] leading-snug font-medium lg:hidden">{resumo}</p> : null}
        <Estante grupos={[...grupos].sort((a, b) => (a.m < 0 ? 12 : a.m) - (b.m < 0 ? 12 : b.m))} total={n.total} />
        <div className="mt-5 space-y-[3px] lg:hidden">
          {grupos.map((g) => (
            <div key={g.m} className="flex gap-2.5">
              <span className="w-8 flex-none pt-3 text-[13px] font-semibold">{g.m < 0 ? <><span aria-hidden>—</span><span className="sr-only">sem mês</span></> : MESES[g.m].slice(0, 3).toLowerCase()}</span>
              <ul className="min-w-0 flex-1 space-y-[3px]">
                {g.livros.map((l, i) => {
                  const { h, fundo, tinta } = lombadaDe(l.id);
                  return (
                    <li key={`${l.id}-${i}`} style={{ width: `${[96, 90, 100, 86, 94][h % 5]}%`, marginLeft: `${[2, 5, 0, 7, 3][h % 5]}%` }}>
                      <Link href={`/livro/${l.id}`} style={{ background: fundo, color: tinta }} className="flex min-h-11 items-center justify-between gap-2.5 rounded-[4px_8px_8px_4px] px-3.5 shadow-[inset_5px_0_0_rgba(0,0,0,.14),0_1px_0_rgba(39,39,37,.25)]">
                        <span className="truncate font-revista text-[16px]">{tituloLimpo(l.titulo)}</span>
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

/** os livros empatados na maior (ou na menor) nota; a menor só existe quando houve notas diferentes */
function extremos(livros: LivroSalvo[]) {
  const notas = livros.map((l) => l.nota).filter((x): x is number => !!x);
  const maior = notas.length ? Math.max(...notas) : null;
  const menor = notas.length && Math.min(...notas) < maior! ? Math.min(...notas) : null;
  return {
    maior: { nota: maior, livros: maior ? livros.filter((l) => l.nota === maior) : [] },
    menor: { nota: menor, livros: menor ? livros.filter((l) => l.nota === menor) : [] },
  };
}

export function DetalheMeses({ n, inicial }: { n: Numeros; inicial: number }) {
  const [mes, setMes] = useState(inicial);
  const [lado, setLado] = useState<"maior" | "menor">("maior");
  const doMes = (m: number) => n.lidos.filter((l) => mesDe(l) === m);
  const livros = doMes(mes);
  const { maior, menor } = extremos(livros);
  const outros = livros.filter((l) => !maior.livros.includes(l) && !menor.livros.includes(l)).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0));
  const grupos = [
    { rotulo: maior.nota ? `${menor.nota ? "maior nota" : "nota"} ${nota(maior.nota)} ★` : "", livros: maior.livros },
    { rotulo: menor.nota ? `menor nota ${nota(menor.nota)} ★` : "", livros: menor.livros },
    { rotulo: maior.nota ? "os outros" : "", livros: outros },
  ].filter((g) => g.livros.length);
  const semMes = n.lidos.filter((l) => mesDe(l) < 0).length;
  return (
    <>
      <div aria-live="polite" className={palco}>
        <h3 className="text-[46px] leading-none font-medium tracking-tight text-[var(--acento)] lg:text-[60px]">{MESES[mes]}</h3>
        <p className="mt-2 mb-4 text-[15px] lg:text-[17px]">{contar(livros.length)}</p>
        {/* no celular as notas ficam lado a lado e rolam; no computador quebram de linha */}
        <div className="-mx-5 flex gap-6 overflow-x-auto px-5 pb-3 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:gap-x-8 lg:gap-y-5 lg:px-0">
          {grupos.map((g, i) => (
            <div key={i} className="flex-none lg:max-w-full">
              <p className="mb-2 min-h-5 text-[14px] font-semibold whitespace-nowrap">{g.rotulo}</p>
              <ul className="flex gap-2.5 lg:flex-wrap">
                {g.livros.map((l, k) => (
                  <li key={`${l.id}-${k}`} className="flex-none">
                    <Link href={`/livro/${l.id}`} aria-label={l.titulo} title={l.titulo} className="block">
                      <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-20" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <Folha>
        <div role="group" aria-label="Capas de cada mês" className="flex gap-5">
          {(["maior", "menor"] as const).map((x) => (
            <button key={x} type="button" aria-pressed={lado === x} onClick={() => setLado(x)} className={`min-h-11 text-[17px] font-semibold decoration-2 underline-offset-[6px] ${lado === x ? "text-bordo underline" : "text-cinza"}`}>{x} nota</button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2.5">
          {MESES.map((nome, m) => {
            const lista = doMes(m);
            const ex = extremos(lista)[lado];
            const on = m === mes;
            const vistos = ex.livros.slice(0, 3);
            return (
              <button key={nome} type="button" aria-pressed={on} disabled={!lista.length} aria-label={`${nome}, ${contar(lista.length)}${ex.nota ? `, ${lado} nota ${nota(ex.nota)}: ${juntar(ex.livros.map((l) => l.titulo))}` : ""}`} onClick={() => setMes(m)} className={`flex flex-col items-center gap-2 rounded-[14px] px-1 py-2 text-[13px] font-semibold ${on ? "bg-bordo text-creme-quente" : lista.length ? css.bloco : ""}`}>
                {/* empates aparecem juntos, em leque */}
                <span className="flex h-[78px] items-center">
                  {vistos.length ? <Leque links={false} livros={vistos} largura={vistos.length > 2 ? 44 : 52} passo={vistos.length > 2 ? 13 : 22} /> : <span className="block h-[78px] w-[52px] rounded-[3px] border border-dashed border-current opacity-35" />}
                  {ex.livros.length > 3 ? <span className="ml-0.5 text-[11px]">+{ex.livros.length - 3}</span> : null}
                </span>
                <span>{nome.slice(0, 3)}{ex.nota ? <> · {nota(ex.nota)} ★</> : null}</span>
              </button>
            );
          })}
        </div>
        {lado === "menor" ? <p className="mt-3 text-[13px] text-cinza">Meses com uma nota só ficam sem menor nota.</p> : null}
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

export type GeneroLido = { nome: string; livros: LivroSalvo[] };

export function DetalheGeneros({ n, generos }: { n: Numeros; generos: GeneroLido[] }) {
  const sem = n.total - generos.reduce((t, g) => t + g.livros.length, 0);
  const maior = Math.max(1, ...generos.map((g) => g.livros.length));
  const chave = [...new Set(n.lidos.flatMap((l) => autoresDoLivro(l.autor)))].sort().join("|");
  const [autorias, setAutorias] = useState<Record<string, GeneroAutoria | null> | null>(null);
  useEffect(() => {
    let vivo = true;
    generosDasAutoras(chave ? chave.split("|") : [])
      .then((g) => vivo && setAutorias({ ...g }))
      .catch(() => vivo && setAutorias({}));
    return () => { vivo = false; };
  }, [chave]);
  // o que a pessoa corrigiu vale mais que o Wikidata
  const corrigidas = new Map(n.lidos.flatMap((l) => (l.autoriaGenero ? [[l.autor.trim().toLowerCase(), l.autoriaGenero] as const] : [])));
  const partes = autorias ? diversidadeDeAutoria(n.lidos, (a) => corrigidas.get(a.toLowerCase()) ?? autorias[a.toLowerCase()]).filter((p) => p.qtd) : [];
  const ranking = rankingDeAutores(n.lidos).filter((a) => autoriaConhecida(a.nome)).slice(0, 5);
  return (
    <>
      {/* todos os livros do ano, arrumados por gênero */}
      <div className={palco}>
        {generos.length ? (
          <ul className="flex flex-wrap gap-x-7 gap-y-5 lg:gap-x-9 lg:gap-y-7">
            {generos.map((g) => {
              const q = g.livros.length;
              return (
                <li key={g.nome} className="max-w-full">
                  <h3 style={{ fontSize: 17 + Math.round((15 * q) / maior) }} className={`mb-2 font-revista leading-tight ${q === maior ? "text-[var(--acento)]" : ""}`}>
                    {g.nome} <span className="font-sans text-[13px] font-semibold">{q}</span>
                  </h3>
                  <div className="@container max-w-full" style={{ width: 64 + (q - 1) * 34 }}><ul className="flex">
                    {g.livros.map((l, i) => (
                      <li key={`${l.id}-${i}`} className="relative w-16 flex-none transition-transform hover:z-10 hover:-translate-y-2 focus-within:z-10" style={{ marginLeft: i ? `calc(min(34px, (100cqw - 64px) / ${q - 1}) - 64px)` : 0 }}>
                        <Link href={`/livro/${l.id}`} aria-label={l.titulo} title={l.titulo} className="block"><CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></Link>
                      </li>
                    ))}
                  </ul></div>
                </li>
              );
            })}
          </ul>
        ) : <p className="text-[15px]">Nenhum gênero registrado.</p>}
        {sem && generos.length ? <p className="mt-4 text-[13px]">{contar(sem)} sem gênero registrado.</p> : null}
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
            <p className="mt-2 text-[12px] text-cinza">Pelo Wikidata e pelas suas correções.</p>
          </>
        )}
        {ranking.length ? (
          <>
            <h3 className={`mt-7 ${titulo}`}>quem você mais leu</h3>
            <ol className="mt-1">
              {ranking.map((a, i) => (
                <li key={a.nome}>
                  <Link href={linkDaAutoria(a.nome)} className="flex min-h-12 items-center justify-between gap-3 py-2">
                    <span className="min-w-0">
                      <span className={`block font-revista leading-tight break-words ${i ? "text-[18px]" : "text-[26px]"}`}>{nomeDePessoa(a.nome)}</span>
                      <span className="block text-[14px] text-cinza">{contar(a.qtd)}{a.media ? ` · ${nota(a.media)} ★` : ""}</span>
                    </span>
                    <Leque links={false} livros={a.livros.slice(0, 5)} largura={i ? 36 : 54} passo={i ? 18 : 24} />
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
          <span className="mt-3 max-w-[300px] font-revista text-[20px] leading-tight break-words">{tituloLimpo(d.livro.titulo)}</span>
          <span className="mt-0.5 text-[14px]">{d.livro.autor}</span>
        </Link>
      </div>
      <Folha>
        <div className="grid grid-cols-3 gap-2.5">
          {lista.map((x, k) => (
            <button key={x.rotulo} type="button" aria-pressed={k === i} onClick={() => setI(k)} className={`flex min-h-[112px] flex-col justify-between gap-2 rounded-2xl p-3 text-left text-[14px] leading-tight font-semibold ${k === i ? "bg-bordo text-creme-quente" : css.bloco}`}>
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
    <div className="flex flex-1 flex-col lg:col-span-2 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:pb-8">
      <div className="[--color-bege:var(--texto)] [--color-papel:var(--faixa)] lg:pl-10">
        <div className="lg:mx-auto lg:max-w-[calc((100dvh-300px)*1.7)]">
          <MapaPaises lista={lista} semMoldura corDoPais={(x) => (x.nome === p.pais.nome ? "var(--acento)" : "var(--apoio)")} onSelecionar={(x) => setNome(x.nome)} />
        </div>
      </div>
      <div aria-live="polite" className={`${palco} mt-3 lg:row-span-2 lg:mt-0`}>
        <h3 className="text-[34px] leading-tight font-medium tracking-tight break-words text-[var(--acento)] lg:text-[46px]">{p.pais.nome}</h3>
        <p className="mt-0.5 mb-3 text-[15px] lg:text-[17px]">{contar(p.qtd)}</p>
        <Capas livros={p.livros} />
      </div>
      <Folha className="lg:pt-4! lg:pb-0!">
        <div className="flex flex-wrap gap-x-4 lg:gap-x-6">
          {lista.map((x) => (
            <button key={x.pais.nome} type="button" aria-pressed={x === p} onClick={() => setNome(x.pais.nome)} className={`min-h-11 text-left font-revista text-[19px] underline-offset-[5px] ${x === p ? "text-bordo underline" : ""}`}>
              {x.pais.nome} <span className="font-sans text-[13px] font-semibold">{x.qtd}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-cinza">{sem > 0 ? `${contar(sem)} sem país identificado. ` : ""}Pelo Wikidata e pelas suas correções.</p>
      </Folha>
    </div>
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
