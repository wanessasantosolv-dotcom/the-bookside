"use client";

import { JornadaConteudo } from "@/components/numeros/Jornada";
import { DesafiosNaJornada, PalavrasGuardadas } from "@/components/inicio/Edicao";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { QuadroMeta } from "@/components/inicio/QuadroMeta";
import { CalendarioDeLeitura } from "@/components/perfil/CalendarioDeLeitura";
import { leiturasConcluidas } from "@/lib/leituras";
import { CapaLivro } from "@/components/CapaLivro";
import { MapaPaises } from "@/components/numeros/MapaPaises";
import { linkDaAutoria } from "@/lib/autores";
import { corDoLivro } from "@/lib/cores";
import {
  anosComLeitura,
  autoresDoLivro,
  destaquesDoAno,
  diversidadeDeAutoria,
  generosDoAno,
  rankingDeAutores,
  rotuloAutoria,
  diasDeLeituraNoAno,
  type CategoriaAutoria,
  type GeneroDoAno,
  formatosComParte,
  horasEstimadas,
  mesesDoAno,
  MESES,
  type Destaque,
} from "@/lib/jornada";
import {
  bandeira,
  generosDasAutoras,
  paisesDasAutoras,
  type GeneroAutoria,
  type Pais,
} from "@/lib/nacionalidade";
import { paginasDoLivro, calcularNumeros, generoDoLivro, mesDoReview, type Numeros } from "@/lib/numeros";
import { useClassificacoes } from "@/lib/generos";
import { linhaDaCapa } from "@/components/journal/Revista";
import { useEdicao } from "@/components/journal/useEdicao";
import { edicaoEmDestaque } from "@/lib/journal";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

/*
 * A Jornada: uma retrospectiva literária numa página só, em estilo de
 * revista. Dois blocos com fundo (a meta e o mês em revista); o resto fica
 * direto sobre o papel do app, separado por fios finos, números e capas.
 */

const numero = (n: number) => n.toLocaleString("pt-BR");
const nota1 = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const plural = (n: number, um: string, varios: string) =>
  `${numero(n)} ${n === 1 ? um : varios}`;
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** uma seção sobre o papel: fio em cima, título e (às vezes) uma ação à direita */
function Secao({
  titulo,
  acao,
  children,
}: {
  titulo: string;
  acao?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-linha pt-5 lg:border-fio lg:pt-6">
      <header className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="font-display text-[20px] leading-tight font-semibold italic text-ameixa lg:font-revista lg:text-[24px] lg:font-normal">
          {titulo}
        </h3>
        {acao}
      </header>
      {children}
    </section>
  );
}


const capaDe = (l: LivroSalvo, className: string) => (
  <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className={className} />
);

// ───────── cabeçalho ─────────

