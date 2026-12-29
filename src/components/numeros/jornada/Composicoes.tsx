"use client";

import vivo from "@/components/comunidade/Comunidade.module.css";
import { usePintura } from "@/components/comunidade/cores";
import { Titulo } from "@/components/ui/Titulo";
import lavado from "@/components/ui/Lavado.module.css";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { autoriaConhecida, linkDaAutoria } from "@/lib/autores";
import { corDoLivro } from "@/lib/cores";
import { diaDaData } from "@/lib/datas";
import { autoresDoLivro, diversidadeDeAutoria, MESES, rankingDeAutores, rotuloAutoria, type CategoriaAutoria } from "@/lib/jornada";
import { generosDasAutoras, type GeneroAutoria } from "@/lib/nacionalidade";
import { extremosDeNota } from "@/lib/destaques-leitura";
import { numero, type Numeros } from "@/lib/numeros";
import type { LivroSalvo } from "@/lib/perfil-store";
import { DESENHO, Frases, marcantesDoAno, type GeneroLido } from "./Detalhes";
import { Capas, contar, Estrela, mesDe, nomeDePessoa, nota, Parede, tituloLimpo } from "./Pecas";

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


/** o primeiro e o último livro do ano, com a seta entre eles */
function DoPrimeiroAoUltimo({ lidos }: { lidos: LivroSalvo[] }) {
  const comData = lidos.filter((l) => l.lidoEm && !l.lidoSoAno && !l.lidoSoMes).sort(porData);
  if (comData.length < 2) return null;
  const [a, b] = [comData[0], comData.at(-1)!];
  return (
    <div className="flex items-center gap-3">
      <Capa l={a} className="w-[62px] lg:w-[76px]" />
      <div className="flex-1 text-center text-[12px] leading-snug lg:text-[13px]">
        <span className="text-[17px] leading-tight italic text-[var(--acento)] lg:text-[20px]" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>do primeiro<br />ao último</span>
        <svg aria-hidden viewBox="0 0 120 14" className="mx-auto mt-2 block h-3.5 w-[110px]"><path d="M2 7h112m-6-5 6 5-6 5" fill="none" stroke="var(--acento)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 4" /></svg>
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
    <div className="w-full px-5 pb-10 lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-10 lg:px-10">
      <div className="space-y-5 lg:sticky lg:top-4">
        <section aria-label="o ano em números" className={`${lavado.amarelo} flex items-center gap-4 rounded-3xl p-5 [--acento:currentColor]`}>
          <p className="min-w-0 flex-1 text-[15px] leading-snug">
            <b className="text-[48px] leading-none font-semibold tracking-tight">{numero(n.total)}</b> {n.total === 1 ? "livro" : "livros"}
            <span className="mt-2 block text-[13px]">{n.paginasConhecidas ? <span className="block">{numero(n.paginas)} páginas</span> : null}{autores ? <span className="block">{numero(autores)} {autores === 1 ? "autor" : "autores"}</span> : null}</span>
          </p>
          {n.meta ? <div className="flex flex-col items-center"><Anel pct={pct} /><p className="mt-1 text-[12px]">meta de {n.meta}</p></div> : null}
        </section>
        <DoPrimeiroAoUltimo lidos={n.lidos} />
        {(atual || semData > 0) ? (
          <div className="flex items-center justify-between gap-2 text-[13px]">
            {atual ? <Link href="/perfil/editar" className="flex min-h-11 items-center font-semibold text-[var(--acento)]">{n.meta ? "editar meta" : "definir meta"}</Link> : <span />}
            {semData > 0 ? <Link href="/estantes/lidos" className="flex min-h-11 items-center font-semibold text-[var(--acento)]">{contar(semData)} sem data ›</Link> : null}
          </div>
        ) : null}
      </div>
      {livros.length ? <div className="mt-4 lg:mt-0"><Parede livros={livros} rotulo="Livros do ano, na ordem em que foram lidos" /></div> : null}
    </div>
  );
}

// ───────── mês a mês: um calendário de capas ─────────

/** um tom suave da paleta do app para cada mês */
const TONS_PASTA = ["#F6CBD8", "#FBE3A6", "#CDDCF1", "#E8E7A6", "#EBCDAE", "#E7C7C6", "#F7C6B8", "#DCD5AE", "#D9CFEA", "#F3D7C2", "#C9E0D5", "#F2D2E0"];

