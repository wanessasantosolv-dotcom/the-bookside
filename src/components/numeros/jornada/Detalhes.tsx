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

// ───────── o ano: números e os livros de cada mês ─────────

/** `alheia` nos detalhes: é a jornada de outra pessoa, vista no perfil dela */
export function DetalheAno({ n, dias, semData, atual }: { n: Numeros; dias: number; semData: number; atual: boolean }) {
  const grupos = [...MESES.keys(), -1].map((m) => ({ m, livros: n.lidos.filter((l) => mesDe(l) === m) })).filter((g) => g.livros.length);
  const resumo = juntar([
    n.paginasConhecidas ? `${n.paginasConhecidas < n.total ? "pelo menos " : ""}${numero(n.paginas)} páginas` : "",
    dias ? `cerca de ${numero(dias)} ${dias === 1 ? "dia" : "dias"} de leitura` : "",
    n.media != null ? `nota média ${nota(n.media)}` : "",
  ].filter(Boolean));
  const faltam = n.faltam ?? 0;
  return (
    <>
      <div className={`${palco} flex items-center gap-5 lg:col-span-2 lg:gap-8 lg:pb-8`}>
        <p className="flex-none text-[88px] leading-[.9] font-medium tracking-[-.06em] text-[var(--acento)] tabular-nums lg:text-[136px]">{numero(n.total)}</p>
        <div className="min-w-0">
          <p className="text-[17px] leading-snug font-semibold lg:text-[24px]">{n.total === 1 ? "livro" : "livros"} em {n.ano}</p>
          {n.total ? <p className="mt-0.5 text-[15px] leading-snug lg:text-[18px]">{resumo}</p> : null}
          <p className="text-[15px] leading-snug lg:text-[18px]">
            {n.meta ? (faltam ? `${faltam === 1 ? "falta 1" : `faltam ${numero(faltam)}`} para a meta de ${numero(n.meta)}, cerca de ${n.porSemana.toLocaleString("pt-BR")} por semana` : `meta de ${numero(n.meta)} alcançada`) : null}
          </p>
          {atual ? <Link href="/perfil/editar" className="inline-flex min-h-11 items-center text-[15px] font-semibold text-[var(--acento)]">{n.meta ? "editar meta" : "definir meta"}</Link> : null}
        </div>
      </div>
      <Folha className="lg:col-span-2">
        <div className="flex flex-col gap-6 lg:gap-8">
          {grupos.map((g) => (
            <section key={g.m} aria-label={g.m < 0 ? "sem mês" : MESES[g.m]}>
              <h3 className="mb-2.5 flex items-baseline gap-2 text-[15px] font-semibold text-[var(--j-acc,var(--color-bordo))]">{g.m < 0 ? "sem mês" : MESES[g.m].toLowerCase()}<span className="text-[12px] font-bold opacity-60">{g.livros.length}</span></h3>
              <ul className="flex flex-wrap gap-2.5">
                {g.livros.map((l, k) => (
                  <li key={`${l.id}-${k}`} className={css.surge} style={{ animationDelay: `${Math.min(k, 8) * 60}ms` }}>
                    <Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} title={tituloLimpo(l.titulo)} className="block">
                      <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-[64px] lg:w-[84px]" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {faltam > 0 ? <p className="rounded-[16px] border border-dashed border-current/30 px-4 py-3 text-[14px] opacity-80">{faltam === 1 ? "falta 1 livro" : `faltam ${numero(faltam)} livros`} para a meta de {numero(n.meta ?? 0)}.</p> : null}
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
                  <h3 style={{ fontSize: 17 + Math.round((15 * q) / maior) }} className={`mb-2 font-sans font-medium leading-tight ${q === maior ? "text-[var(--acento)]" : ""}`}>
                    {g.nome} <span className="font-sans text-[13px] font-semibold">{q}</span>
                  </h3>
                  <div className="@container max-w-full" style={{ width: 64 + (q - 1) * 34 }}><ul className="flex">
                    {g.livros.map((l, i) => (
                      <li key={`${l.id}-${i}`} className="relative w-16 flex-none transition-transform hover:z-10 hover:-translate-y-2 focus-within:z-10" style={{ marginLeft: i ? `calc(min(34px, (100cqw - 64px) / ${q - 1}) - 64px)` : 0 }}>
                        <Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} title={tituloLimpo(l.titulo)} className="block"><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></Link>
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
        {!autorias ? <Carregamento texto="consultando autorias…"/> : (
          <>
            {n.total <= 60 ? (
              <div aria-hidden className="mt-3.5 grid grid-cols-12 gap-x-1.5 gap-y-2">
                {partes.flatMap((p) => Array.from({ length: p.qtd }, (_, i) => <Estrela key={`${p.categoria}-${i}`} cor={COR_AUTORIA[p.categoria]} className="w-full max-w-7" />))}
              </div>
            ) : null}
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
              {partes.map((p) => <li key={p.categoria} className="flex items-center gap-1.5"><Estrela cor={COR_AUTORIA[p.categoria]} className="size-3.5" />{rotuloAutoria[p.categoria]} · {p.qtd}</li>)}
            </ul>
            <p className="mt-2 text-[12px] text-cinza">{alheia ? "Pelo Wikidata." : "Pelo Wikidata e pelas suas correções."}</p>
          </>
        )}
        {ranking.length ? (
          <>
            <h3 className={`mt-7 ${titulo}`}>{alheia ? "quem mais leu" : "quem você mais leu"}</h3>
            <ol className="mt-1">
              {ranking.map((a, i) => (
                <li key={a.nome}>
                  <Link href={linkDaAutoria(a.nome)} className="flex min-h-12 items-center justify-between gap-3 py-2">
                    <span className="min-w-0">
                      <span className={`block font-sans font-medium leading-tight break-words ${i ? "text-[18px]" : "text-[26px]"}`}>{nomeDePessoa(a.nome)}</span>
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
  const lista = n.porFormato.filter((f) => f.qtd).sort((a, b) => b.qtd - a.qtd);
  return (
    <div className={`${palco} lg:col-span-2`}>
      {/* no computador, a largura de cada coluna acompanha a quantidade de livros */}
      <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
        {lista.map((f) => (
          <section key={f.id} style={{ flexGrow: f.qtd }} className="min-w-0 lg:min-w-[190px] lg:basis-0">
            <h3 className="flex items-center gap-3.5">
              <svg aria-hidden viewBox="0 0 48 60" className="h-[60px] flex-none text-[var(--acento)]">
                <path d={DESENHO[f.id][0]} fill="currentColor" />
                <path d={DESENHO[f.id][1]} fill="none" stroke="var(--tela)" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span>
                <span className="block text-[17px] leading-tight font-bold lg:text-[19px]">{f.nome}</span>
                <span className="block text-[26px] leading-tight font-medium tracking-tight whitespace-nowrap text-[var(--acento)]">{contar(f.qtd)}</span>
              </span>
            </h3>
            <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(60px,1fr))] gap-2.5 lg:grid-cols-[repeat(auto-fill,80px)]">
              {n.lidos.filter((l) => l.formato === f.id).map((l, i) => (
                <li key={`${l.id}-${i}`}>
                  <Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} title={tituloLimpo(l.titulo)} className="block transition-transform hover:-translate-y-1"><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {n.semFormato ? <p className="mt-6 text-[14px]">{contar(n.semFormato)} sem formato registrado.</p> : null}
    </div>
  );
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
