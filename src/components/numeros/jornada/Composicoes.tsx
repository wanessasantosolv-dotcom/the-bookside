"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { autoriaConhecida, linkDaAutoria } from "@/lib/autores";
import { corDoLivro } from "@/lib/cores";
import { diaDaData } from "@/lib/datas";
import { autoresDoLivro, diversidadeDeAutoria, MESES, rankingDeAutores, rotuloAutoria, type CategoriaAutoria } from "@/lib/jornada";
import { generosDasAutoras, type GeneroAutoria } from "@/lib/nacionalidade";
import { numero, type Numeros } from "@/lib/numeros";
import type { LivroSalvo } from "@/lib/perfil-store";
import { DESENHO, Frases, marcantesDoAno, type GeneroLido } from "./Detalhes";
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
          <b className="block text-[46px] leading-[.95] font-extrabold tracking-[-.03em] tabular-nums">
            {numero(n.total)} <em className="text-[24px] font-normal tracking-normal text-[var(--acento)]" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>{n.total === 1 ? "livro" : "livros"}</em>
          </b>
          <span className="mt-1.5 block opacity-70">
          {[n.paginasConhecidas ? `${numero(n.paginas)} páginas` : "", autores ? `${numero(autores)} ${autores === 1 ? "autor" : "autores"}` : ""].filter(Boolean).join(" · ")}</span>
        </p>
        {n.meta ? <div className="text-center"><Anel pct={pct} /><p className="mt-0.5 text-[11px]">meta de {n.meta}</p></div> : null}
      </div>

      {livros.length ? (
        // a estante de frente: as capas em pé, na ordem em que foram lidas, e uma tábua a cada fileira
        <ul aria-label="Livros do ano, na ordem em que foram lidos"
          className="mt-5 grid grid-cols-6 justify-items-center gap-x-2 [--fileira:92px] [grid-auto-rows:var(--fileira)] lg:grid-cols-10 lg:[--fileira:122px]"
          style={{ backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 calc(var(--fileira) - 2px), color-mix(in srgb, currentColor 14%, transparent) calc(var(--fileira) - 2px) var(--fileira))" } as CSSProperties}>
          {livros.map((l, i) => (
            <li key={`${l.id}-${i}`} className="flex w-full min-w-0 items-end justify-center self-stretch pb-[8px]">
              <Capa l={l} className="w-full max-w-[46px] lg:max-w-[68px]" />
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
  return (
    <div className="mx-auto w-full max-w-[840px] px-5 pb-8 lg:col-span-2 lg:px-10">
      {doCheio.length ? (
        <p className="text-[15px] leading-snug lg:text-[16px]">
          <i className="text-[17px] text-[var(--acento)]" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>{doCheio.length > 2 ? `${doCheio.length} meses` : doCheio.join(" e ")}</i> {doCheio.length === 1 ? "foi o seu mês mais cheio" : "empataram como os mais cheios"}. em média, <b className="font-extrabold">{nota(comMes / passados)} {comMes / passados === 1 ? "livro" : "livros"}</b> por mês.
        </p>
      ) : null}
      {/* as pastinhas: quanto mais livros, mais rosada a pasta; as capas saem de dentro */}
      <ol className="mt-1 grid grid-cols-3 gap-x-3 gap-y-0.5 lg:grid-cols-6 lg:gap-x-4">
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
                <span className={`absolute inset-x-0 bottom-0 z-[5] flex h-[66px] flex-col justify-end rounded-[4px_12px_12px_12px] px-2.5 py-2 ${aberto === x.m ? "outline-[1.5px] outline-offset-2 outline-[var(--acento)]" : ""}`}
                  style={q ? { background: tom, boxShadow: "0 8px 14px -12px rgba(59,7,22,.5)" } : { border: "1px dashed color-mix(in srgb, currentColor 22%, transparent)" }}>
                  <b className={`text-[13px] font-extrabold ${q ? "text-[#3b2a2f]" : "opacity-40"}`}>{MES_CURTO[x.m]}</b>
                  <small className={`text-[11.5px] font-semibold ${q ? "text-[#3b2a2f]/65" : "opacity-60"}`}>{q || "—"}</small>
                  {maior ? <Estrela className="absolute top-2 right-2.5 size-3" cor="#711427" /> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {mes?.livros.length ? (
        <section aria-live="polite" className="mt-5">
          <p className="text-[10.5px] font-bold tracking-[.16em] uppercase opacity-60">{MESES[mes.m].toLowerCase()} · {contar(mes.livros.length)}</p>
          <div className="mt-2.5"><Capas livros={mes.livros} largura="w-[56px] lg:w-[72px]" /></div>
        </section>
      ) : null}
      <div className="mt-4">
        {semMes ? <p className="text-[13px] opacity-70">{contar(semMes)} sem mês definido.</p> : null}
        <Link href={`/numeros/calendario?ano=${n.ano}`} className="inline-flex min-h-11 items-center text-[14px] font-bold text-[var(--acento)]">abrir calendário →</Link>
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
    <div className="mx-auto w-full max-w-[640px] px-5 pb-8 lg:col-span-2 lg:px-10">
      {topo ? (
        <>
          <div className="flex items-end gap-4">
            <span aria-hidden className="flex flex-none">
              {topo.livros.slice(0, 3).map((l, k) => <span key={`${l.id}-${k}`} className="w-[46px] flex-none lg:w-[58px]" style={{ marginLeft: k ? -14 : 0 }}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></span>)}
            </span>
            <span className="min-w-0">
              <span className="block text-[10.5px] font-bold tracking-[.16em] uppercase opacity-60">gênero do ano</span>
              <span className="block text-[26px] leading-none font-extrabold tracking-[-.01em] break-words">{topo.nome}<i className="text-[var(--acento)]" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>.</i></span>
              <span className="mt-1 block text-[13px] opacity-70">{contar(topo.livros.length)}{n.total ? ` · ${Math.round((topo.livros.length * 100) / n.total)}%` : ""}</span>
            </span>
          </div>
          <ul className="mt-5">
            {blocos.map((g, i) => {
              const outros = g.nome === "outros";
              return (
                <li key={g.nome}>
                  <button type="button" aria-pressed={i === escolhido} onClick={() => setEscolhido(i)} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 border-b border-current/12 py-3 text-left">
                    <b className={`text-[14.5px] font-bold ${outros ? "opacity-60" : ""} ${i === escolhido ? "text-[var(--acento)]" : ""}`}>{g.nome}</b>
                    <small className="text-[12.5px] opacity-65 tabular-nums">{g.livros.length}</small>
                    {outros ? null : <span aria-hidden className="col-span-2 h-[3px] overflow-hidden rounded-full bg-current/10"><span className="block h-full rounded-full bg-[var(--acento)]" style={{ width: `${(g.livros.length * 100) / maiorG}%`, opacity: i === 0 ? 1 : i < 3 ? .75 : .55 }} /></span>}
                  </button>
                </li>
              );
            })}
          </ul>
          {atual ? (
            <section aria-live="polite" className="mt-4">
              <p className="mb-2 text-[10.5px] font-bold tracking-[.16em] uppercase opacity-60">{atual.nome} · {contar(atual.livros.length)}</p>
              <Capas livros={atual.livros} largura="w-[56px] lg:w-[72px]" />
            </section>
          ) : null}
        </>
      ) : <p className="text-sm opacity-70">Nenhum gênero registrado.</p>}

      <section className="mt-7">
        <p className="text-[10.5px] font-bold tracking-[.16em] uppercase opacity-60">quem escreveu</p>
        {!autorias ? <Carregamento texto="consultando autorias…" /> : (
          <>
            <div aria-hidden className="mt-3 flex h-2 overflow-hidden rounded-full bg-current/10">{partes.map((p) => <span key={p.categoria} style={{ width: `${(100 * p.qtd) / Math.max(1, n.total)}%`, background: COR_AUTORIA[p.categoria] }} />)}</div>
            <ul className="mt-2.5 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[12.5px] opacity-80">
              {partes.map((p) => <li key={p.categoria}><b className="font-extrabold">{p.qtd}</b> {rotuloAutoria[p.categoria].replace("autoria ", "")}</li>)}
            </ul>
            <p className="mt-1.5 text-[11px] opacity-60">{alheia ? "Pelo Wikidata." : "Pelo Wikidata e pelas suas correções."}</p>
          </>
        )}
      </section>

      {ranking.length ? (
        <section className="mt-7">
          <p className="text-[10.5px] font-bold tracking-[.16em] uppercase opacity-60">{alheia ? "quem mais leu" : "quem você mais leu"}</p>
          <ol className="mt-1">
            {ranking.map((a, k) => (
              <li key={a.nome} className="flex items-center gap-3 border-b border-current/12 py-2.5 last:border-0">
                <span className="w-4 text-[13px] font-extrabold text-[var(--acento)]">{k + 1}</span>
                <span aria-hidden className="flex flex-none">{a.livros.slice(0, 3).map((l, j) => <span key={`${l.id}-${j}`} className="w-[26px] flex-none" style={{ marginLeft: j ? -8 : 0 }}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></span>)}</span>
                <Link href={linkDaAutoria(a.nome)} className="min-w-0 flex-1 truncate text-[14px] font-bold">{nomeDePessoa(a.nome)}</Link>
                <span className="text-[12.5px] opacity-65">{contar(a.qtd)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}

// ───────── os que marcaram: a premiação do ano ─────────

function Estrelas({ quantas, cor, tamanho = 14 }: { quantas: number; cor: string; tamanho?: number }) {
  return <span aria-hidden className="flex gap-0.5">{Array.from({ length: 5 }, (_, k) => <svg key={k} viewBox="0 0 24 24" width={tamanho} height={tamanho}><path fill={k < Math.round(quantas) ? cor : "color-mix(in srgb, currentColor 18%, transparent)"} d="M12 1.5l2.6 7.1 7.4.3-5.8 4.7 2 7.3L12 16.8l-6.2 4.1 2-7.3L2 8.9l7.4-.3z" /></svg>)}</span>;
}

export function DetalheMarcantes({ n, alheia }: { n: Numeros; alheia?: boolean }) {
  const lista = marcantesDoAno(n);
  const topo = lista.find((x) => x.rotulo === "maior nota") ?? lista[0];
  const resto = lista.filter((x) => x !== topo);
  if (!topo) return <p className="px-5 text-sm opacity-70">Nenhuma leitura concluída.</p>;
  return (
    <div className="mx-auto w-full max-w-[640px] px-5 pb-8 lg:col-span-2 lg:px-10">
      <div className="pt-2 text-center">
        <Link href={`/livro/${topo.livro.id}`} className="mx-auto block w-[112px] transition-transform hover:-translate-y-1 lg:w-[132px]">
          <CapaLivro titulo={tituloLimpo(topo.livro.titulo)} capa={topo.livro.capa} cor={corDoLivro(topo.livro.id)} className="w-full" />
        </Link>
        <p className="mt-4 text-[10.5px] font-bold tracking-[.16em] text-[var(--acento)] uppercase">{topo.rotulo === "maior nota" ? "maior nota do ano" : topo.rotulo}</p>
        <p className="mt-1 text-[22px] leading-tight font-extrabold tracking-[-.01em]">{tituloLimpo(topo.livro.titulo)}</p>
        <p className="mt-0.5 text-[13px] opacity-70">{nomeDePessoa(topo.livro.autor)}{topo.livros && topo.livros.length > 1 ? ` · +${topo.livros.length - 1} com a mesma nota` : ""}</p>
        {topo.livro.nota ? <span className="mt-2 flex justify-center text-[var(--acento)]"><Estrelas quantas={topo.livro.nota} cor="var(--acento)" tamanho={13} /></span> : null}
      </div>

      {resto.length ? (
        <ul className="mt-6 border-t border-current/12">
          {resto.map((x) => (
            <li key={x.rotulo}>
              <Link href={`/livro/${x.livro.id}`} className="flex items-center gap-3 border-b border-current/12 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-[10.5px] font-bold tracking-[.16em] uppercase opacity-60">{x.rotulo}</span>
                  <span className="mt-0.5 block text-[19px] leading-tight font-extrabold tracking-[-.01em]">{x.rotulo === "menor nota" && x.livro.nota ? `${nota(x.livro.nota)} de 5` : x.rotulo === "mais recente" ? `em ${x.valor}` : x.valor}</span>
                  <span className="mt-0.5 block truncate text-[12.5px] opacity-70">{tituloLimpo(x.livro.titulo)}</span>
                </span>
                <span className="w-[36px] flex-none"><CapaLivro titulo={tituloLimpo(x.livro.titulo)} capa={x.livro.capa} cor={corDoLivro(x.livro.id)} className="w-full [&>span:last-child]:hidden" /></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {alheia ? null : <div className="mt-8"><Frases /></div>}
    </div>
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
    <div className="mx-auto w-full max-w-[640px] px-5 pb-8 lg:col-span-2 lg:px-10">
      {lider ? (
        <>
          <p className="text-[40px] leading-[1] font-extrabold tracking-[-.02em]">você é<br /><i className="font-normal text-[var(--acento)]" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>{FRASE_FORMATO[lider.id] ?? lider.nome.toLowerCase()}.</i></p>
          <p className="mt-2.5 max-w-[320px] text-[14px] leading-normal opacity-75">{pct(lider) > 50 ? "mais da metade" : `${pct(lider)}%`} das leituras do ano {lider.id === "audio" ? "foi ouvindo" : lider.id === "ebook" ? "foi na tela" : "foi com o livro na mão"}.</p>
        </>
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
              className={`flex w-full items-center gap-3 border-b border-current/12 py-3 text-left disabled:opacity-40 ${atual?.id === f.id ? "text-[var(--acento)]" : ""}`}>
              <Simbolo id={f.id} cor={cor(f)} />
              <b className="flex-1 text-[14.5px] font-bold">{f.nome.toLowerCase()}</b>
              <strong className="text-[20px] font-extrabold tabular-nums">{pct(f)}%</strong>
              <small className="w-[64px] text-right text-[12px] opacity-65">{contar(f.livros.length)}</small>
            </button>
          </li>
        ))}
      </ul>
      {sem.length ? <p className="mt-2 text-[12px] opacity-65">{contar(sem.length)} sem formato registrado.</p> : null}
      {atual?.livros.length ? (
        <section aria-live="polite" className="mt-5">
          <p className="mb-2 text-[10.5px] font-bold tracking-[.16em] uppercase opacity-60">{atual.nome.toLowerCase()}, {contar(atual.livros.length)}</p>
          <Capas livros={[...atual.livros].sort(porData).reverse()} largura="w-[56px] lg:w-[72px]" />
        </section>
      ) : null}
    </div>
  );
}
