"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { autoriaConhecida, linkDaAutoria } from "@/lib/autores";
import { corDoLivro } from "@/lib/cores";
import { diaDaData } from "@/lib/datas";
import { autoresDoLivro, diversidadeDeAutoria, MESES, rankingDeAutores, rotuloAutoria, type CategoriaAutoria } from "@/lib/jornada";
import { generosDasAutoras, type GeneroAutoria } from "@/lib/nacionalidade";
import { numero, type Numeros } from "@/lib/numeros";
import type { LivroSalvo } from "@/lib/perfil-store";
import { Frases, marcantesDoAno, type GeneroLido } from "./Detalhes";
import { Capas, contar, Estrela, mesDe, nomeDePessoa, nota, tituloLimpo } from "./Pecas";

/*
 * As telas abertas da jornada, cada uma com a sua composição:
 * o ano numa estante, os meses num calendário de capas, os gêneros num mosaico,
 * os marcantes numa premiação e o jeito de ler em três objetos que enchem.
 */

const MES_CURTO = MESES.map((m) => m.slice(0, 3).toLowerCase());
const diaCurto = (iso: string) => { const d = diaDaData(iso)!; return `${Number(d.slice(8, 10))} ${MES_CURTO[Number(d.slice(5, 7)) - 1]}`; };
const porData = (a: LivroSalvo, b: LivroSalvo) => (a.lidoEm ?? "9999").localeCompare(b.lidoEm ?? "9999");

function Capa({ l, className = "", estilo }: { l: LivroSalvo; className?: string; estilo?: CSSProperties }) {
  return (
    <Link href={`/livro/${l.id}`} title={tituloLimpo(l.titulo)} aria-label={tituloLimpo(l.titulo)} style={estilo} className={`block flex-none transition-transform hover:-translate-y-1 ${className}`}>
      <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" />
    </Link>
  );
}

function Secao({ children, destaque }: { children: string; destaque: string }) {
  const i = children.lastIndexOf(destaque);
  return <h3 className="font-revista text-[20px] font-semibold lg:text-[23px]">{children.slice(0, i)}<em className="font-normal text-[var(--acento)]">{destaque}</em>{children.slice(i + destaque.length)}</h3>;
}

/** o primeiro e o último livro do ano, com a seta entre eles */
function DoPrimeiroAoUltimo({ lidos }: { lidos: LivroSalvo[] }) {
  const comData = lidos.filter((l) => l.lidoEm && !l.lidoSoAno && !l.lidoSoMes).sort(porData);
  if (comData.length < 2) return null;
  const [a, b] = [comData[0], comData.at(-1)!];
  return (
    <div className="flex items-center gap-3">
      <Capa l={a} className="w-[62px] lg:w-[76px]" />
      <div className="flex-1 text-center text-[12px] leading-snug lg:text-[13px]">
        <span className="font-revista text-[17px] leading-tight italic text-[var(--acento)] lg:text-[20px]">do primeiro<br />ao último</span>
        <svg aria-hidden viewBox="0 0 120 14" className="mx-auto mt-1.5 block h-3.5 w-[110px]"><path d="M2 7h112m-6-5 6 5-6 5" fill="none" stroke="var(--acento)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 4" /></svg>
        <span className="opacity-80">{diaCurto(a.lidoEm!)} · {diaCurto(b.lidoEm!)}</span>
      </div>
      <Capa l={b} className="w-[62px] lg:w-[76px]" />
    </div>
  );
}

// ───────── o ano: todas as capas numa estante ─────────

function Anel({ pct }: { pct: number }) {
  return (
    <span aria-hidden className="relative grid size-[60px] flex-none place-items-center lg:size-[72px]">
      <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90" fill="none">
        <circle cx="32" cy="32" r="27" stroke="var(--acento)" strokeOpacity=".16" strokeWidth="5" />
        <circle cx="32" cy="32" r="27" stroke="var(--acento)" strokeWidth="5" strokeLinecap="round" pathLength="100" strokeDasharray={`${pct} 100`} strokeOpacity={pct ? 1 : 0} />
      </svg>
      <b className="text-[13px] text-[var(--acento)] tabular-nums">{pct}%</b>
    </span>
  );
}

