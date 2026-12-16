"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { LivroNaPrateleira } from "@/components/estantes/Biblioteca";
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

/** Capas inteiras, sem limite de quantidade nem sobreposição. */
function GradeCapas({ livros }: { livros: LivroSalvo[] }) {
  return <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-[repeat(auto-fill,minmax(68px,1fr))]">
    {livros.map((l,i) => <li key={`${l.id}-${i}`} className="min-w-0"><Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} title={tituloLimpo(l.titulo)} className="block"><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></Link></li>)}
  </ul>;
}

// ───────── o ano: números e os livros de cada mês ─────────

/** `alheia` nos detalhes: é a jornada de outra pessoa, vista no perfil dela */
export function DetalheAno({ n, dias, semData, atual }: { n: Numeros; dias: number; semData: number; atual: boolean }) {
  const grupos = [...MESES.keys(), -1].map(m => ({ m, livros: n.lidos.filter(l => mesDe(l) === m) })).filter(g => g.m >= 0 || g.livros.length);
  const maiorMes = Math.max(1, ...grupos.map(g => g.livros.length));
  const [aberto, setAberto] = useState<number | null>(null);
  const mes = grupos.find(g => g.m === aberto);
  return (
    <div className="relative mx-auto flex min-h-0 w-full max-w-[840px] flex-1 flex-col gap-2 px-4 pb-3 lg:px-8">
      <div className="inverso flex shrink-0 items-center justify-between gap-3 rounded-xl bg-bordo px-3 py-2.5 text-creme">
        <div className="flex min-w-0 items-baseline gap-2"><span className="font-revista text-[34px] leading-none tabular-nums">{numero(n.total)}</span><span className="text-sm font-medium">{n.total === 1 ? "livro" : "livros"} em {n.ano}</span></div>
        {n.meta ? <span className="shrink-0 text-right text-xs font-medium">{n.total >= n.meta ? "Meta alcançada ✓" : `Meta: ${n.meta} livros`}</span> : null}
      </div>
      <div className="grid shrink-0 grid-cols-3 divide-x divide-linha text-center text-ameixa">
        <div><b className="block text-sm tabular-nums">{n.paginasConhecidas ? numero(n.paginas) : "—"}</b><span className="text-[10px] text-cinza">páginas{n.paginasConhecidas < n.total ? " registradas" : ""}</span></div>
        <div><b className="block text-sm tabular-nums">{dias || "—"}</b><span className="text-[10px] text-cinza">dias de leitura</span></div>
        <div><b className="block text-sm tabular-nums">{n.media != null ? nota(n.media) : "—"}</b><span className="text-[10px] text-cinza">nota média</span></div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-2 pt-1"><h3 className="font-revista text-lg text-bordo">mês a mês</h3><span className="text-[10px] text-cinza">toque para abrir</span></div>
      <div className="grid min-h-0 flex-1 gap-1" style={{ gridTemplateRows: `repeat(${grupos.length}, minmax(0,1fr))` }}>
        {grupos.map(g => (
          <button key={g.m} type="button" onClick={() => setAberto(g.m)} aria-label={`${g.m < 0 ? "Sem mês" : MESES[g.m]}: ${contar(g.livros.length)}`} className="grid min-h-0 grid-cols-[30px_minmax(0,1fr)_20px] items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-bordo">
            <span className="text-xs font-semibold text-bordo">{g.m < 0 ? "s/m" : MESES[g.m].slice(0,3).toLowerCase()}</span>
            <span className="flex h-full max-h-12 min-h-0 items-stretch overflow-hidden rounded-md bg-linha/50">
              {g.livros.length ? <span className="flex min-w-0 items-stretch overflow-hidden rounded-md border-r-2 border-bordo" style={{ width: `${g.livros.length / maiorMes * 100}%` }}>
                {g.livros.map((l,i) => <span key={`${l.id}-${i}`} className="min-w-0 flex-1 overflow-hidden"><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="!size-full !rounded-none !p-0" /></span>)}
              </span> : null}
            </span>
            <span className="text-right text-xs font-bold tabular-nums text-ameixa">{g.livros.length}</span>
          </button>
        ))}
      </div>
      {(atual || semData > 0) ? <div className="flex shrink-0 items-center justify-between gap-2 text-[11px] text-cinza">
        {atual ? <Link href="/perfil/editar" className="font-semibold text-bordo">{n.meta ? "Editar meta" : "Definir meta"}</Link> : <span/>}
        {semData > 0 ? <Link href="/estantes/lidos" className="font-semibold text-bordo">{contar(semData)} sem data ›</Link> : null}
      </div> : null}
      {mes ? <section role="dialog" aria-label={mes.m < 0 ? "Sem mês" : MESES[mes.m]} className="absolute inset-0 z-10 flex min-h-0 flex-col bg-creme-quente px-4 pb-3 lg:px-8">
        <header className="flex shrink-0 items-center justify-between border-b border-linha py-2"><div><h3 className="font-revista text-2xl text-bordo">{mes.m < 0 ? "sem mês" : MESES[mes.m].toLowerCase()}</h3><p className="text-xs text-cinza">{contar(mes.livros.length)}</p></div><button type="button" onClick={() => setAberto(null)} className="min-h-11 px-3 text-sm font-semibold text-bordo">Voltar aos meses</button></header>
        <div className="min-h-0 flex-1 overflow-y-auto py-4">{mes.livros.length ? <GradeCapas livros={mes.livros}/> : <p className="text-sm text-cinza">Nenhuma leitura concluída neste mês.</p>}</div>
      </section> : null}
    </div>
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

/** os livros de um mês, separados em maior nota, menor nota e os outros */
function LivrosDoMes({ livros }: { livros: LivroSalvo[] }) {
  const { maior, menor } = extremos(livros);
  const outros = livros.filter((l) => !maior.livros.includes(l) && !menor.livros.includes(l)).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0));
  const grupos = [
    { rotulo: maior.nota ? `${menor.nota ? "maior nota" : "nota"} ${nota(maior.nota)} ★` : "", livros: maior.livros },
    { rotulo: menor.nota ? `menor nota ${nota(menor.nota)} ★` : "", livros: menor.livros },
    { rotulo: maior.nota ? "os outros" : "", livros: outros },
  ].filter((g) => g.livros.length);
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-4 lg:gap-x-9">
      {grupos.map((g, i) => (
        <div key={i} className="max-w-full">
          {g.rotulo ? <p className="mb-2 text-[14px] font-semibold whitespace-nowrap">{g.rotulo}</p> : null}
          <ul className="flex flex-wrap gap-2.5">
            {g.livros.map((l, k) => (
              <li key={`${l.id}-${k}`}>
                <Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} title={tituloLimpo(l.titulo)} className="block">
                  <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-[66px] lg:w-20" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * O caminho do ano: uma fita liga os meses, com as capas no lugar em que
 * aconteceram. No celular ela desce de dezembro a janeiro e o mês abre
 * ali mesmo; no computador corre de janeiro a dezembro e o mês abre embaixo.
 */
const TONS_MES: [string, string][] = [["#ecaabb", "#3b0716"], ["#f1dfa0", "#3b0716"], ["#75132c", "#f4f3ef"], ["#8297d1", "#10203f"], ["#52664e", "#f4f3ef"], ["#a96c47", "#f4f3ef"]];

export function DetalheMeses({ n, inicial }: { n: Numeros; inicial: number }) {
  const [mes, setMes] = useState(inicial);
  const [aberto, setAberto] = useState<number | null>(null);
  const [lado, setLado] = useState<"maior" | "menor">("maior");
  const porMes = MESES.map((nome, m) => ({ m, nome: nome.toLowerCase(), livros: n.lidos.filter((l) => mesDe(l) === m) }));
  const cheio = Math.max(...porMes.map((x) => x.livros.length));
  const meses = porMes.map((x) => ({
    ...x,
    ex: extremos(x.livros)[lado],
    cheio: x.livros.length === cheio,
  }));
  const semMes = n.lidos.filter((l) => mesDe(l) < 0).length;
  const atual = meses[mes];

  const leque = (x: (typeof meses)[number], pequena = false) => {
    const vistos = x.ex.livros.slice(0, 3);
    if (!vistos.length) return <Estrela className={pequena ? "size-7" : "size-9"} cor="var(--acento)" />;
    return (
      <span className="relative flex items-center">
        <Leque links={false} livros={vistos} largura={vistos.length > 2 ? (pequena ? 46 : 58) : (pequena ? 56 : 64)} passo={vistos.length > 2 ? 14 : 20} />
        {x.ex.livros.length > 3 ? <span className="absolute -right-2 -bottom-2 rounded-full bg-[var(--acento)] px-1.5 text-[12px] leading-5 font-bold text-[var(--tela)]">+{x.ex.livros.length - 3}</span> : null}
      </span>
    );
  };
  const rotulo = (x: (typeof meses)[number]) =>
    [x.nome, contar(x.livros.length), x.ex.nota ? `${lado} nota ${nota(x.ex.nota)}: ${juntar(x.ex.livros.map((l) => l.titulo))}` : "", x.cheio ? "mês mais cheio" : ""].filter(Boolean).join(", ");

  return (
    <div className="pb-8 lg:col-span-2">
      <div role="group" aria-label="Capas ao longo do caminho" className="flex gap-5 px-5 lg:px-10">
        {(["maior", "menor"] as const).map((x) => (
          <button key={x} type="button" aria-pressed={lado === x} onClick={() => setLado(x)} className={`min-h-11 text-[17px] font-semibold decoration-2 underline-offset-[6px] ${lado === x ? "text-[var(--acento)] underline" : ""}`}>{x} nota</button>
        ))}
      </div>

      {/* celular: a grade do ano, uma mesinha por mês */}
      <div className="mt-3 px-5 lg:hidden">
        <ol className="grid grid-cols-3 gap-2.5">
          {meses.map((x) => {
            const [fundo, texto] = TONS_MES[x.m % TONS_MES.length];
            const vazio = !x.livros.length;
            return (
              <li key={x.m}>
                <button type="button" disabled={vazio} aria-expanded={aberto === x.m} aria-label={rotulo(x)} onClick={() => setAberto(aberto === x.m ? null : x.m)}
                  style={vazio ? undefined : { background: fundo, color: texto }}
                  className={`relative flex h-[128px] w-full flex-col justify-between overflow-hidden rounded-[18px] p-2.5 text-left ${vazio ? "border-[1.5px] border-dashed border-current/25 opacity-60" : ""} ${aberto === x.m ? "ring-[3px] ring-[var(--acento)]" : ""}`}>
                  <span className="text-[13px] leading-none font-bold">{x.nome.slice(0, 3)}{x.livros.length ? <span className="ml-1.5 opacity-70">{x.livros.length}</span> : null}</span>
                  {vazio ? <span className="text-[11px]">nada lido</span> : <span className="origin-bottom-left scale-[.92]">{leque(x, true)}</span>}
                  {x.cheio && !vazio ? <Estrela className="absolute right-2 top-2 size-3.5" cor="currentColor" /> : null}
                </button>
              </li>
            );
          })}
        </ol>
        {aberto != null ? (
          <div key={aberto} className={`mt-3 rounded-2xl p-4 text-ameixa ${css.bloco} ${css.surge}`}>
            <p className="mb-3 text-[17px] font-semibold">{meses[aberto].nome} <span className="text-[13px] font-medium opacity-70">{contar(meses[aberto].livros.length)}</span></p>
            <LivrosDoMes livros={meses[aberto].livros} />
          </div>
        ) : cheio ? <p className="mt-3 rounded-2xl px-4 py-3 text-[14px] leading-snug" style={{ background: "var(--faixa)" }}>a estrela marca o mês mais cheio. toque num mês para ver os livros dele.</p> : null}
      </div>

      {/* computador */}
      <div className="hidden px-10 lg:block">
        <div className="relative mt-3">
          <svg aria-hidden viewBox="0 0 1200 140" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[140px] w-full" fill="none" stroke="var(--acento)" strokeWidth="11" strokeLinecap="round">
            <path vectorEffect="non-scaling-stroke" d={`M50 48${meses.slice(1).map((x) => { const a = x.m % 2 ? 48 : 88; const b = x.m % 2 ? 88 : 48; const px = 50 + x.m * 100; return `C${px - 50} ${a} ${px - 50} ${b} ${px} ${b}`; }).join("")}`} />
          </svg>
          <ol className="relative grid grid-cols-12">
            {meses.map((x) => (
              <li key={x.m} className={x.m % 2 ? "pt-10" : ""}>
                <button type="button" disabled={!x.livros.length} aria-pressed={x.m === mes} aria-label={rotulo(x)} onClick={() => setMes(x.m)} className="group flex w-full flex-col items-center text-center">
                  <span className="grid h-24 place-items-center transition-transform group-enabled:group-hover:-translate-y-1">{leque(x, true)}</span>
                  <span className={`mt-1.5 rounded-full px-2.5 text-[16px] leading-7 font-bold ${x.m === mes ? "bg-[var(--acento)] text-[var(--tela)]" : ""}`}>{x.nome.slice(0, 3)}</span>
                  {x.livros.length ? <span className="text-[13px] leading-snug whitespace-nowrap">{contar(x.livros.length)}</span> : null}
                  {x.cheio ? <span className="mt-0.5 px-1 text-[12px] leading-tight font-semibold text-[var(--acento)]">mês mais cheio</span> : null}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <section aria-live="polite" className="mt-7">
          <h3 className="mb-4 text-[34px] leading-none font-medium tracking-tight text-[var(--acento)]">{atual.nome} <span className="text-[17px] tracking-normal text-[var(--texto)]">{contar(atual.livros.length)}</span></h3>
          <LivrosDoMes livros={atual.livros} />
        </section>
      </div>

      <div className="mt-4 px-5 lg:px-10">
        {lado === "menor" ? <p className="text-[13px]">A estrela marca os meses com uma nota só, que ficam sem menor nota.</p> : null}
        {semMes ? <p className="text-[14px]">{contar(semMes)} sem mês definido.</p> : null}
        <Link href={`/numeros/calendario?ano=${n.ano}`} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-[var(--acento)]">abrir calendário →</Link>
      </div>
    </div>
  );
}

// ───────── gêneros e autoria ─────────

const COR_AUTORIA: Record<CategoriaAutoria, string> = {
  feminina: "var(--color-grafico-1)", masculina: "var(--color-grafico-2)", "nao-binaria": "var(--color-grafico-4)",
  outra: "var(--color-grafico-5)", mista: "var(--color-grafico-6)", desconhecida: "var(--color-bege)",
};

export type GeneroLido = { nome: string; livros: LivroSalvo[] };

export function DetalheGeneros({ n, generos, alheia }: { n: Numeros; generos: GeneroLido[]; alheia?: boolean }) {
  const [aba, setAba] = useState<"generos" | "autoria">("generos");
  const classificados = new Set(generos.flatMap(g => g.livros));
  const sem = n.lidos.filter(l => !classificados.has(l));
  const grupos = [...generos, ...(sem.length ? [{ nome: "sem gênero registrado", livros: sem }] : [])];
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
  const ranking = rankingDeAutores(n.lidos).filter((a) => autoriaConhecida(a.nome) && a.qtd > 1).slice(0, 5);
  return (
    <div className="min-w-0 px-5 pb-6 lg:col-span-2 lg:px-10">
      <div className="mb-5 grid grid-cols-2 border-b border-current/20" aria-label="Explorar gêneros e autoria">
        {(["generos","autoria"] as const).map(a => <button key={a} type="button" aria-pressed={aba === a} onClick={() => setAba(a)} className={`min-h-11 border-b-2 px-3 text-[15px] font-semibold ${aba === a ? "border-[var(--acento)] text-[var(--acento)]" : "border-transparent opacity-65"}`}>{a === "generos" ? "Gêneros" : "Autoria"}</button>)}
      </div>
      {aba === "generos" ? <div className="space-y-6 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
        {grupos.length ? grupos.map((g,i) => <section key={g.nome} className={i === 0 ? "rounded-[22px] bg-[color-mix(in_srgb,var(--acento)_10%,var(--tela))] p-4 lg:col-span-2" : "border-b border-current/15 pb-5"}>
          {i === 0 && <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--acento)]"><Estrela className="size-3.5"/> gênero mais lido</div>}
          <div className="mb-3 flex items-baseline justify-between gap-2"><h3 className={`font-revista leading-tight text-[var(--acento)] ${i === 0 ? "text-[30px]" : "text-[23px]"}`}>{g.nome}</h3><span className="shrink-0 text-xs font-semibold opacity-80">{contar(g.livros.length)}</span></div>
          <ul className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
            {g.livros.map((l,k) => <li key={`${l.id}-${k}`} className="shrink-0"><Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} title={tituloLimpo(l.titulo)} className="block"><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className={i === 0 ? "w-[70px] lg:w-[90px]" : "w-[60px] lg:w-[76px]"}/></Link></li>)}
          </ul>
        </section>) : <p className="text-sm opacity-70">Nenhum gênero registrado.</p>}
      </div> : <div className="space-y-5">
        <section className="rounded-[22px] bg-[color-mix(in_srgb,var(--acento)_8%,var(--tela))] p-4">
          <h3 className="font-revista text-xl">quem escreveu</h3>
          {!autorias ? <Carregamento texto="consultando autorias…"/> : <>
            {n.total <= 60 ? <div className="mt-3 grid grid-cols-12 gap-1.5" aria-hidden>{partes.flatMap(p => Array.from({length:p.qtd}, (_,i)=><Estrela key={`${p.categoria}-${i}`} cor={COR_AUTORIA[p.categoria]} className="w-full max-w-6"/>))}</div> : <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-linha" aria-hidden>{partes.map(p => <span key={p.categoria} style={{width: `${100*p.qtd/Math.max(1,n.total)}%`,background: COR_AUTORIA[p.categoria]}}/>)}</div>}
            <ul className="mt-3 space-y-2 text-sm">{partes.map(p => <li key={p.categoria} className="flex items-center gap-2"><Estrela cor={COR_AUTORIA[p.categoria]} className="size-4"/><span className="flex-1">{rotuloAutoria[p.categoria]}</span><b>{p.qtd}</b></li>)}</ul>
            <p className="mt-3 text-xs text-cinza">{alheia ? "Pelo Wikidata." : "Pelo Wikidata e pelas suas correções."}</p>
          </>}
        </section>
        {ranking.length ? <section>
          <h3 className="mb-3 font-revista text-xl">{alheia ? "quem mais leu" : "quem você mais leu"}</h3>
          <ol className="space-y-3">{ranking.map((a,i) => <li key={a.nome} className="border-b border-current/15 pb-3">
            <details open={i === 0 || undefined}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden"><span className="min-w-0"><span className="block font-semibold">{nomeDePessoa(a.nome)}</span><span className="text-xs text-cinza">{contar(a.qtd)}{a.media ? ` · ${nota(a.media)} ★` : ""}</span></span><span aria-hidden>⌄</span></summary>
              <div className="mt-3"><GradeCapas livros={a.livros}/><Link href={linkDaAutoria(a.nome)} className="mt-3 inline-block text-xs font-semibold text-bordo">Ver autor ›</Link></div>
            </details>
          </li>)}</ol>
        </section> : null}
      </div>}
    </div>
  );
}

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

export function DetalheMarcantes({ n, alheia }: { n: Numeros; alheia?: boolean }) {
  const lista = marcantesDoAno(n);
  const [i, setI] = useState(0);
  const faixa = useRef<HTMLUListElement>(null);
  // a capa que está no meio da faixa é a escolhida
  const aoRolar = () => {
    const el = faixa.current;
    if (!el) return;
    const meio = el.scrollLeft + el.clientWidth / 2;
    let melhor = 0, dist = Infinity;
    Array.from(el.children).forEach((c, k) => { const h = c as HTMLElement; const d = Math.abs(h.offsetLeft + h.offsetWidth / 2 - meio); if (d < dist) { dist = d; melhor = k; } });
    setI(melhor);
  };
  const ir = (k: number) => { setI(k); const li = faixa.current?.children[k] as HTMLElement | undefined; li?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); };
  return (
    <>
      <div className={`${palco} lg:hidden`}>
        <ul ref={faixa} onScroll={aoRolar} aria-label="Os que marcaram" className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[calc((100%-232px)/2)] pt-1 pb-3 [scrollbar-width:none]">
          {lista.map((x, k) => (
            <li key={x.rotulo} data-k={k} className={`w-[232px] flex-none snap-center transition-[transform,opacity] duration-300 ${k === i ? "" : "scale-[.93] opacity-70"}`}>
              <Link href={`/livro/${x.livro.id}`} className="block rounded-[26px] bg-[var(--faixa)] p-4 text-center text-[var(--texto)]">
                <span className="text-[12px] font-extrabold tracking-[.04em] text-[var(--acento)]">{x.rotulo.toUpperCase()}</span>
                <span className="mt-0.5 block text-[24px] leading-tight font-medium tracking-tight text-[var(--acento)]">{x.valor}</span>
                <span className={`mt-3 flex justify-center ${k === i ? css.surge : ""}`}><CapaLivro titulo={tituloLimpo(x.livro.titulo)} capa={x.livro.capa} cor={corDoLivro(x.livro.id)} className="w-[132px]" /></span>
                <span className="mt-3 line-clamp-2 block font-sans text-[17px] leading-tight font-medium break-words">{tituloLimpo(x.livro.titulo)}</span>
                <span className="mt-0.5 block text-[13px]">{nomeDePessoa(x.livro.autor)}</span>
                {x.livros && x.livros.length > 1 ? <span className="mt-2 block text-[12px] font-semibold opacity-80">+{x.livros.length - 1} com a mesma nota</span> : null}
              </Link>
            </li>
          ))}
        </ul>
        <div aria-hidden className="mt-1 flex justify-center gap-1.5">{lista.map((x, k) => <span key={x.rotulo} className={`h-1.5 rounded-full transition-all ${k === i ? "w-5 bg-[var(--acento)]" : "w-1.5 bg-current opacity-30"}`} />)}</div>
      </div>
      {/* no computador cabem todos: um ao lado do outro, sem precisar escolher */}
      <ul className="hidden gap-7 px-10 pt-2 pb-12 lg:col-span-2 lg:flex">
        {lista.map((x) => (
          <li key={x.rotulo} className="max-w-[230px] min-w-0 flex-1">
            <Link href={`/livro/${x.livro.id}`} className="group block">
              <span className="block text-[clamp(14px,1.25vw,17px)] leading-tight font-bold whitespace-nowrap">{x.rotulo}</span>
              <span className="mt-0.5 mb-4 block text-[clamp(16px,1.7vw,28px)] leading-tight font-medium tracking-tight whitespace-nowrap text-[var(--acento)]">{x.valor}</span>
              <span className="block transition-transform group-hover:-translate-y-1.5"><CapaLivro titulo={tituloLimpo(x.livro.titulo)} capa={x.livro.capa} cor={corDoLivro(x.livro.id)} className="w-full" /></span>
              <span className="mt-3 line-clamp-2 font-sans font-medium text-[17px] leading-tight break-words">{tituloLimpo(x.livro.titulo)}</span>
              <span className="mt-0.5 block text-[14px] leading-snug">{nomeDePessoa(x.livro.autor)}</span>
            </Link>
            {x.livros && x.livros.length > 1 ? (
              <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="com a mesma nota">
                {x.livros.slice(1).map((l) => <li key={l.id}><Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} title={tituloLimpo(l.titulo)} className="block w-11"><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></Link></li>)}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
      <Folha className="lg:col-span-2">
        <div className="grid grid-cols-3 gap-2.5 lg:hidden">
          {lista.map((x, k) => (
            <button key={x.rotulo} type="button" aria-pressed={k === i} onClick={() => ir(k)} className={`flex min-h-[112px] flex-col justify-between gap-2 rounded-2xl p-3 text-left text-[14px] leading-tight font-semibold ${k === i ? "bg-bordo text-creme-quente" : css.bloco}`}>
              {x.rotulo}
              {/* capa num tamanho em que dá para ver o desenho (32px virava um borrão) */}
              <CapaLivro titulo={tituloLimpo(x.livro.titulo)} capa={x.livro.capa} cor={corDoLivro(x.livro.id)} className="w-12" />
            </button>
          ))}
        </div>
        {alheia ? null : <Frases />}
      </Folha>
    </>
  );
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
        <h3 className="text-[34px] leading-tight font-medium tracking-tight break-words text-[var(--acento)] lg:text-[46px]">{p.pais.nome}</h3>
        <p className="mt-0.5 mb-3 text-[15px] lg:text-[17px]">{contar(p.qtd)}</p>
        <Capas livros={p.livros} />
      </div>
      <Folha className="lg:pt-4! lg:pb-0!">
        <div className="flex flex-wrap gap-x-4 lg:gap-x-6">
          {lista.map((x) => (
            <button key={x.pais.nome} type="button" aria-pressed={x === p} onClick={() => setNome(x.pais.nome)} className={`min-h-11 text-left font-sans font-medium text-[19px] underline-offset-[5px] ${x === p ? "text-bordo underline" : ""}`}>
              {x.pais.nome} <span className="font-sans text-[13px] font-semibold">{x.qtd}</span>
            </button>
          ))}
        </div>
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

export function DetalheFormatos({ n }: { n: Numeros }) {
  const formatos = n.porFormato.map(f => ({ id: f.id, nome: f.nome, livros: n.lidos.filter(l => l.formato === f.id) })).filter(f => f.livros.length);
  const sem = n.lidos.filter(l => !n.porFormato.some(f => f.id === l.formato));
  const grupos = [...formatos.map(f => ({ ...f, id: String(f.id) })), ...(sem.length ? [{ id: "sem", nome: "Sem formato", livros: sem }] : [])].sort((a,b) => b.livros.length-a.livros.length);
  const [escolhido,setEscolhido] = useState("");
  const atual = grupos.find(g => g.id === escolhido) ?? grupos[0];
  const cores: Record<string,string> = {fisico:"#75132c",ebook:"#8297d1",audio:"#9aa648",sem:"#c6b9aa"};
  return <Folha className="lg:col-span-2">
    <div className="rounded-2xl bg-creme-quente p-4">
      <p className="font-revista text-xl">como você leu</p>
      <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-linha" aria-hidden>{grupos.map(g => <span key={g.id} style={{width:`${100*g.livros.length/Math.max(1,n.total)}%`,background:cores[g.id]}}/>)}</div>
      <div className="mt-4 grid grid-cols-2 gap-2">{grupos.map(g => <button key={g.id} type="button" aria-pressed={atual?.id === g.id} onClick={() => setEscolhido(g.id)} className={`rounded-xl border p-3 text-left ${atual?.id === g.id ? "border-bordo bg-bordo/5" : "border-linha"}`}>
        {g.id in DESENHO ? <svg aria-hidden viewBox="0 0 48 60" className="h-8 text-bordo"><path d={DESENHO[g.id as keyof typeof DESENHO][0]} fill="currentColor"/><path d={DESENHO[g.id as keyof typeof DESENHO][1]} fill="none" stroke="var(--color-creme)" strokeWidth="2" strokeLinecap="round"/></svg> : <span aria-hidden className="flex h-8 items-center text-2xl text-cinza">?</span>}
        <span className="mt-2 block text-xs font-semibold">{g.nome}</span><span className="block font-revista text-lg text-bordo">{contar(g.livros.length)}</span>
      </button>)}</div>
    </div>
    {atual ? <section className="mt-5"><h3 className="mb-3 font-revista text-xl">{atual.nome} · {contar(atual.livros.length)}</h3><GradeCapas livros={atual.livros}/></section> : <p className="mt-4 text-sm text-cinza">Nenhuma leitura concluída.</p>}
  </Folha>;
}

/** as citações guardadas no Início e em Descobrir; a barra dos versos vira quebra de linha */
function Frases() {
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