function Cabecalho({
  anos,
  ano,
  onAno,
  dela,
}: {
  anos: number[];
  ano: number;
  onAno: (a: number) => void;
  /** no perfil de outra pessoa: o nome dela */
  dela?: string;
}) {
  return (
    <header className="flex items-start justify-between gap-4">
      <h2 className="min-w-0 text-[25px] font-semibold leading-tight text-ameixa">
        {dela ? `Jornada de ${dela}` : "Jornada"}
      </h2>
      <label className="relative flex-none">
        <span className="sr-only">ano da jornada</span>
        <select
          value={ano}
          onChange={(e) => onAno(Number(e.target.value))}
          disabled={anos.length < 2}
          className="h-11 appearance-none rounded-full border border-linha bg-creme-quente pr-9 pl-3.5 text-[13px] text-ameixa outline-none focus:border-bordo disabled:opacity-100 lg:border-fio"
        >
          {anos.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        {anos.length > 1 ? (
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[10px] text-cinza"
          >
            ▾
          </span>
        ) : null}
      </label>
    </header>
  );
}

// ───────── seu ano em números ─────────

function AnoEmNumeros({ n, atual, dias, alheia }: { n: Numeros; atual: boolean; dias: number; alheia?: boolean }) {
  // a meta é do ano corrente; nos anos passados, só o total
  const meta = atual ? n.meta : null;
  const lidosPorData = [...n.lidos].sort((a, b) => (a.lidoEm ?? "").localeCompare(b.lidoEm ?? ""));
  const livrosDistintos = new Set(n.lidos.map((livro) => livro.id)).size;
  const repetidas = n.total - livrosDistintos;
  const capas = n.lidos.filter((l) => l.capa).slice(0, 4);
  const melhorNota = n.lidos.reduce((maior, livro) => Math.max(maior, livro.nota ?? 0), 0);
  const destaques = melhorNota ? [...new Map(n.lidos.filter((livro) => livro.nota === melhorNota).map((livro) => [livro.id, livro])).values()] : [];
  return (
    <div className="space-y-3">
      <div className="min-w-0 rounded-[24px_54px_24px_24px] bg-descoberta-suave p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-descoberta-tinta">{atual ? "Seu ano até agora" : `Seu ano em ${n.ano}`}</p>
          <p className="my-1 font-revista text-[40px] leading-none text-ameixa">{plural(livrosDistintos, "livro", "livros")}</p>
          {repetidas > 0 && <p className="text-sm text-descoberta-tinta">{plural(n.total, "leitura concluída", "leituras concluídas")} · {plural(repetidas, "leitura repetida no ano", "leituras repetidas no ano")}</p>}
          <p className="text-sm text-descoberta-tinta">{n.paginasConhecidas ? plural(n.paginas, "página", "páginas") : "Páginas sem registro"} · {plural(dias, "dia de leitura", "dias de leitura")}</p>
          {n.paginasConhecidas > 0 && n.paginasConhecidas < n.total ? <p className="mt-1 text-xs text-descoberta-tinta">{plural(n.total - n.paginasConhecidas, "leitura sem número de páginas", "leituras sem número de páginas")}</p> : null}
        </div>
        {capas.length ? <div className="flex -space-x-2 pr-1">
          {capas.map((l, i) => <CapaLivro key={`${l.id}-${i}`} capa={l.capa} titulo={l.titulo} cor={corDoLivro(l.id)} className="w-10 shadow-sm odd:-rotate-6 even:rotate-6 sm:w-14" />)}
        </div> : null}
        </div>
        {!alheia && lidosPorData.length > 0 && <details className="mt-3 text-sm text-descoberta-tinta">
          <summary className="w-fit cursor-pointer font-semibold">Conferir leituras de {n.ano}</summary>
          <ol className="mt-2 max-h-64 list-decimal space-y-1 overflow-y-auto pl-7">
            {lidosPorData.map((livro, i) => <li key={`${livro.id}-${i}`}>
              <Link href={`/livro/${encodeURIComponent(livro.id)}`} className="underline">{livro.titulo}</Link>
              {livro.lidoEm && <> · {livro.lidoSoAno ? livro.lidoEm.slice(0, 4) : livro.lidoSoMes ? livro.lidoEm.slice(0, 7).split("-").reverse().join("/") : livro.lidoEm.slice(0, 10).split("-").reverse().join("/")}</>}
              {!paginasDoLivro(livro) && " · sem número de páginas"}
            </li>)}
          </ol>
        </details>}
      </div>
      {meta || (atual && !alheia) ? (
        <section className="min-w-0 rounded-xl border border-linha bg-creme-quente p-3 sm:p-4">
          <div className="mx-auto max-w-[440px]">
            <QuadroMeta ano={n.ano} lidos={lidosPorData} meta={meta} vitrine />
          </div>
          {atual && !alheia ? <Link href="/perfil/editar" className="mt-2 block text-right text-xs font-semibold text-bordo underline">{meta ? "Editar meta" : "Definir meta"}</Link> : null}
        </section>
      ) : null}
        <div className="min-w-0 rounded-[22px] bg-citacao-suave p-3 text-citacao-tinta sm:p-4">
          <p className="text-sm">Mês mais forte</p>
          <p className="break-words font-revista text-[24px] leading-tight">{n.maisForte ? maiuscula(n.maisForte.mes) : "—"}</p>
          {n.maisForte ? <p className="text-sm">{plural(n.maisForte.livros, "livro", "livros")}</p> : null}
        </div>
      {destaques.length ? (
        <section className="rounded-[22px] border border-linha bg-creme-quente p-4">
          <h3 className="font-semibold text-ameixa">Melhor avaliação do ano <span className="text-sm text-bordo">· {nota1(melhorNota)} de 5</span></h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {destaques.map((livro) => (
              <li key={livro.id} className="min-w-0">
                <Link href={`/livro/${livro.id}`} className="flex items-center gap-3 hover:underline">
                  {livro.capa ? <CapaLivro titulo={livro.titulo} capa={livro.capa} cor={corDoLivro(livro.id)} className="w-10 flex-none" /> : null}
                  <span className="min-w-0 break-words text-sm font-semibold text-ameixa">{livro.titulo}<span className="block text-xs font-normal text-tinta-suave">{livro.autor}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <p className="text-xs text-tinta-suave">Nota média {n.media === null ? "—" : nota1(n.media)} · {n.paginasPorLivro ? numero(n.paginasPorLivro) : "—"} páginas por livro</p>
    </div>
  );
}

// ───────── mês em revista ─────────

function JournalDoMes({ chave }: { chave: string }) {
  const { edicao, estado } = useEdicao(chave);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[22px] bg-diario-suave px-4 py-3 text-diario-tinta">
      <div className="min-w-0">
        <h3 className="font-semibold">{maiuscula(edicao.nome)} em revista{estado === "previa" ? " · prévia" : ""}</h3>
        <p className="text-sm">{linhaDaCapa(edicao)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 text-sm">
        <Link href="/journal" className="inline-flex min-h-10 items-center hover:underline">Edições</Link>
        <Link href={`/journal/${chave}`} className="inline-flex min-h-10 items-center font-semibold hover:underline">Abrir →</Link>
      </div>
    </div>
  );
}

function WrappedClassico({ livros, ano }: { livros: LivroSalvo[]; ano: number }) {
  // aparece do penúltimo dia do mês até o dia 5 do seguinte (ver mesDoReview)
  const aberto = mesDoReview();
  if (!aberto || aberto.ano !== ano) return null;
  const chave = `${aberto.ano}-${String(aberto.mes + 1).padStart(2, "0")}`;
  const doMes = livros
    .filter((l) => l.status === "lido" && l.lidoEm?.startsWith(chave))
    .sort(
      (a, b) =>
        (b.nota ?? 0) - (a.nota ?? 0) ||
        (b.lidoEm ?? "").localeCompare(a.lidoEm ?? ""),
    );
  const paginas = doMes.reduce((t, l) => t + (l.paginas ?? 0), 0);
  const nome = MESES[aberto.mes];
  // as capas empilhadas: o favorito na frente
  const capas = doMes.slice(0, 3).reverse();
  return (
    <article className="inverso relative overflow-hidden rounded-[14px] bg-bordo text-creme lg:rounded-[10px]">
      <div className="flex items-center gap-5 px-5 py-5 lg:px-7 lg:py-6">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold tracking-[.18em] text-creme uppercase">
            wrapped clássico do mês
          </p>
          <p className="mt-0.5 font-maquina text-[10px] tracking-[.1em] text-rosa-claro uppercase">
            vol. {aberto.mes + 1} / {aberto.ano}
          </p>
          <h3 className="mt-3 font-display text-[30px] leading-[1.02] font-semibold lg:font-revista lg:text-[40px] lg:font-normal">
            {maiuscula(nome)}
            <br />
            em revista.
          </h3>
          <p className="mt-2 text-[13px] leading-snug text-rosa-claro">
            {doMes.length ? (
              <>
                {plural(doMes.length, "história", "histórias")}
                {paginas ? `. ${numero(paginas)} páginas.` : "."}
                <br />
                um mês inteiro de descobertas.
              </>
            ) : (
              `nenhum livro terminado em ${nome} ainda — termine um e ele vira capa.`
            )}
          </p>
          {doMes.length ? (
            <Link
              href={`/story?tipo=mes&mes=${chave}`}
              className="mt-4 inline-flex min-h-10 items-center text-[11px] font-bold tracking-[.14em] text-creme uppercase hover:underline"
            >
              ver o wrapped →
            </Link>
          ) : null}
        </div>
        {capas.length ? (
          <div aria-hidden className="relative h-[132px] w-[110px] flex-none lg:h-[168px] lg:w-[150px]">
            {capas.map((l, i) => {
              const frente = i === capas.length - 1;
              return (
                <div
                  key={`${l.id}-${i}`}
                  className="absolute bottom-0"
                  style={{
                    left: `${(capas.length - 1 - i) * -14 + 26}%`,
                    transform: `rotate(${frente ? 3 : -6 + i * 4}deg)`,
                    zIndex: i,
                  }}
                >
                  {capaDe(
                    l,
                    `${frente ? "w-[78px] lg:w-[104px]" : "w-[66px] lg:w-[88px]"} shadow-[0_14px_24px_-12px_rgba(0,0,0,.55)] [&>span:last-child]:hidden`,
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function MesEmRevista({ ano }: { livros?: LivroSalvo[]; ano: number }) {
  // aparece do penúltimo dia do mês até o dia 5 do seguinte (ver edicaoEmDestaque)
  const chave = edicaoEmDestaque();
  if (chave && Number(chave.slice(0, 4)) === ano) return <JournalDoMes chave={chave} />;
  // a próxima edição abre no penúltimo dia do mês
  const hoje = new Date();
  const abre = new Date(hoje.getFullYear(), hoje.getMonth() + 1, -1);
  const faltam = Math.max(0, Math.ceil((+abre - +new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) / 864e5));
  const mes = hoje.toLocaleDateString("pt-BR", { month: "long" });
  return (
    <Link href="/journal" className="flex flex-wrap items-center justify-between gap-2 rounded-[22px] bg-diario-suave px-4 py-3 text-diario-tinta">
      <span>
        <span className="block font-semibold">Revista mensal</span>
        <span className="block text-sm">{faltam ? `A edição de ${mes} abre em ${faltam} ${faltam === 1 ? "dia" : "dias"}` : `A edição de ${mes} abre hoje`}</span>
      </span>
      <span className="text-sm font-semibold">Ver edições →</span>
    </Link>
  );
}

// ───────── dias entre páginas ─────────

// ───────── o ritmo ─────────

function LivroEmLinha({ livro, detalhe, tags = [] }: { livro: LivroSalvo; detalhe?: string; tags?: string[] }) {
  return (
    <Link href={`/livro/${livro.id}`} className="group flex min-w-0 items-center gap-2.5 rounded-xl py-1 text-ameixa">
      <span className="w-9 shrink-0">{capaDe(livro, "w-full !rounded-md !shadow-none")}</span>
      <span className="min-w-0 flex-1">
        <span className="block break-words font-revista text-base leading-tight group-hover:underline">{livro.titulo}</span>
        <span className="block break-words text-xs text-tinta-suave">{livro.autor}</span>
        {tags.length ? <span className="mt-1 block break-words text-xs text-descoberta-tinta">{tags.join(" · ")}</span> : null}
      </span>
      {detalhe ? <span className="shrink-0 text-xs font-semibold tabular-nums text-bordo">{detalhe}</span> : null}
    </Link>
  );
}

function IndiceDosMeses({ n }: { n: Numeros }) {
  const meses = useMemo(() => mesesDoAno(n.lidos), [n.lidos]);
  const [selecionado, setSelecionado] = useState<number | null>(null);
  const maximo = Math.max(1, ...meses.map((mes) => mes.total));
  const mesAberto = selecionado === null ? null : meses.find((mes) => mes.indice === selecionado);
  return (
    <section className="rounded-[24px] bg-descoberta-suave p-4 sm:p-5">
      <h3 className="font-revista text-2xl text-ameixa">Leituras por mês</h3>
      <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
        {MESES.map((nome, indice) => {
          const total = meses.find((mes) => mes.indice === indice)?.total ?? 0;
          const forte = total > 0 && total === maximo;
          return (
            <button key={nome} type="button" aria-expanded={selecionado === indice} aria-controls="livros-do-mes"
              onClick={() => setSelecionado(selecionado === indice ? null : indice)}
              className={`min-w-0 rounded-xl border p-2.5 text-left sm:p-3 ${selecionado === indice ? "border-bordo bg-diario-suave" : "border-transparent bg-creme-quente hover:border-descoberta"}`}>
              <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="text-sm font-semibold text-ameixa">{maiuscula(nome)}</span>
                <span className="text-xs tabular-nums text-tinta-suave">{plural(total, "livro", "livros")}</span>
              </span>
              <span className="mt-2 block h-1.5 rounded-full bg-linha" aria-hidden="true">
                <span className={`block h-full rounded-full ${forte ? "bg-bordo" : "bg-descoberta"}`} style={{ width: `${total / maximo * 100}%` }} />
              </span>
            </button>
          );
        })}
      </div>
      <div id="livros-do-mes" hidden={selecionado === null} className="mt-3 rounded-xl bg-creme-quente p-3 sm:p-4">
        {selecionado !== null ? <>
          <h4 className="font-semibold text-ameixa">{maiuscula(MESES[selecionado])}</h4>
          {mesAberto ? <ul className="mt-2 grid gap-x-5 gap-y-2 sm:grid-cols-2">
            {mesAberto.livros.map((livro, i) => <li key={`${livro.id}-${i}`} className="min-w-0">
              <LivroEmLinha livro={livro} detalhe={livro.nota ? `${nota1(livro.nota)} ★` : undefined} />
            </li>)}
          </ul> : <p className="mt-1 text-sm text-tinta-suave">Nenhum livro concluído neste mês.</p>}
        </> : null}
      </div>
    </section>
  );
}

const titulosDestaque: Record<Destaque["id"], string> = {
  amada: "Melhor nota",
  menos: "Menor nota",
  rapida: "Leitura mais rápida",
  longa: "Leitura mais longa",
};

function Marcaram({ lidos }: { lidos: LivroSalvo[] }) {
  const destaques = destaquesDoAno(lidos);
  return (
    <section className="rounded-[24px] bg-diario-suave p-4 sm:p-5">
      <h3 className="font-revista text-2xl text-ameixa">Destaques de leitura</h3>
      {destaques.length ? (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {destaques.map((d) => (
            <li key={d.id} className="min-w-0 rounded-2xl bg-creme-quente p-3">
              <h4 className="mb-1 text-sm font-semibold text-diario-tinta">{titulosDestaque[d.id]}</h4>
              <ul className="space-y-1">
                {[...new Map(d.livros.map((l) => [l.id, l])).values()].map((l) => (
                  <li key={l.id}><LivroEmLinha livro={l} detalhe={d.valor} /></li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-tinta-suave">Adicione notas ou datas de leitura para ver os destaques.</p>}
    </section>
  );
}


// ───────── seu jeito de ler ─────────

function Icone({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg
      aria-hidden
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {d.split(" M").map((p, i) => (
        <path key={i} d={i ? `M${p}` : p} />
      ))}
    </svg>
  );
}

const ICONE_GLOBO =
  "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z M3 12h18 M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9 M12 3c-2.5 2.6-3.8 5.6-3.8 9s1.3 6.4 3.8 9";
const ICONE_RELOGIO = "M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16z M12 8v4l2.5 2";

function Formatos({ n }: { n: Numeros }) {
  const f = formatosComParte(n);
  if (!f.marcados)
    return (
      <p className="font-accent text-sm italic text-cinza">
        marque na página de cada livro se foi físico, e-book ou audiolivro — e
        descubra de que time você é.
      </p>
    );
  return (
    <div>
      <ul className="grid grid-cols-3 divide-x divide-linha lg:divide-fio">
        {f.lista.map((x) => (
          <li key={x.id} className="px-3 first:pl-0 last:pr-0 sm:px-5">
            <span className="flex items-center gap-1.5 text-[13px] text-tinta-suave">
              <Icone d={x.icone} className="!size-4 flex-none text-rosa-antigo" />
              {maiuscula(x.curto)}
            </span>
            <p className="mt-2 flex items-baseline gap-1.5">
              <b className="font-display text-[30px] leading-none font-semibold text-ameixa tabular-nums lg:font-revista lg:text-[36px] lg:font-normal">
                {x.qtd ? Math.round(x.parte * 100) : "—"}
              </b>
              {x.qtd ? <span className="text-[14px] text-cinza">%</span> : null}
            </p>
            <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-linha/60">
              <span className="block h-full rounded-full" style={{ width: `${x.parte * 100}%`, background: corDoFormato[x.id] }} />
            </div>
            <p className="mt-2 text-[12px] leading-snug text-cinza">
              {x.qtd ? (
                <>
                  {plural(x.qtd, "livro", "livros")}
                  {x.paginas ? (
                    <>
                      <br />
                      {numero(x.paginas)} págs.
                      {!x.paginasConhecidas && x.comPaginas ? (
                        <span className="text-[11px]"> (de {plural(x.comPaginas, "livro", "livros")})</span>
                      ) : null}
                    </>
                  ) : null}
                  {x.media !== null ? (
                    <>
                      <br />
                      {nota1(x.media)} ★
                    </>
                  ) : null}
                  {x.id === "audio" && x.paginas ? (
                    <>
                      <br />≈ {numero(horasEstimadas(x.paginas))} h de audição*
                    </>
                  ) : null}
                </>
              ) : (
                "nenhum este ano"
              )}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[11px] text-cinza">
        {f.lista.some((x) => x.id === "audio" && x.qtd) ? "* estimativa pelas páginas. " : ""}
        {f.semFormato ? `${plural(f.semFormato, "livro ficou", "livros ficaram")} sem formato marcado.` : ""}
      </p>
    </div>
  );
}

const corDoFormato: Record<string, string> = {
  fisico: "var(--color-ameixa)",
  ebook: "var(--color-rosa-antigo)",
  audio: "var(--color-oliva)",
};

/** cores dos países mais lidos (as mesmas no mapa e na legenda); o resto vai em "outros" */
const CORES_PAISES = [
  "var(--color-ameixa)",
  "color-mix(in srgb, var(--color-bordo) 60%, #c8796a)",
  "color-mix(in srgb, var(--color-oliva) 55%, var(--color-creme))",
  "var(--color-oliva)",
];
const COR_OUTROS = "color-mix(in srgb, var(--color-rosa-antigo) 60%, var(--color-creme))";

/** países e gênero declarado de quem escreveu (Wikidata), buscados uma vez para a seção toda */
function useAutorias(lidos: LivroSalvo[]) {
  const nomes = [...new Set(lidos.flatMap((l) => [l.autor, ...autoresDoLivro(l.autor)]))]
    .sort()
    .join("|");
  const [paises, setPaises] = useState<Record<string, Pais | null> | null>(null);
  const [generos, setGeneros] = useState<Record<string, GeneroAutoria | null> | null>(null);
  useEffect(() => {
    let vivo = true;
    setPaises(null);
    setGeneros(null);
    const lista = nomes ? nomes.split("|") : [];
    paisesDasAutoras(lista)
      .then((c) => vivo && setPaises({ ...c }))
      .catch(() => vivo && setPaises({}))
      // depois dos países (para não disparar pedidos demais de uma vez)
      .then(() => generosDasAutoras(lista))
      .then((g) => vivo && g && setGeneros({ ...g }))
      .catch(() => vivo && setGeneros({}));
    return () => {
      vivo = false;
    };
  }, [nomes]);
  return { paises, generos };
}

function Mundo({
  lidos,
  paises,
}: {
  lidos: LivroSalvo[];
  paises: Record<string, Pais | null> | null;
}) {
  const [todos, setTodos] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const conta = new Map<string, { pais: Pais; qtd: number; livros: LivroSalvo[] }>();
  for (const l of lidos) {
    const p = paises?.[l.autor.toLowerCase()];
    if (!p) continue;
    const x = conta.get(p.nome) ?? { pais: p, qtd: 0, livros: [] };
    x.qtd++;
    x.livros.push(l);
    conta.set(p.nome, x);
  }
  const alternar = (nome: string) => setAberto((a) => (a === nome ? null : nome));
  const lista = [...conta.values()].sort((a, b) => b.qtd - a.qtd);
  const total = lista.reduce((t, x) => t + x.qtd, 0);
  const principais = lista.slice(0, CORES_PAISES.length);
  const outros = lista.slice(CORES_PAISES.length);
  const corDe = new Map(principais.map((x, i) => [x.pais.nome, CORES_PAISES[i]]));
  const pct = (q: number) => `${Math.round((q / total) * 100)}%`;
  const legenda = [
    ...principais.map((x) => ({ nome: x.pais.nome, qtd: x.qtd, cor: corDe.get(x.pais.nome)! })),
    ...(outros.length
      ? [{ nome: "outros", qtd: outros.reduce((t, x) => t + x.qtd, 0), cor: COR_OUTROS }]
      : []),
  ];
  return (
    <div className="rounded-[16px] border border-linha px-4 py-4 lg:rounded-[12px] lg:border-fio lg:px-5">
      <h4 className="flex items-center gap-2 font-display text-[17px] font-semibold text-ameixa lg:font-revista lg:font-normal">
        <Icone d={ICONE_GLOBO} className="text-ameixa" />
        de onde vieram suas histórias
      </h4>
      {paises === null ? (
        <div aria-hidden className="mt-3 aspect-[790/460] animate-pulse rounded-[8px] bg-linha/50" />
      ) : !lista.length ? (
        <p className="py-6 text-center font-accent text-sm italic text-cinza">
          ainda não achamos de onde são as autoras desses livros.
        </p>
      ) : (
        <div className="mt-2 grid items-center gap-4 sm:grid-cols-[1fr_auto]">
          <MapaPaises
            lista={lista}
            semMoldura
            corDoPais={(p) => corDe.get(p.nome) ?? COR_OUTROS}
            selecionado={aberto}
            onSelecionar={(p) => alternar(p.nome)}
          />
          <ul className="grid min-w-[170px] gap-1 text-[13px]">
            {legenda.map((x) => {
              const ehOutros = x.nome === "outros";
              const ativo = ehOutros ? todos : aberto === x.nome;
              return (
                <li key={x.nome}>
                  <button
                    type="button"
                    aria-pressed={ativo}
                    onClick={() => (ehOutros ? setTodos((v) => !v) : alternar(x.nome))}
                    className={`flex w-full items-center gap-2.5 rounded-[6px] px-2 py-1 text-left hover:bg-linha/40 ${ativo ? "bg-linha/50" : ""}`}
                  >
                    <span aria-hidden className="size-2.5 flex-none rounded-full" style={{ background: x.cor }} />
                    <span className="min-w-0 flex-1 truncate text-ameixa">{maiuscula(x.nome)}</span>
                    <span className="text-tinta-suave tabular-nums">{pct(x.qtd)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {aberto && conta.get(aberto) ? (
        <LivrosDoPais
          nome={aberto}
          codigo={conta.get(aberto)!.pais.codigo}
          livros={conta.get(aberto)!.livros}
          onFechar={() => setAberto(null)}
        />
      ) : null}
      {lista.length && !aberto ? (
        <p className="mt-1 text-[11px] text-cinza">toque num país do mapa ou da legenda para ver os livros.</p>
      ) : null}
      {lista.length > legenda.length - (outros.length ? 1 : 0) ? (
        <div className="mt-3 border-t border-linha pt-3 lg:border-fio">
          <button
            type="button"
            aria-expanded={todos}
            onClick={() => setTodos((v) => !v)}
            className="text-[12px] font-semibold text-bordo hover:underline"
          >
            {todos ? "esconder a lista" : `ver todos os ${lista.length} países`}
          </button>
          {todos ? (
            <ol className="mt-3 grid gap-x-8 gap-y-1.5 text-[13px] sm:grid-cols-2">
              {lista.map(({ pais, qtd }, i) => (
                <li key={pais.nome}>
                  <button
                    type="button"
                    aria-pressed={aberto === pais.nome}
                    onClick={() => alternar(pais.nome)}
                    className={`flex w-full items-baseline gap-2.5 rounded-[6px] px-1 py-0.5 text-left hover:bg-linha/40 ${aberto === pais.nome ? "bg-linha/50" : ""}`}
                  >
                    <span className="w-5 text-[11px] text-cinza tabular-nums">{i + 1}</span>
                    <span aria-hidden>{bandeira(pais.codigo)}</span>
                    <span className="min-w-0 flex-1 truncate text-ameixa">{pais.nome}</span>
                    <span className="text-cinza tabular-nums">
                      {plural(qtd, "livro", "livros")} · {pct(qtd)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : null}
      {lista.length ? (
        <p className="mt-2 text-[10px] text-cinza">
          {plural(lista.length, "país", "países")} · pela nacionalidade das autoras · fonte: Wikidata
        </p>
      ) : null}
    </div>
  );
}

function LivrosDoPais({
  nome,
  codigo,
  livros,
  onFechar,
}: {
  nome: string;
  codigo?: string;
  livros: LivroSalvo[];
  onFechar: () => void;
}) {
  return (
    <div className="mt-4 border-t border-linha pt-3 lg:border-fio" aria-live="polite">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[14px] font-semibold text-ameixa">
          <span aria-hidden className="mr-1.5">{bandeira(codigo)}</span>
          {nome} <span className="font-normal text-cinza">· {plural(livros.length, "livro", "livros")}</span>
        </p>
        <button type="button" onClick={onFechar} className="text-[12px] font-semibold text-bordo hover:underline">
          fechar
        </button>
      </div>
      <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-3">
        {livros.map((l, i) => (
          <li key={`${l.id}-${i}`}>
            <Link href={`/livro/${l.id}`} className="group block">
              {capaDe(l, "w-full")}
              <span className="mt-1.5 line-clamp-2 text-[12px] leading-tight font-semibold text-ameixa group-hover:text-bordo">
                {l.titulo}
              </span>
              <span className="block truncate text-[11px] text-cinza">{l.autor}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ───────── o que você mais leu (gêneros) ─────────

function LinhaGenero({ g, maior }: { g: GeneroDoAno; maior: number }) {
  const percentual = g.qtd / maior * 100;
  return (
    <li>
      <details className="rounded-xl bg-creme-quente px-3 py-2">
        <summary className="cursor-pointer list-none rounded-lg text-ameixa [&::-webkit-details-marker]:hidden">
          <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="min-w-0 break-words text-sm font-semibold">{maiuscula(g.nome)}</span>
            <span className="text-xs tabular-nums text-tinta-suave">{plural(g.qtd, "livro", "livros")}</span>
          </span>
          <span aria-hidden="true" className="mt-2 block h-1.5 rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${percentual}%` }} /></span>
        </summary>
        <ul className="mt-2 space-y-1 border-t border-linha pt-2">
          {g.livros.map((l, i) => (
            <li key={`${l.id}-${i}`}><LivroEmLinha livro={l} detalhe={l.nota ? `${nota1(l.nota)} ★` : undefined} /></li>
          ))}
        </ul>
      </details>
    </li>
  );
}

function OQueMaisLeu({ lidos, generoDe }: {
  lidos: LivroSalvo[];
  generoDe: (l: LivroSalvo) => string[];
}) {
  const [todos, setTodos] = useState(false);
  const { lista, semGenero, comGenero } = generosDoAno(lidos, generoDe);
  const maior = lista[0]?.qtd ?? 1;
  return (
    <div className="rounded-[24px] bg-descoberta-suave p-4 sm:p-5">
      <h4 className="font-revista text-2xl text-ameixa">
        Gêneros mais lidos
      </h4>
      <p className="mt-0.5 text-[12px] text-cinza">Toque em um gênero para ver os livros.</p>
      {!comGenero ? (
        <p className="mt-4 font-accent text-sm italic text-cinza">
          As leituras deste ano ainda não têm gêneros cadastrados.
        </p>
      ) : (
        <>
          <ul className="mt-3 space-y-2">
            {(todos ? lista : lista.slice(0, 4)).map((g) => (
              <LinhaGenero key={g.nome} g={g} maior={maior} />
            ))}
          </ul>
          {lista.length > 4 ? (
            <button
              type="button"
              aria-expanded={todos}
              onClick={() => setTodos((v) => !v)}
              className="mt-1 text-[12px] font-semibold text-bordo hover:underline"
            >
              {todos ? "mostrar menos" : `ver todos os gêneros (${lista.length})`}
            </button>
          ) : null}
          {semGenero ? (
            <p className="mt-2 text-[11px] text-cinza">
              {plural(semGenero, "livro está", "livros estão")} sem gênero e não entra
              {semGenero === 1 ? "" : "m"} na conta.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

// ───────── seu retrato literário (abertura) ─────────

const nomeFormato: Record<string, string> = {
  fisico: "livros físicos",
  ebook: "e-books",
  audio: "audiolivros",
};

/**
 * O retrato: um título e um parágrafo montados só com o que os dados
 * sustentam (países, gênero principal, autoria e formato), e quatro números.
 */
function Retrato({
  n,
  paises,
  generos,
  generoDe,
}: {
  generoDe: (l: LivroSalvo) => string[];
  n: Numeros;
  paises: Record<string, Pais | null> | null;
  generos: Record<string, GeneroAutoria | null> | null;
}) {
  const lidos = n.lidos;
  const nPaises = paises
    ? new Set(lidos.map((l) => paises[l.autor.toLowerCase()]?.nome).filter(Boolean)).size
    : null;
  const { lista } = generosDoAno(lidos, generoDe);
  const principal = lista[0] && (lista.length === 1 || lista[0].qtd > lista[1].qtd) ? lista[0] : null;
  const f = formatosComParte(n);
  const formatoTop = [...f.lista].sort((a, b) => b.qtd - a.qtd)[0];
  const formatoPrincipal =
    f.marcados && formatoTop.qtd && f.lista.filter((x) => x.qtd === formatoTop.qtd).length === 1
      ? formatoTop
      : null;
  const autoria = generos ? diversidadeDeAutoria(lidos, (a) => generos[a.toLowerCase()]) : null;
  const feminina = autoria?.find((x) => x.categoria === "feminina");
  const conhecidas = autoria ? autoria.filter((x) => x.categoria !== "desconhecida").reduce((t, x) => t + x.qtd, 0) : 0;

  const titulo =
    nPaises !== null && nPaises >= 5
      ? "Uma leitora de muitos mundos"
      : principal && principal.parte >= 0.4
        ? `Uma leitora de ${principal.nome}`
        : lista.length >= 4
          ? "Uma leitora de muitos gêneros"
          : `Seu ano em ${plural(n.total, "livro", "livros")}`;
  const partes = [
    nPaises ? `suas leituras atravessaram ${plural(nPaises, "país", "países")}` : null,
    principal ? `com preferência por ${principal.nome}` : null,
    feminina && conhecidas && feminina.qtd ? `${Math.round(feminina.parte * 100)}% de autoria feminina` : null,
    formatoPrincipal ? `predominância de ${nomeFormato[formatoPrincipal.id]}` : null,
  ].filter((x): x is string => !!x);
  const frase = partes.length
    ? maiuscula(
        partes.length > 1
          ? `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}.`
          : `${partes[0]}.`,
      )
    : null;

  const indicadores = [
    { v: feminina && conhecidas ? `${Math.round(feminina.parte * 100)}%` : "—", r: "autoria feminina" },
    { v: nPaises === null ? "…" : nPaises ? String(nPaises) : "—", r: nPaises === 1 ? "país" : "países" },
    { v: principal ? maiuscula(principal.nome) : "—", r: "gênero mais lido" },
    { v: formatoPrincipal ? maiuscula(formatoPrincipal.curto) : "—", r: "formato principal" },
  ];
  return (
    <section
      aria-label="seu retrato literário"
      className="rounded-[24px] bg-[color-mix(in_srgb,var(--color-oliva)_16%,var(--color-creme))] px-5 py-5 lg:px-7 lg:py-6"
    >
      <p className="text-[10px] font-semibold tracking-[.16em] text-ameixa/70 uppercase">
        seu retrato literário / {n.ano}
      </p>
      <h3 className="mt-2 font-display text-[26px] leading-tight font-semibold text-ameixa lg:font-revista lg:text-[34px] lg:font-normal">
        {titulo}
      </h3>
      {frase ? <p className="mt-2 max-w-[70ch] text-[14px] leading-[1.6] text-tinta-suave">{frase}</p> : null}
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {indicadores.map((x) => (
          <div key={x.r} className="flex min-w-0 flex-col-reverse justify-end gap-1">
            <dt className="text-[11px] text-cinza">{x.r}</dt>
            <dd className="truncate font-display text-[24px] leading-none font-semibold text-ameixa lg:font-revista lg:text-[28px] lg:font-normal">
              {x.v}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// ───────── quem escreveu suas leituras ─────────

const pct0 = (p: number) => `${Math.round(p * 100)}%`;

const COR_AUTORIA: Record<CategoriaAutoria, string> = {
  feminina: "var(--color-bordo)",
  masculina: "color-mix(in srgb, var(--color-oliva) 60%, var(--color-creme))",
  "nao-binaria": "var(--color-ouro)",
  outra: "var(--color-rosa-antigo)",
  mista: "color-mix(in srgb, var(--color-rosa-antigo) 55%, var(--color-creme))",
  desconhecida: "var(--color-linha)",
};

function QuemEscreveu({
  lidos,
  generos,
}: {
  lidos: LivroSalvo[];
  generos: Record<string, GeneroAutoria | null> | null;
}) {
  const dados = generos
    ? diversidadeDeAutoria(lidos, (a) => generos[a.toLowerCase()])
    : null;
  return (
    <div>
      <h4 className="font-display text-[18px] font-semibold text-ameixa lg:font-revista lg:text-[20px] lg:font-normal">
        Quem escreveu suas leituras
      </h4>
      <p className="mt-0.5 text-[12px] text-cinza">pelo gênero declarado de quem escreveu cada livro.</p>
      {!dados ? (
        <div aria-hidden className="mt-4 h-[90px] animate-pulse rounded-[8px] bg-linha/50" />
      ) : (
        <>
          <div
            className="mt-4 flex h-[8px] overflow-hidden rounded-full bg-linha/60"
            role="img"
            aria-label={dados.map((d) => `${rotuloAutoria[d.categoria]}: ${pct0(d.parte)}`).join(", ")}
          >
            {dados
              .filter((d) => d.qtd)
              .map((d) => (
                <span key={d.categoria} style={{ width: `${d.parte * 100}%`, background: COR_AUTORIA[d.categoria] }} />
              ))}
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-y-4">
            {dados.map((d, i) => (
              <div
                key={d.categoria}
                className={`flex flex-col-reverse justify-end gap-1 ${i % 3 ? "border-l border-linha pl-3 lg:border-fio" : ""}`}
              >
                <dt className="text-[11px] leading-tight text-tinta-suave">
                  <span aria-hidden className="mr-1 inline-block size-2 rounded-full align-middle" style={{ background: COR_AUTORIA[d.categoria] }} />
                  {maiuscula(rotuloAutoria[d.categoria])}
                  <span className="block text-cinza">{plural(d.qtd, "livro", "livros")}</span>
                </dt>
                <dd className="font-display text-[26px] leading-none font-semibold text-ameixa tabular-nums lg:font-revista lg:text-[30px] lg:font-normal">
                  {d.qtd ? pct0(d.parte) : "—"}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[10px] text-cinza">
            fonte: Wikidata. sem dado declarado, o livro fica como “não informado” — nada é deduzido pelo nome.
          </p>
        </>
      )}
    </div>
  );
}

// ───────── nomes que voltam à sua estante ─────────

type FiltroAutoria = "todos" | GeneroAutoria;
const FILTROS: { id: FiltroAutoria; rotulo: string }[] = [
  { id: "todos", rotulo: "todos" },
  { id: "feminina", rotulo: "autoras" },
  { id: "masculina", rotulo: "autores" },
  { id: "nao-binaria", rotulo: "não binárias" },
];

function NomesQueVoltam({
  lidos,
  paises,
  generos,
}: {
  lidos: LivroSalvo[];
  paises: Record<string, Pais | null> | null;
  generos: Record<string, GeneroAutoria | null> | null;
}) {
  const ranking = rankingDeAutores(lidos);
  const [filtro, setFiltro] = useState<FiltroAutoria>("todos");
  const [todos, setTodos] = useState(false);
  const generoDe = (nome: string) => generos?.[nome.toLowerCase()] ?? null;
  // só mostra os filtros que têm alguém
  const filtros = FILTROS.filter(
    (f) => f.id === "todos" || ranking.some((a) => generoDe(a.nome) === f.id),
  );
  const lista = ranking.filter((a) => filtro === "todos" || generoDe(a.nome) === filtro);
  const visiveis = todos ? lista : lista.slice(0, 3);
  if (!ranking.length) return null;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h4 className="font-display text-[18px] font-semibold text-ameixa lg:font-revista lg:text-[20px] lg:font-normal">
            nomes que voltam à sua estante
          </h4>
          <p className="mt-0.5 text-[12px] text-cinza">autoras e autores que você mais leu neste ano.</p>
        </div>
        {filtros.length > 1 ? (
          <div role="radiogroup" aria-label="filtrar autoria" className="flex gap-1">
            {filtros.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={filtro === f.id}
                onClick={() => {
                  setFiltro(f.id);
                  setTodos(false);
                }}
                className={`h-8 rounded-pill px-3.5 text-[12px] font-semibold ${filtro === f.id ? "bg-bordo text-creme" : "border border-bege text-ameixa hover:border-bordo"}`}
              >
                {f.rotulo}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <ol className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {visiveis.map((a) => {
          const pais = paises?.[a.nome.toLowerCase()];
          const posicao = lista.indexOf(a) + 1;
          return (
            <li key={a.nome} className="flex items-center gap-3 border-t border-linha py-3 lg:border-fio">
              <span className="w-7 flex-none font-display text-[22px] leading-none text-cinza tabular-nums lg:font-revista">
                {String(posicao).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <Link
                  href={linkDaAutoria(a.nome)}
                  className="block truncate text-[14px] font-semibold text-ameixa hover:text-bordo"
                >
                  {a.nome}
                </Link>
                <span className="block truncate text-[11px] text-cinza">
                  {[
                    pais ? pais.nome : null,
                    plural(a.qtd, "livro", "livros"),
                    a.media !== null ? `${nota1(a.media)} ★` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="flex flex-none -space-x-2.5">
                {a.livros.slice(0, 3).map((l, i) => (
                  <Link key={`${l.id}-${i}`} href={`/livro/${l.id}`} title={l.titulo} className="w-[26px]">
                    {capaDe(l, "w-full !rounded-[3px] ring-2 ring-creme [&>span:last-child]:hidden")}
                    <span className="sr-only">{l.titulo}</span>
                  </Link>
                ))}
                {a.livros.length > 3 ? (
                  <span className="flex aspect-[2/3] w-[26px] items-center justify-center rounded-[3px] bg-rosa-fundo text-[10px] font-semibold text-bordo ring-2 ring-creme">
                    +{a.livros.length - 3}
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      {!visiveis.length ? (
        <p className="mt-3 font-accent text-sm italic text-cinza">ninguém com esse filtro neste ano.</p>
      ) : null}
      {lista.length > 3 ? (
        <button
          type="button"
          onClick={() => setTodos((v) => !v)}
          aria-expanded={todos}
          className="mt-2 text-[12px] font-semibold text-bordo hover:underline"
        >
          {todos ? "mostrar só os 3 primeiros" : `ver o ranking completo (${lista.length})`}
        </button>
      ) : null}
    </div>
  );
}

function RetratoLiterario({ n }: { n: Numeros }) {
  const { paises, generos } = useAutorias(n.lidos);
  const classificacaoDe = useClassificacoes(n.lidos, generoDoLivro);
  const generoDe = (livro: LivroSalvo) => classificacaoDe(livro).generos;
  return (
    <>
      <Retrato n={n} paises={paises} generos={generos} generoDe={generoDe} />
      <Secao titulo="Perfil de leitura">
        <div className="space-y-8 lg:space-y-10">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
            <OQueMaisLeu lidos={n.lidos} generoDe={generoDe} />
            <QuemEscreveu lidos={n.lidos} generos={generos} />
          </div>
          <div className="space-y-8 border-t border-linha pt-6 lg:border-fio">
            <Mundo lidos={n.lidos} paises={paises} />
            <div>
              <h4 className="mb-3 font-display text-[18px] font-semibold text-ameixa lg:font-revista lg:text-[20px] lg:font-normal">
                como você lê
              </h4>
              <Formatos n={n} />
            </div>
          </div>
          <div className="border-t border-linha pt-6 lg:border-fio">
            <NomesQueVoltam lidos={n.lidos} paises={paises} generos={generos} />
          </div>
        </div>
      </Secao>
    </>
  );
}

/**
 * A jornada do ano. Sem props, a sua; com `de`, a de outra pessoa (só o que a
 * estante pública dela mostra: nada de diário, desafios, calendário ou citações guardadas).
 */
function JornadaLegada({ de }: { de?: { livros: LivroSalvo[]; meta: number | null; nome: string } } = {}) {
  const meus = usePerfil((s) => s.livros);
  const minhaMeta = usePerfil((s) => s.meta);
  const livros = de ? de.livros : meus;
  const meta = de ? de.meta : minhaMeta;
  const alheia = !!de;
  const anoAtual = new Date().getFullYear();
  const anos = useMemo(() => anosComLeitura(livros), [livros]);
  const [ano, setAno] = useState(anoAtual);
  const n = useMemo(() => calcularNumeros(livros, meta, ano), [livros, meta, ano]);
  const atual = ano === anoAtual;
  const historico = useMemo(() => {
    const concluidas = leiturasConcluidas(livros);
    const totais = new Map<number, number>();
    let semData = 0;
    for (const leitura of concluidas) {
      const ano = leitura.lidoEm?.match(/^(\d{4})-/)?.[1];
      if (ano) totais.set(Number(ano), (totais.get(Number(ano)) ?? 0) + 1);
      else semData++;
    }
    return { total: concluidas.length, semData, porAno: [...totais].sort(([a], [b]) => b - a) };
  }, [livros]);
  const diasNoAno = useMemo(() => diasDeLeituraNoAno(livros, ano), [livros, ano]);

  const abas = ["Resumo", "Ritmo", "Leituras", "Perfil"] as const;
  const [aba, setAba] = useState<(typeof abas)[number]>("Resumo");
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!alheia && (url.searchParams.get("secao") === "leituras" || url.hash === "#desafios")) setAba("Leituras");
  }, [alheia]);

  return (
    <div className="space-y-5 pb-6">
      <Cabecalho anos={anos} ano={ano} onAno={setAno} dela={de?.nome} />
      <nav aria-label="Seções da Jornada" className="flex flex-wrap gap-2">
        {abas.map((item) => (
          <button type="button" key={item} aria-pressed={aba === item} onClick={() => setAba(item)}
            className={`min-h-10 rounded-full px-3.5 text-sm font-semibold sm:px-5 ${aba === item ? "bg-bordo text-creme" : "bg-creme-quente text-ameixa hover:bg-diario-suave"}`}>
            {item}
          </button>
        ))}
      </nav>
      <div className="space-y-4">
        {aba === "Resumo" ? <>
          <AnoEmNumeros n={n} atual={atual} dias={diasNoAno} alheia={alheia} />
          <div className={`grid gap-3 ${!alheia ? "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : ""}`}>
          <section className="rounded-[22px] bg-creme-quente p-4 text-ameixa ring-1 ring-linha">
            <h3 className="font-semibold">Todos os anos</h3>
            <p className="mt-1 font-revista text-[24px] leading-tight">{plural(historico.total, "leitura concluída", "leituras concluídas")}</p>
            {historico.porAno.length ? <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {historico.porAno.map(([anoHistorico, total]) => (
                <li key={anoHistorico}>
                  <button type="button" aria-pressed={anoHistorico === ano} onClick={() => setAno(anoHistorico)} className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-2 rounded-xl bg-diario-suave px-3 py-1 text-sm text-ameixa aria-pressed:font-semibold hover:underline">
                    <span>{anoHistorico}</span><span>{plural(total, "leitura", "leituras")}</span>
                  </button>
                </li>
              ))}
            </ul> : null}
            {historico.semData > 0 ? <p className="mt-2 text-xs">
              {plural(historico.semData, "leitura sem data", "leituras sem data")}.{" "}
              {!alheia ? <Link href="/estantes/lidos" className="font-semibold underline">Colocar datas</Link> : null}
            </p> : null}
          </section>
            {!alheia ? <MesEmRevista ano={ano} /> : null}
          </div>
          {!alheia ? <>
            <WrappedClassico livros={livros} ano={ano} />
            <EntradaCaderno ano={ano} />
          </> : null}

        </> : null}
        {aba === "Ritmo" ? <>
          {!alheia ? <CalendarioDeLeitura key={ano} livros={livros} anoSelecionado={ano} compacto /> : null}
          <IndiceDosMeses key={ano} n={n} />
        </> : null}
        {aba === "Leituras" ? <>
          {n.total ? <Marcaram lidos={n.lidos} /> : null}
          {atual && !alheia ? <DesafiosNaJornada /> : null}
          {atual && !alheia ? <PalavrasGuardadas /> : null}
        </> : null}
        {aba === "Perfil" && n.total ? <RetratoLiterario n={n} /> : null}
        {aba !== "Resumo" && !n.total ? <p className="rounded-2xl border border-linha p-4 text-sm text-tinta-suave">Nenhum livro concluído em {ano}.</p> : null}
      </div>
    </div>
  );
}

/** entrada do caderno de leitura: um caderninho fechado, discreto, que abre a experiência */
function EntradaCaderno({ ano }: { ano: number }) {
  return (
    <Link href={`/caderno?ano=${ano}`} className="group flex items-center gap-4 border-y border-linha py-3.5">
      <span aria-hidden className="relative h-[58px] w-[42px] flex-none rounded-[2px_5px_5px_2px] bg-[#692536] shadow-[3px_0_0_-1px_#EFE6D6,0_8px_14px_-8px_rgba(43,20,32,.55)] transition-transform group-hover:-rotate-3">
        <span className="absolute inset-y-0 left-0 w-[5px] rounded-l-[2px] bg-black/20" />
        <span className="absolute top-[30%] left-1/2 h-[14px] w-[26px] -translate-x-1/2 rounded-[1px] bg-[#F6F0E5]" />
        <span className="absolute -bottom-2 left-[68%] h-4 w-[5px] bg-[#ECAABB]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-revista text-[19px] leading-tight text-ameixa">Caderno de leitura</span>
        <span className="block text-[12px] text-cinza">Registro de leituras, resenhas, favoritos do mês e citações de {ano}</span>
      </span>
      <span className="text-[13px] font-semibold text-bordo group-hover:underline">Abrir</span>
    </Link>
  );
}

function DetalhesDaAutoria({n}:{n:Numeros}){const {paises,generos}=useAutorias(n.lidos);const classificacao=useClassificacoes(n.lidos,generoDoLivro);return <section className="space-y-4"><div className="rounded-2xl bg-descoberta-suave p-4 sm:p-5"><QuemEscreveu lidos={n.lidos} generos={generos}/></div><details className="border-t border-linha pt-3"><summary className="cursor-pointer text-sm font-semibold text-bordo">Explorar gêneros e autorias</summary><div className="mt-4 space-y-5"><NomesQueVoltam lidos={n.lidos} paises={paises} generos={generos}/><OQueMaisLeu lidos={n.lidos} generoDe={l=>classificacao(l).generos}/></div></details></section>}
export function JornadaNoPerfil({de,embutida=true}:{de?:{livros:LivroSalvo[];meta:number|null;nome:string};embutida?:boolean}={}){return de?<JornadaLegada de={de}/>:<JornadaConteudo embutida={embutida} extras={n=><><DetalhesDaAutoria key={n.ano} n={n}/><details className="mt-5 border-t border-linha pt-4"><summary className="cursor-pointer text-sm font-semibold text-bordo">Citações salvas</summary><PalavrasGuardadas/></details></>}/>;}