export function DetalheAno({ n, semData, atual }: { n: Numeros; semData: number; atual: boolean }) {
  const livros = [...n.lidos].sort(porData);
  const autores = new Set(n.lidos.flatMap((l) => autoresDoLivro(l.autor ?? "").map((a) => a.toLocaleLowerCase("pt-BR")))).size;
  const pct = n.meta ? Math.min(100, Math.floor((n.total * 100) / n.meta)) : 0;
  return (
    <div className="mx-auto w-full max-w-[840px] px-5 pb-8 lg:px-10">
      <div className="flex items-center gap-4">
        <p className="min-w-0 flex-1 text-[14px] leading-snug">
          <b className="block font-revista text-[46px] leading-[.95] font-semibold tracking-[-.04em] text-[var(--acento)] tabular-nums">
            {numero(n.total)} <em className="text-[24px] font-normal tracking-normal">{n.total === 1 ? "livro" : "livros"}</em>
          </b>
          {[n.paginasConhecidas ? `${numero(n.paginas)} páginas` : "", autores ? `${numero(autores)} ${autores === 1 ? "autor" : "autores"}` : ""].filter(Boolean).join(" · ")}
        </p>
        {n.meta ? <div className="text-center"><Anel pct={pct} /><p className="mt-0.5 text-[11px]">meta de {n.meta}</p></div> : null}
      </div>

      {livros.length ? (
        // a estante de frente: as capas em pé, na ordem em que foram lidas, e uma tábua a cada fileira
        <ul aria-label="Livros do ano, na ordem em que foram lidos"
          className="mt-4 grid grid-cols-8 justify-items-center gap-x-1 rounded-[10px] bg-[#ead9b0] px-3 pt-2 pb-2.5 shadow-[inset_0_0_0_6px_#d9c08a] [--fileira:86px] [grid-auto-rows:var(--fileira)] lg:grid-cols-12 lg:[--fileira:116px]"
          style={{ backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 calc(var(--fileira) - 9px), #8a6a2f calc(var(--fileira) - 9px) var(--fileira))", backgroundOrigin: "content-box", backgroundClip: "content-box" } as CSSProperties}>
          {livros.map((l, i) => (
            <li key={`${l.id}-${i}`} className="flex w-full min-w-0 items-end justify-center self-stretch pb-[9px]">
              <Capa l={l} className="w-full max-w-[40px] lg:max-w-[64px]" estilo={{ transform: i % 7 === 3 ? "rotate(-6deg)" : i % 11 === 5 ? "rotate(5deg)" : undefined, scale: [1, .93, .97, .9, 1, .95][i % 6] }} />
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-5"><DoPrimeiroAoUltimo lidos={n.lidos} /></div>

      {(atual || semData > 0) ? (
        <div className="mt-4 flex items-center justify-between gap-2 text-[13px]">
          {atual ? <Link href="/perfil/editar" className="flex min-h-11 items-center font-semibold text-[var(--acento)]">{n.meta ? "editar meta" : "definir meta"}</Link> : <span />}
          {semData > 0 ? <Link href="/estantes/lidos" className="flex min-h-11 items-center font-semibold text-[var(--acento)]">{contar(semData)} sem data ›</Link> : null}
        </div>
      ) : null}
    </div>
  );
}

// ───────── mês a mês: um calendário de capas ─────────

export function DetalheMeses({ n }: { n: Numeros }) {
  const meses = MESES.map((_, m) => ({ m, livros: n.lidos.filter((l) => mesDe(l) === m).sort(porData) }));
  const cheio = Math.max(...meses.map((x) => x.livros.length));
  const doCheio = meses.filter((x) => cheio && x.livros.length === cheio).map((x) => MESES[x.m].toLowerCase());
  const hoje = new Date();
  const passados = n.ano === hoje.getFullYear() ? hoje.getMonth() + 1 : 12;
  const comMes = meses.reduce((t, x) => t + x.livros.length, 0);
  const semMes = n.lidos.length - comMes;
  return (
    <div className="mx-auto w-full max-w-[840px] px-5 pb-8 lg:col-span-2 lg:px-10">
      {doCheio.length ? (
        <p className="mb-3 text-[14px] leading-snug lg:text-[16px]">
          <b className="font-revista text-[20px] font-medium italic text-[var(--acento)]">{doCheio.length > 2 ? `${doCheio.length} meses` : doCheio.join(" e ")}</b> {doCheio.length === 1 ? "foi o seu mês mais cheio" : "empataram como os mais cheios"}. Em média, <b>{nota(comMes / passados)} {comMes / passados === 1 ? "livro" : "livros"}</b> por mês.
        </p>
      ) : null}
      <ol>
        {meses.map((x) => {
          const maior = !!cheio && x.livros.length === cheio;
          return (
            <li key={x.m} className={`flex items-center gap-2.5 ${maior ? "-mx-5 bg-[var(--faixa)] px-5 py-2 lg:-mx-4 lg:rounded-2xl lg:px-4" : "min-h-[47px] border-b border-current/12 py-1.5"}`}>
              <span className={`w-10 flex-none font-revista italic ${maior ? "text-[23px] text-[var(--acento)]" : "text-[19px]"}`}>{MES_CURTO[x.m]}</span>
              <ul aria-label={`${MESES[x.m]}: ${contar(x.livros.length)}`} className="flex min-w-0 flex-1 gap-1 overflow-x-auto py-0.5 [scrollbar-width:none]">
                {x.livros.length ? x.livros.map((l, i) => <li key={`${l.id}-${i}`}><Capa l={l} className={maior ? "w-[30px] lg:w-[42px]" : "w-[26px] lg:w-[38px]"} /></li>) : <li className="text-[12px] opacity-50">—</li>}
              </ul>
              {maior ? <span className="flex flex-none items-center gap-1 text-[12px] font-extrabold text-[var(--acento)]"><Estrela className="size-3.5" cor="var(--acento)" />{x.livros.length}</span> : <span className="w-4 flex-none text-right text-[12px] font-bold opacity-70">{x.livros.length || ""}</span>}
            </li>
          );
        })}
      </ol>
      <div className="mt-3">
        {semMes ? <p className="text-[13px]">{contar(semMes)} sem mês definido.</p> : null}
        <Link href={`/numeros/calendario?ano=${n.ano}`} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-[var(--acento)]">abrir calendário →</Link>
      </div>
    </div>
  );
}

// ───────── gêneros e autoria: mosaico, pontinhos e pódio ─────────

const COR_AUTORIA: Record<CategoriaAutoria, string> = {
  feminina: "var(--color-grafico-1)", masculina: "var(--color-grafico-2)", "nao-binaria": "var(--color-grafico-4)",
  outra: "var(--color-grafico-5)", mista: "var(--color-grafico-6)", desconhecida: "var(--color-bege)",
};
const TONS_GENERO: [string, string][] = [["#b0526b", "#fff"], ["#8297d1", "#fff"], ["#e3c766", "#272725"], ["#9aa648", "#272725"], ["#c0773a", "#fff"], ["#6a4c93", "#fff"]];
// onde cada bloco do mosaico fica, numa grade de três colunas, conforme quantos gêneros há
const MOSAICO: Record<number, string[]> = {
  1: ["1/1/3/4"],
  2: ["1/1/3/3", "1/3/3/4"],
  3: ["1/1/3/3", "1/3/2/4", "2/3/3/4"],
  4: ["1/1/3/3", "1/3/2/4", "2/3/3/4", "3/1/4/4"],
  5: ["1/1/3/3", "1/3/2/4", "2/3/3/4", "3/1/4/3", "3/3/4/4"],
  6: ["1/1/3/3", "1/3/2/4", "2/3/3/4", "3/1/4/2", "3/2/4/3", "3/3/4/4"],
};

export function DetalheGeneros({ n, generos, alheia }: { n: Numeros; generos: GeneroLido[]; alheia?: boolean }) {
  const blocos = generos.length > 6 ? [...generos.slice(0, 5), { nome: "outros", livros: generos.slice(5).flatMap((g) => g.livros) }] : generos;
  const [escolhido, setEscolhido] = useState(0);
  const atual = blocos[escolhido] ?? blocos[0];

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
  const ranking = rankingDeAutores(n.lidos).filter((a) => autoriaConhecida(a.nome) && a.qtd > 1).slice(0, 3);
  // no pódio, o primeiro fica no meio
  const podio = ranking.length === 3 ? [ranking[1], ranking[0], ranking[2]] : ranking.length === 2 ? [ranking[1], ranking[0]] : ranking;
  const alturas = [98, 76, 62];

  return (
    <div className="mx-auto w-full max-w-[840px] px-5 pb-8 lg:col-span-2 lg:px-10">
      {blocos.length ? (
        <>
          <div className="grid grid-cols-3 gap-1.5 [grid-auto-rows:minmax(64px,auto)] lg:[grid-auto-rows:minmax(90px,auto)]">
            {blocos.map((g, i) => {
              const [fundo, texto] = TONS_GENERO[i % TONS_GENERO.length];
              const grande = i === 0;
              return (
                <button key={g.nome} type="button" aria-pressed={i === escolhido} onClick={() => setEscolhido(i)}
                  style={{ gridArea: MOSAICO[Math.min(6, blocos.length)][i], background: fundo, color: texto }}
                  className={`relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[14px] p-3 text-left transition-[outline] ${i === escolhido ? "outline-[3px] outline-offset-2 outline-[var(--acento)]" : ""}`}>
                  <span className={`font-revista leading-[1.05] font-semibold hyphens-auto ${grande ? "text-[26px] lg:text-[34px]" : g.livros.length * 3 > n.total ? "text-[19px]" : "text-[15px]"}`}>{g.nome}</span>
                  <span className="mt-1 text-[12px] font-bold opacity-85">{contar(g.livros.length)}{grande && n.total ? ` · ${Math.round((g.livros.length * 100) / n.total)}%` : ""}</span>
                  {grande && blocos.length > 1 ? (
                    <span aria-hidden className="mt-2 flex">
                      {g.livros.slice(0, 3).map((l, k) => <span key={`${l.id}-${k}`} className="w-[42px] flex-none lg:w-[56px]" style={{ marginLeft: k ? -12 : 0, transform: `rotate(${(k - 1) * 8}deg)` }}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></span>)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {atual ? (
            <section aria-live="polite" className="mt-4">
              <p className="mb-1 text-[14px]"><b className="font-revista text-[18px] font-semibold text-[var(--acento)]">{atual.nome}</b> · {contar(atual.livros.length)}</p>
              <Capas livros={atual.livros} largura="w-[60px] lg:w-[76px]" />
            </section>
          ) : null}
        </>
      ) : <p className="text-sm opacity-70">Nenhum gênero registrado.</p>}

      <section className="mt-5">
        <Secao destaque="escreveu">quem escreveu</Secao>
        {!autorias ? <Carregamento texto="consultando autorias…" /> : (
          <>
            {n.total <= 90 ? (
              <div aria-hidden className="mt-2.5 flex flex-wrap gap-[5px]">
                {partes.flatMap((p) => Array.from({ length: p.qtd }, (_, i) => <i key={`${p.categoria}-${i}`} className="size-3.5 rounded-full" style={{ background: COR_AUTORIA[p.categoria] }} />))}
              </div>
            ) : (
              <div aria-hidden className="mt-3 flex h-3 overflow-hidden rounded-full bg-current/10">{partes.map((p) => <span key={p.categoria} style={{ width: `${(100 * p.qtd) / Math.max(1, n.total)}%`, background: COR_AUTORIA[p.categoria] }} />)}</div>
            )}
            <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
              {partes.map((p) => <li key={p.categoria} className="flex items-center gap-1.5"><i aria-hidden className="size-2.5 rounded-full" style={{ background: COR_AUTORIA[p.categoria] }} />{p.qtd} {rotuloAutoria[p.categoria].replace("autoria ", "")}</li>)}
            </ul>
            <p className="mt-1.5 text-[11px] opacity-70">{alheia ? "Pelo Wikidata." : "Pelo Wikidata e pelas suas correções."}</p>
          </>
        )}
      </section>

      {podio.length ? (
        <section className="mt-5">
          <Secao destaque="mais leu">{alheia ? "quem mais leu" : "quem você mais leu"}</Secao>
          <ol className="mt-2 flex items-end justify-center gap-1.5 text-center">
            {podio.map((a) => {
              const lugar = ranking.indexOf(a);
              const varias = a.livros.length > 2;
              return (
                <li key={a.nome} className="w-[112px] min-w-0 lg:w-[150px]">
                  <span className="relative z-[1] -mb-1 flex items-end justify-center">
                    {a.livros.slice(0, 3).map((l, k, arr) => (
                      <Capa key={`${l.id}-${k}`} l={l} className={varias ? "w-[30px] lg:w-[42px]" : "w-[38px] lg:w-[50px]"} estilo={{ marginLeft: k ? -9 : 0, transform: `rotate(${(k - (arr.length - 1) / 2) * 7}deg)` }} />
                    ))}
                  </span>
                  <span className="block rounded-t-[10px] pt-3" style={{ height: alturas[lugar], background: lugar === 0 ? "var(--faixa)" : "color-mix(in srgb, var(--faixa) 55%, var(--tela))" }}>
                    <span className="block font-revista text-[21px] leading-none italic text-[var(--acento)]">{lugar + 1}º</span>
                    <span className="mt-1 block text-[11px] font-bold">{contar(a.qtd)}</span>
                  </span>
                  <Link href={linkDaAutoria(a.nome)} className="mt-1.5 block text-[12px] leading-tight font-bold">{nomeDePessoa(a.nome)}</Link>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}
    </div>
  );
}

// ───────── os que marcaram: a premiação do ano ─────────

const Regua = () => <svg aria-hidden viewBox="0 0 22 60" className="h-9 w-3.5"><rect x="1" y="1" width="20" height="58" rx="2" fill="#f1dfa0" stroke="#8a6a2f" />{Array.from({ length: 11 }, (_, k) => <path key={k} d={`M1 ${5 + k * 5}h${k % 5 === 0 ? 10 : 5}`} stroke="#8a6a2f" />)}</svg>;
const Raio = () => <svg aria-hidden viewBox="0 0 24 32" className="h-8 w-6"><path d="M14 1 2 18h8l-3 13L22 12h-8l3-11z" fill="#c0773a" /></svg>;
const Ampulheta = () => <svg aria-hidden viewBox="0 0 24 32" className="h-8 w-6"><path d="M4 2h16M4 30h16M6 2c0 9 12 9 12 14S6 21 6 30M18 2c0 9-12 9-12 14s12 5 12 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M8.5 27c1-3 6-3 7 0z" fill="currentColor" /></svg>;
function Estrelas({ quantas, cor, tamanho = 14 }: { quantas: number; cor: string; tamanho?: number }) {
  return <span aria-hidden className="flex">{Array.from({ length: 5 }, (_, k) => <svg key={k} viewBox="0 0 24 24" width={tamanho} height={tamanho}><path fill={k < Math.round(quantas) ? cor : "color-mix(in srgb, currentColor 18%, transparent)"} d="M12 1.5l2.6 7.1 7.4.3-5.8 4.7 2 7.3L12 16.8l-6.2 4.1 2-7.3L2 8.9l7.4-.3z" /></svg>)}</span>;
}
function Louros() {
  const folhas = (espelho: boolean) => (
    <g transform={espelho ? "translate(220 0) scale(-1 1)" : undefined}>
      <path d="M70 112C30 100 18 60 34 22" fill="none" stroke="#c0a062" strokeWidth="2.2" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5].map((k) => { const y = 100 - k * 15, x = 44 - k * 2 + (k > 3 ? (k - 3) * 3 : 0); return (
        <g key={k}>
          <ellipse cx={x - 9} cy={y - 6} rx="9" ry="4.5" transform={`rotate(${-40 + k * 6} ${x - 9} ${y - 6})`} fill="#e3cc95" />
          <ellipse cx={x + 7} cy={y - 10} rx="9" ry="4.5" transform={`rotate(${35 - k * 8} ${x + 7} ${y - 10})`} fill="#d8bd7e" />
        </g>
      ); })}
    </g>
  );
  return <svg aria-hidden viewBox="0 0 220 120" className="absolute top-1 left-1/2 h-[120px] w-[220px] -translate-x-1/2">{folhas(false)}{folhas(true)}</svg>;
}

const PREMIOS: Record<string, { icone: ReactNode; cor: string }> = {
  "mais longo": { icone: <Regua />, cor: "#8a6a2f" },
  "mais rápido": { icone: <Raio />, cor: "#c0773a" },
  "mais demorado": { icone: <Ampulheta />, cor: "#35466c" },
  "menor nota": { icone: null, cor: "#76565A" },
};

export function DetalheMarcantes({ n, alheia }: { n: Numeros; alheia?: boolean }) {
  const lista = marcantesDoAno(n);
  const topo = lista.find((x) => x.rotulo === "maior nota") ?? lista[0];
  const recente = lista.find((x) => x.rotulo === "mais recente" && x !== topo);
  const resto = lista.filter((x) => x !== topo && x !== recente);
  if (!topo) return <p className="px-5 text-sm opacity-70">Nenhuma leitura concluída.</p>;
  return (
    <div className="mx-auto w-full max-w-[640px] px-5 pb-8 lg:col-span-2 lg:px-10">
      <div className="relative pt-3 text-center">
        <Louros />
        <Link href={`/livro/${topo.livro.id}`} className="relative mx-auto block w-[100px] -rotate-2 transition-transform hover:-translate-y-1">
          <CapaLivro titulo={tituloLimpo(topo.livro.titulo)} capa={topo.livro.capa} cor={corDoLivro(topo.livro.id)} className="w-full" />
        </Link>
        <p className="mt-4 text-[11px] font-extrabold tracking-[.14em] text-[var(--acento)]">{topo.rotulo === "maior nota" ? "MAIOR NOTA DO ANO" : topo.rotulo.toUpperCase()}</p>
        <p className="mt-0.5 font-revista text-[25px] leading-tight font-semibold">{tituloLimpo(topo.livro.titulo)}</p>
        <p className="text-[13px] opacity-80">{nomeDePessoa(topo.livro.autor)}</p>
        <div className="mt-1.5 flex items-center justify-center gap-2 text-[12px] font-bold">
          {topo.livro.nota ? <Estrelas quantas={topo.livro.nota} cor="#c0773a" tamanho={16} /> : <span>{topo.valor}</span>}
          {topo.livros && topo.livros.length > 1 ? <span className="opacity-80">+{topo.livros.length - 1} com a mesma nota</span> : null}
        </div>
      </div>

      {resto.length ? (
        <ul className="mt-5 grid grid-cols-2 gap-2">
          {resto.map((x) => {
            const p = PREMIOS[x.rotulo] ?? { icone: null, cor: "var(--acento)" };
            return (
              <li key={x.rotulo}>
                <Link href={`/livro/${x.livro.id}`} className="flex h-full items-end gap-2 rounded-2xl bg-creme-quente/85 p-3">
                  <span className="min-w-0 flex-1">
                    <span className="flex h-9 items-center" style={{ color: p.cor }}>{x.rotulo === "menor nota" && x.livro.nota ? <Estrelas quantas={x.livro.nota} cor={p.cor} /> : p.icone}</span>
                    <span className="mt-1.5 block text-[10.5px] font-extrabold tracking-[.06em]" style={{ color: p.cor }}>{x.rotulo.toUpperCase()}</span>
                    <span className="mt-0.5 block font-revista text-[18px] leading-[1.05] font-semibold">{x.valor}</span>
                    <span className="mt-1 line-clamp-2 block text-[11px] leading-tight opacity-80">{tituloLimpo(x.livro.titulo)}</span>
                  </span>
                  <span className={`w-[50px] flex-none ${x.rotulo === "menor nota" ? "rotate-3 grayscale-[.5]" : ""}`}><CapaLivro titulo={tituloLimpo(x.livro.titulo)} capa={x.livro.capa} cor={corDoLivro(x.livro.id)} className="w-full" /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}

      {recente ? (
        <Link href={`/livro/${recente.livro.id}`} className="mt-2 flex items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-[#c0a062] px-3 py-2.5">
          <span className="w-[34px] flex-none"><CapaLivro titulo={tituloLimpo(recente.livro.titulo)} capa={recente.livro.capa} cor={corDoLivro(recente.livro.id)} className="w-full" /></span>
          <span className="min-w-0 flex-1 text-[12px] leading-snug"><b className="block text-[11px] font-extrabold tracking-[.06em] text-[var(--acento)]">MAIS RECENTE</b>{tituloLimpo(recente.livro.titulo)}, terminado em {recente.valor}</span>
        </Link>
      ) : null}

      {alheia ? null : <Frases />}
    </div>
  );
}

// ───────── o jeito de ler: três objetos que enchem ─────────

const OBJETOS: Record<string, { frase: string; desenho: (p: number, cor: string) => ReactNode }> = {
  fisico: {
    frase: "de papel",
    desenho: (p, cor) => <svg aria-hidden viewBox="0 0 96 130" className="h-[118px] w-auto"><defs><clipPath id="enche-fisico"><rect x="10" y="6" width="76" height="114" rx="4" /></clipPath></defs><rect x="10" y="6" width="76" height="114" rx="4" fill="var(--color-creme-quente)" stroke={cor} strokeWidth="2.5" /><rect clipPath="url(#enche-fisico)" x="10" y={6 + 114 * (1 - p / 100)} width="76" height="114" fill={cor} opacity=".85" /><path d="M20 6v114" stroke="#fff" strokeOpacity=".5" strokeWidth="2" /></svg>,
  },
  ebook: {
    frase: "de tela",
    desenho: (p, cor) => <svg aria-hidden viewBox="0 0 84 122" className="h-[110px] w-auto"><defs><clipPath id="enche-ebook"><rect x="12" y="12" width="60" height="88" rx="3" /></clipPath></defs><rect x="2" y="2" width="80" height="118" rx="12" fill="var(--color-creme-quente)" stroke={cor} strokeWidth="2.5" /><rect x="12" y="12" width="60" height="88" rx="3" fill="color-mix(in srgb, currentColor 8%, transparent)" /><rect clipPath="url(#enche-ebook)" x="12" y={12 + 88 * (1 - p / 100)} width="60" height="88" fill={cor} opacity=".85" /><circle cx="42" cy="110" r="4" fill={cor} /></svg>,
  },
  audio: {
    frase: "de ouvido",
    desenho: (p, cor) => <svg aria-hidden viewBox="0 0 104 110" className="h-[100px] w-auto"><defs><clipPath id="enche-audio"><rect x="8" y="62" width="22" height="40" rx="8" /><rect x="74" y="62" width="22" height="40" rx="8" /></clipPath></defs><path d="M16 66V52a36 36 0 0 1 72 0v14" fill="none" stroke={cor} strokeWidth="5" strokeLinecap="round" /><rect x="8" y="62" width="22" height="40" rx="8" fill="var(--color-creme-quente)" stroke={cor} strokeWidth="2.5" /><rect x="74" y="62" width="22" height="40" rx="8" fill="var(--color-creme-quente)" stroke={cor} strokeWidth="2.5" /><rect clipPath="url(#enche-audio)" x="0" y={62 + 40 * (1 - p / 100)} width="104" height="40" fill={cor} opacity=".85" /></svg>,
  },
};
const COR_FORMATO: Record<string, string> = { fisico: "var(--acento)", ebook: "#52664e", audio: "#c0773a" };

export function DetalheFormatos({ n }: { n: Numeros }) {
  const formatos = n.porFormato.map((f) => ({ id: String(f.id), nome: f.nome, livros: n.lidos.filter((l) => l.formato === f.id) }));
  const comFormato = formatos.reduce((t, f) => t + f.livros.length, 0);
  const sem = n.lidos.filter((l) => !n.porFormato.some((f) => f.id === l.formato));
  const ordem = [...formatos].sort((a, b) => b.livros.length - a.livros.length);
  const lider = ordem[0]?.livros.length ? ordem[0] : null;
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const atual = formatos.find((f) => f.id === (escolhido ?? lider?.id));
  const pct = (f: { livros: LivroSalvo[] }) => (comFormato ? Math.round((f.livros.length * 100) / comFormato) : 0);
  return (
    <div className="mx-auto w-full max-w-[640px] px-5 pb-8 lg:col-span-2 lg:px-10">
      {lider ? (
        <>
          <p className="font-revista text-[38px] leading-[1.02] font-semibold tracking-[-.03em]">você é<br /><em className="font-normal text-[var(--acento)]">{OBJETOS[lider.id]?.frase ?? lider.nome.toLowerCase()}.</em></p>
          <p className="mt-2 max-w-[320px] text-[14px] leading-normal">{pct(lider) > 50 ? "Mais da metade" : `${pct(lider)}%`} das leituras do ano {lider.id === "audio" ? "foi ouvindo" : lider.id === "ebook" ? "foi na tela" : "foi com o livro na mão"}.</p>
        </>
      ) : null}
      <div className="mt-6 flex gap-1.5 rounded-[20px] bg-creme-quente/85 px-2 pt-5 pb-3">
        {formatos.map((f) => (
          <button key={f.id} type="button" aria-pressed={atual?.id === f.id} disabled={!f.livros.length} onClick={() => setEscolhido(f.id)} className={`flex-1 rounded-2xl pb-2 text-center transition-opacity disabled:opacity-45 ${atual?.id === f.id ? "bg-current/6" : ""}`}>
            <span className="flex h-[124px] items-end justify-center">{OBJETOS[f.id]?.desenho(pct(f), COR_FORMATO[f.id] ?? "var(--acento)")}</span>
            <span className="mt-2 block font-revista text-[30px] font-semibold tracking-[-.03em]" style={{ color: COR_FORMATO[f.id] }}>{pct(f)}%</span>
            <span className="block text-[13px] font-bold">{f.nome.toLowerCase()}</span>
            <span className="block text-[12px] opacity-75">{contar(f.livros.length)}</span>
          </button>
        ))}
      </div>
      {sem.length ? <p className="mt-2 text-[12px] opacity-75">{contar(sem.length)} sem formato registrado.</p> : null}
      {atual?.livros.length ? (
        <section aria-live="polite" className="mt-5">
          <h3 className="mb-2 font-revista text-[19px] font-semibold">{atual.nome.toLowerCase()}, <em className="font-normal text-[var(--acento)]">{contar(atual.livros.length)}</em></h3>
          <Capas livros={[...atual.livros].sort(porData).reverse()} largura="w-[58px] lg:w-[72px]" />
        </section>
      ) : null}
    </div>
  );
}