export function DetalheMeses({ n }: { n: Numeros }) {
  const meses = MESES.map((_, m) => ({ m, livros: n.lidos.filter((l) => mesDe(l) === m).sort(porData) }));
  const cheio = Math.max(...meses.map((x) => x.livros.length));
  const doCheio = meses.filter((x) => cheio && x.livros.length === cheio).map((x) => MESES[x.m].toLowerCase());
  const hoje = new Date();
  const passados = n.ano === hoje.getFullYear() ? hoje.getMonth() + 1 : 12;
  const comMes = meses.reduce((t, x) => t + x.livros.length, 0);
  const semMes = n.lidos.length - comMes;
  const [aberto, setAberto] = useState<number | null>(() => meses.find((x) => cheio && x.livros.length === cheio)?.m ?? null);
  const mes = aberto == null ? null : meses[aberto];
  const extremos = extremosDeNota(mes?.livros ?? []);
  return (
    <div className="w-full px-5 pb-10 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12 lg:px-10">
      <div className="min-w-0">
      {doCheio.length ? (
        <p className="text-[15px] leading-snug lg:text-[16px]">
          <i className="text-[17px] text-[var(--acento)]" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>{doCheio.length > 2 ? `${doCheio.length} meses` : doCheio.join(" e ")}</i> {doCheio.length === 1 ? "foi o seu mês mais cheio" : "empataram como os mais cheios"}. em média, <b className="font-extrabold">{nota(comMes / passados)} {comMes / passados === 1 ? "livro" : "livros"}</b> por mês.
        </p>
      ) : null}
      {/* as pastinhas: quanto mais livros, mais rosada a pasta; as capas saem de dentro */}
      <ol className="mt-1 grid grid-cols-3 gap-x-3 gap-y-1 lg:grid-cols-4 lg:gap-x-4">
        {meses.map((x) => {
          const q = x.livros.length;
          const maior = !!cheio && q === cheio;
          const tom = TONS_PASTA[x.m % TONS_PASTA.length];
          return (
            <li key={x.m}>
              <button type="button" disabled={!q} aria-pressed={aberto === x.m} aria-label={`${MESES[x.m]}: ${contar(q)}${maior ? ", mês mais cheio" : ""}`} onClick={() => setAberto(aberto === x.m ? null : x.m)}
                className="relative block h-[118px] w-full text-left transition-transform active:scale-[.97] disabled:cursor-default">
                <span aria-hidden className="absolute top-[36px] left-0 h-[14px] w-[44%] rounded-[7px_10px_0_0]" style={q ? { background: tom, filter: "brightness(.96)" } : { border: "1px dashed color-mix(in srgb, currentColor 22%, transparent)", borderBottom: 0 }} />
                {x.livros.slice(0, 3).map((l, k) => (
                  <span key={`${l.id}-${k}`} aria-hidden className="absolute bottom-[50px] w-[30px] lg:w-[34px]" style={{ left: 14 + k * 17, transform: `rotate(${-6 + k * 6}deg)`, zIndex: k }}>
                    <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" />
                  </span>
                ))}
                <span className={`absolute inset-x-0 bottom-0 z-[5] flex h-[66px] flex-col justify-end rounded-[4px_12px_12px_12px] px-3 py-2 ${aberto === x.m ? "outline-[1.5px] outline-offset-2 outline-[var(--acento)]" : ""}`}
                  style={q ? { background: tom, boxShadow: "0 8px 14px -12px rgba(59,7,22,.5)" } : { border: "1px dashed color-mix(in srgb, currentColor 22%, transparent)" }}>
                  <b className={`text-[13px] font-semibold ${q ? "text-[#3b2a2f]" : "opacity-40"}`}>{MES_CURTO[x.m]}</b>
                  <small className={`text-[12px] font-semibold ${q ? "text-[#3b2a2f]/65" : "opacity-60"}`}>{q || "—"}</small>
                  {maior ? <Estrela className="absolute top-2 right-2.5 size-3" cor="#711427" /> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      </div>
      <div className="min-w-0 lg:sticky lg:top-4">
      {mes?.livros.length ? (
        <section aria-live="polite" className="mt-5 lg:mt-0">
          <p className="flex items-baseline justify-between gap-3"><span className="text-[20px] font-semibold">em <em className="font-revista font-normal text-[var(--acento)] italic">{MESES[mes.m].toLowerCase()}</em></span><span className="text-[13px] opacity-70">{contar(mes.livros.length)}</span></p>
          <div className="mt-3"><Parede livros={mes.livros} grande /></div>
          <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
            {([{ rotulo: "maior nota", valor: extremos.maior, livros: extremos.melhores }, { rotulo: "menor nota", valor: extremos.menor, livros: extremos.menores }]).filter(x => x.livros.length && x.livros.length < mes.livros.length).map(x => <section key={x.rotulo} aria-label={x.rotulo} className="min-w-0 rounded-2xl bg-creme-quente p-4">
              <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-semibold">{x.rotulo}</h3><span className="flex items-center gap-1 font-bold text-[var(--acento)]"><Estrela className="size-4"/>{nota(x.valor!)} de 5</span></div>
              <Capas livros={x.livros} largura="w-[68px] lg:w-[82px]" />
              <p className="text-xs opacity-75">{x.livros.length > 1 ? `${x.livros.length} livros empatados · ` : ""}{x.livros.map(l => tituloLimpo(l.titulo)).join(" · ")}</p>
            </section>)}
          </div>
        </section>
      ) : null}
      <div className="mt-4">
        {semMes ? <p className="text-[13px] opacity-70">{contar(semMes)} sem mês definido.</p> : null}
        <Link href={`/numeros/calendario?ano=${n.ano}`} className="inline-flex min-h-11 items-center text-[15px] font-bold text-[var(--acento)]">abrir calendário →</Link>
      </div>
      </div>
    </div>
  );
}

// ───────── gêneros e autoria: mosaico, pontinhos e pódio ─────────

const COR_AUTORIA: Record<CategoriaAutoria, string> = {
  feminina: "var(--color-grafico-1)", masculina: "var(--color-grafico-2)", "nao-binaria": "var(--color-grafico-4)",
  outra: "var(--color-grafico-5)", mista: "var(--color-grafico-6)", desconhecida: "var(--color-bege)",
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

  const maiorG = Math.max(1, ...blocos.map((g) => g.livros.length));
  const topo = blocos[0];
  return (
    <div className="w-full px-5 pb-10 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12 lg:px-10">
      <div className="min-w-0">
      {topo ? (
        <>
          <div className={`${lavado.rosa} flex items-center gap-4 rounded-3xl p-5 [--acento:currentColor]`}>
            <span aria-hidden className="flex flex-none">
              {topo.livros.slice(0, 3).map((l, k) => <span key={`${l.id}-${k}`} className="w-[46px] flex-none lg:w-[58px]" style={{ marginLeft: k ? -14 : 0 }}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></span>)}
            </span>
            <span className="min-w-0">
              <span className="block text-[13px]">o gênero do ano</span>
              <span className="mt-1 block text-[22px] leading-tight font-semibold tracking-tight break-words">{topo.nome}</span>
              <span className="mt-1 block text-[13px]">{contar(topo.livros.length)}{n.total ? ` · ${Math.round((topo.livros.length * 100) / n.total)}%` : ""}</span>
            </span>
          </div>
          <ul className="mt-3">
            {blocos.map((g, i) => {
              const outros = g.nome === "outros";
              return (
                <li key={g.nome}>
                  <button type="button" aria-pressed={i === escolhido} onClick={() => setEscolhido(i)} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 py-3 text-left">
                    <b className={`text-[15px] font-semibold ${outros ? "opacity-60" : ""} ${i === escolhido ? "text-[var(--acento)]" : ""}`}>{g.nome}</b>
                    <small className="text-[13px] opacity-65 tabular-nums">{g.livros.length}</small>
                    {outros ? null : <span aria-hidden className="col-span-2 h-2 overflow-hidden rounded-full bg-current/10"><span className="block h-full rounded-full bg-[var(--acento)]" style={{ width: `${(g.livros.length * 100) / maiorG}%`, opacity: i === 0 ? 1 : i < 3 ? .75 : .55 }} /></span>}
                  </button>
                </li>
              );
            })}
          </ul>
          {atual ? (
            <section aria-live="polite" className="mt-4">
              <p className="mb-3 text-[13px] opacity-75">{atual.nome} · {contar(atual.livros.length)}</p>
              <Parede livros={atual.livros} />
            </section>
          ) : null}
        </>
      ) : <p className="text-sm opacity-70">Nenhum gênero registrado.</p>}

      </div>
      <div className="min-w-0">
      <section className="mt-8 lg:mt-0">
        <Titulo>quem escreveu</Titulo>
        {!autorias ? <Carregamento texto="consultando autorias…" /> : (
          <>
            <div aria-hidden className="mt-3 flex h-3 overflow-hidden rounded-full bg-current/10">{partes.map((p) => <span key={p.categoria} style={{ width: `${(100 * p.qtd) / Math.max(1, n.total)}%`, background: COR_AUTORIA[p.categoria] }} />)}</div>
            <ul className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] opacity-80">
              {partes.map((p) => <li key={p.categoria}><b className="font-extrabold">{p.qtd}</b> {rotuloAutoria[p.categoria].replace("autoria ", "")}</li>)}
            </ul>
            <p className="mt-2 text-[11px] opacity-60">{alheia ? "Pelo Wikidata." : "Pelo Wikidata e pelas suas correções."}</p>
          </>
        )}
      </section>

      {ranking.length ? (
        <section className="mt-8">
          <Titulo>{alheia ? "quem mais leu" : "quem você mais leu"}</Titulo>
          <ol className="mt-1">
            {ranking.map((a, k) => (
              <li key={a.nome} className="flex items-center gap-3 py-2">
                <span className="w-4 text-[13px] font-semibold text-[var(--acento)]">{k + 1}</span>
                <span aria-hidden className="flex flex-none">{a.livros.slice(0, 3).map((l, j) => <span key={`${l.id}-${j}`} className="w-10 flex-none" style={{ marginLeft: j ? -14 : 0 }}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></span>)}</span>
                <Link href={linkDaAutoria(a.nome)} className="min-w-0 flex-1 truncate text-[15px] font-semibold">{nomeDePessoa(a.nome)}</Link>
                <span className="text-[13px] opacity-65">{contar(a.qtd)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      </div>
    </div>
  );
}

// ───────── os que marcaram: a premiação do ano ─────────

export function DetalheMarcantes({ n, alheia }: { n: Numeros; alheia?: boolean }) {
  const lista = marcantesDoAno(n);
  const topo = lista.find((x) => x.rotulo === "maior nota") ?? lista[0];
  const resto = lista.filter((x) => x !== topo);
  if (!topo) return <p className="px-5 text-sm opacity-70">Nenhuma leitura concluída.</p>;
  return (
    <div className="w-full px-5 pb-10 lg:px-10">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CartaoMarcante x={topo} destaque />
        {resto.map((x) => <CartaoMarcante key={x.rotulo} x={x} />)}
      </div>
      {alheia ? null : <div className="mt-10 lg:[&>section]:mt-10"><Frases /></div>}
    </div>
  );
}

/** um recorde do ano, na cor da capa; empates aparecem juntos, em leque */
function CartaoMarcante({ x, destaque = false }: { x: { rotulo: string; valor: string; livros: LivroSalvo[] }; destaque?: boolean }) {
  const [um] = x.livros;
  const empate = x.livros.length > 1;
  const valor = x.valor.replace(" ★", "");
  return (
    <section aria-label={x.rotulo} style={usePintura(um)} className={`${vivo.vivo} flex min-w-0 rounded-3xl p-4 ${destaque ? "col-span-2 items-center gap-5 lg:row-span-2 lg:flex-col lg:justify-center lg:p-6 lg:text-center" : "flex-col even:last:col-span-2"}`}>
      <span className={`flex flex-none ${destaque ? "lg:justify-center" : ""}`}>
        {x.livros.slice(0, destaque ? 4 : 3).map((l, k) => <Capa key={`${l.id}-${k}`} l={l} estilo={{ marginLeft: k ? (destaque ? -48 : -36) : 0 }} className={destaque ? (empate ? "w-20 lg:w-28" : "w-24 lg:w-40") : "w-16 lg:w-20"} />)}
      </span>
      <span className={`min-w-0 ${destaque ? "" : "mt-3"}`}>
        <span className="block text-[12px]">{x.rotulo}</span>
        <span className={`mt-1 flex items-center gap-2 leading-tight font-semibold tracking-tight ${destaque ? "text-[28px] lg:justify-center" : "text-[17px]"}`}>{valor !== x.valor ? <Estrela className={destaque ? "size-6" : "size-4"} /> : null}{valor}</span>
        <span className="mt-1 line-clamp-2 text-[13px] leading-snug">{empate ? `${x.livros.length} livros empatados` : tituloLimpo(um.titulo)}</span>
      </span>
    </section>
  );
}

// ───────── o jeito de ler: três objetos que enchem ─────────

const FRASE_FORMATO: Record<string, string> = { fisico: "de papel", ebook: "de tela", audio: "de ouvido" };
const TOM_FORMATO = [1, .55, .3];

/** o símbolo de cada formato, no traço fino do app */
function Simbolo({ id, cor }: { id: string; cor: string }) {
  const d = DESENHO[id as keyof typeof DESENHO];
  if (!d) return null;
  return <svg aria-hidden viewBox="0 0 48 60" className="h-[26px] w-[22px] flex-none" fill="none" stroke={cor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{d.map((p) => <path key={p} d={p} />)}</svg>;
}

export function DetalheFormatos({ n }: { n: Numeros }) {
  const formatos = n.porFormato.map((f) => ({ id: String(f.id), nome: f.nome, livros: n.lidos.filter((l) => l.formato === f.id) }));
  const comFormato = formatos.reduce((t, f) => t + f.livros.length, 0);
  const sem = n.lidos.filter((l) => !n.porFormato.some((f) => f.id === l.formato));
  const ordem = [...formatos].sort((a, b) => b.livros.length - a.livros.length);
  const lider = ordem[0]?.livros.length ? ordem[0] : null;
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const atual = formatos.find((f) => f.id === (escolhido ?? lider?.id));
  const pct = (f: { livros: LivroSalvo[] }) => (comFormato ? Math.round((f.livros.length * 100) / comFormato) : 0);
  const cor = (f: { id: string }) => `color-mix(in srgb, var(--acento) ${Math.round(TOM_FORMATO[Math.max(0, ordem.findIndex((x) => x.id === f.id))] * 100)}%, var(--color-creme-quente))`;
  return (
    <div className="w-full px-5 pb-10 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12 lg:px-10">
      <div className="min-w-0">
      {lider ? (
        <div className={`${lavado.verde} rounded-3xl p-5`}>
          <p className="text-[28px] leading-tight font-semibold tracking-tight">você é <i className="font-normal" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>{FRASE_FORMATO[lider.id] ?? lider.nome.toLowerCase()}.</i></p>
          <p className="mt-2 text-[15px] leading-normal">{pct(lider) > 50 ? "mais da metade" : `${pct(lider)}%`} das leituras do ano {lider.id === "audio" ? "foi ouvindo" : lider.id === "ebook" ? "foi na tela" : "foi com o livro na mão"}.</p>
        </div>
      ) : null}
      {comFormato ? (
        <div aria-hidden className="mt-6 flex h-3 gap-[3px]">
          {ordem.filter((f) => f.livros.length).map((f) => <span key={f.id} className="rounded-full" style={{ width: `${pct(f)}%`, background: cor(f) }} />)}
        </div>
      ) : null}
      <ul className="mt-2">
        {ordem.map((f) => (
          <li key={f.id}>
            <button type="button" aria-pressed={atual?.id === f.id} disabled={!f.livros.length} onClick={() => setEscolhido(f.id)}
              className={`flex w-full items-center gap-3 py-3 text-left disabled:opacity-40 ${atual?.id === f.id ? "text-[var(--acento)]" : ""}`}>
              <Simbolo id={f.id} cor={cor(f)} />
              <b className="flex-1 text-[15px] font-semibold">{f.nome.toLowerCase()}</b>
              <strong className="text-[20px] font-semibold tabular-nums">{pct(f)}%</strong>
              <small className="w-[64px] text-right text-[12px] opacity-65">{contar(f.livros.length)}</small>
            </button>
          </li>
        ))}
      </ul>
      {sem.length ? <p className="mt-2 text-[12px] opacity-65">{contar(sem.length)} sem formato registrado.</p> : null}
      </div>
      {atual?.livros.length ? (
        <section aria-live="polite" className="mt-5 min-w-0 lg:mt-0">
          <p className="mb-3 text-[13px] opacity-75">{atual.nome.toLowerCase()} · {contar(atual.livros.length)}</p>
          <Parede livros={[...atual.livros].sort(porData).reverse()} />
        </section>
      ) : null}
    </div>
  );
}
