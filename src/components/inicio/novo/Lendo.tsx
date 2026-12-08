"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CamposProgresso } from "@/components/CamposProgresso";
import { CapaLivro } from "@/components/CapaLivro";
import { PainelContextual } from "@/components/PainelContextual";
import { PerguntaTermino, type Termino } from "@/components/PerguntaTermino";
import { corDoLivro } from "@/lib/cores";
import { minhasLeiturasJuntas } from "@/lib/lerjunto";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { atualizarValor, percentualDoLivro, registroDoLivro, rotuloDoProgresso, salvarRegistro } from "@/lib/progresso-pessoal";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";

/* O que a pessoa está lendo: um cartão de cor forte por livro, com foco e registro à mão. */

const CORES = ["#75132c", "#35466c", "#404b37"];
const CREME = "#f6f0e5";
const MANTEIGA = "#f1dfa0";
const capaLisa = "[&>span:last-child]:hidden";

type Passo = "registrar" | "terminei" | null;

/** "em que página você parou?": número grande, de 10 em 10 ou arrastando; capítulos e áudio em "outro jeito" */
function Registrar({ l, aoFechar, aoTerminar }: { l: LivroSalvo; aoFechar: () => void; aoTerminar: () => void }) {
  const editar = usePerfil((s) => s.editarLivro);
  const [r, setR] = useState(() => registroDoLivro(l));
  const [simples, setSimples] = useState(r.unidade === "pagina" && r.total > 0);
  const andou = r.valor - (l.paginaAtual ?? 0);
  const fim = r.total > 0 && r.valor >= r.total;
  const passo = "size-14 flex-none rounded-full bg-papel text-[16px] font-semibold disabled:opacity-40";
  return (
    <PainelContextual titulo={simples ? "em que página você parou?" : "registrar leitura"} aoFechar={aoFechar}>
      <div className="mt-3 flex items-center gap-3">
        <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className={`w-12 ${capaLisa}`} />
        <p className="min-w-0 font-revista text-[21px] leading-tight">{l.titulo}</p>
      </div>
      {simples ? (
        <div className="pt-5">
          <div className="flex items-center justify-between gap-2">
            <button type="button" aria-label="menos 10 páginas" disabled={!r.valor} onClick={() => setR(atualizarValor(r, r.valor - 10))} className={passo}>−10</button>
            <div className="min-w-0 text-center">
              <input
                type="number"
                inputMode="numeric"
                aria-label="página"
                min={0}
                max={r.total}
                value={r.valor || ""}
                placeholder="0"
                onFocus={(e) => e.target.select()}
                onChange={(e) => setR(atualizarValor(r, Number(e.target.value)))}
                className="w-[170px] [appearance:textfield] rounded-xl bg-transparent text-center text-[60px]! leading-none font-medium tracking-[-.05em] text-bordo [&::-webkit-inner-spin-button]:appearance-none"
              />
              <p className="mt-1 text-[14px] text-cinza">de {r.total}</p>
            </div>
            <button type="button" aria-label="mais 10 páginas" disabled={fim} onClick={() => setR(atualizarValor(r, r.valor + 10))} className={passo}>+10</button>
          </div>
          <input type="range" aria-label="arraste até a página" min={0} max={r.total} value={r.valor} onChange={(e) => setR(atualizarValor(r, Number(e.target.value)))} className="mt-3 block h-11 w-full accent-bordo" />
          <p className="min-h-6 text-center text-[15px]">
            {andou > 0 ? `${andou} ${andou === 1 ? "página" : "páginas"} desde a última vez` : andou < 0 ? `voltando ${-andou} ${andou === -1 ? "página" : "páginas"}` : ""}
          </p>
        </div>
      ) : (
        <CamposProgresso livro={l} registro={r} onChange={setR} />
      )}
      <button
        type="button"
        onClick={() => {
          if (fim) return aoTerminar();
          salvarRegistro(editar, l, r);
          aoFechar();
        }}
        className="mt-3 h-[52px] w-full rounded-full bg-bordo text-[16px] font-semibold text-creme"
      >
        {fim ? "Terminei o livro" : "Guardar"}
      </button>
      <div className="mt-1 flex justify-between text-[14px] font-semibold text-bordo">
        {simples ? <button type="button" onClick={() => setSimples(false)} className="min-h-11">Capítulos ou áudio</button> : <span />}
        {fim ? null : <button type="button" onClick={aoTerminar} className="min-h-11">Já terminei</button>}
      </div>
    </PainelContextual>
  );
}

function usePassos(l: LivroSalvo) {
  const editar = usePerfil((s) => s.editarLivro);
  const [passo, setPasso] = useState<Passo>(null);
  const terminar = (t: Termino) => {
    const r = registroDoLivro(l);
    salvarRegistro(editar, l, r, t);
    setPasso(null);
  };
  const folha =
    passo === "registrar" ? (
      <Registrar l={l} aoFechar={() => setPasso(null)} aoTerminar={() => setPasso("terminei")} />
    ) : passo === "terminei" ? (
      <PerguntaTermino
        titulo={l.titulo}
        autor={l.autor}
        capa={l.capa}
        anterior={l}
        formatoInicial={registroDoLivro(l).unidade === "tempo" ? "audio" : l.formato}
        onCancelar={() => setPasso(null)}
        onConfirmar={terminar}
      />
    ) : null;
  return { registrar: () => setPasso("registrar"), folha };
}

function Barra({ p }: { p: number }) {
  return (
    <span role="progressbar" aria-label="progresso da leitura" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} className="block h-1.5 rounded-full bg-white/20">
      <span className="block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${p}%`, background: MANTEIGA }} />
    </span>
  );
}

/** o livro em destaque (no celular, um por cartão; no computador, o primeiro fica grande) */
function Cartao({ l, cor, junto, so }: { l: LivroSalvo; cor: string; junto?: { id: string; nomes: string }; so: boolean }) {
  const { registrar, folha } = usePassos(l);
  const p = percentualDoLivro(l);
  const longo = l.titulo.length > 34;
  return (
    <article
      className={`flex flex-none snap-center flex-col rounded-[28px] p-[18px] lg:h-[372px] lg:w-full lg:flex-row lg:gap-8 lg:p-[26px] ${so ? "w-full" : "w-[min(322px,86vw)] sm:w-[400px]"}`}
      style={{ background: cor, color: CREME }}
    >
      <div className="contents max-lg:flex max-lg:gap-[18px]">
        <Link href={`/livro/${l.id}`} aria-label={`abrir ${l.titulo}`} className="w-[116px] flex-none lg:w-auto">
          <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} carregarLogo className={`w-full lg:h-full lg:w-auto ${capaLisa}`} />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/livro/${l.id}`} className={`line-clamp-3 font-revista leading-[1.08] ${longo ? "text-[20px] lg:text-[32px]" : l.titulo.length > 16 ? "text-[23px] lg:text-[38px]" : "text-[28px] lg:text-[46px]"}`}>
              {l.titulo}
            </Link>
            <p className="mt-1.5 truncate text-[14px] lg:text-[16px]">{l.autor}</p>
            {junto ? <Link href={`/co-read/${junto.id}`} className="mt-1 block truncate text-[13px] font-semibold underline underline-offset-4">lendo com {junto.nomes}</Link> : null}
          </div>
          <div>
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-3">
              {p !== null ? <p className="text-[44px] leading-[.95] font-medium tracking-[-.05em] lg:text-[72px]" style={{ color: MANTEIGA }}>{p}%</p> : null}
              <p className="mt-1.5 text-[14px] first-letter:lowercase lg:text-[15px]">{rotuloDoProgresso(l)}</p>
            </div>
            <div className="hidden lg:block">
              <div className="mt-3.5">{p !== null ? <Barra p={p} /> : null}</div>
              <Acoes l={l} registrar={registrar} />
            </div>
          </div>
        </div>
      </div>
      <div className="lg:hidden">
        <div className="mt-[18px]">{p !== null ? <Barra p={p} /> : null}</div>
        <Acoes l={l} registrar={registrar} />
      </div>
      {folha}
    </article>
  );
}

function Acoes({ l, registrar }: { l: LivroSalvo; registrar: () => void }) {
  return (
    <div className="mt-[18px] flex gap-2.5 text-[15px] font-semibold lg:mt-[22px]">
      <Link href={`/foco?livro=${encodeURIComponent(l.id)}`} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full whitespace-nowrap" style={{ background: CREME, color: "#75132c" }}>
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z" /></svg>
        Iniciar foco
      </Link>
      <button type="button" onClick={registrar} aria-label={`registrar leitura de ${l.titulo}`} className="h-12 rounded-full border-[1.5px] border-white/45 px-5">
        Registrar
      </button>
    </div>
  );
}

/** no computador, os outros livros em andamento: a capa, o título e quanto falta; tocar abre o registro */
function Outro({ l, cor, alto }: { l: LivroSalvo; cor: string; alto: boolean }) {
  const { registrar, folha } = usePassos(l);
  const p = percentualDoLivro(l);
  return (
    <>
      <button type="button" onClick={registrar} aria-label={`registrar leitura de ${l.titulo}`} className={`flex min-h-0 w-full flex-1 text-left ${alto ? "flex-col justify-between rounded-[28px] p-6" : "items-center gap-3.5 rounded-[24px] p-3.5"}`} style={{ background: cor, color: CREME }}>
        <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className={`${alto ? "w-[142px]" : "w-[58px]"} ${capaLisa}`} />
        <span className="block w-full min-w-0">
          <span className={`line-clamp-2 font-revista leading-tight ${alto && l.titulo.length < 18 ? "text-[23px]" : "text-[17px]"}`}>{l.titulo}</span>
          {p !== null ? (
            <>
              <span className="mt-1 mb-2 block text-[15px]" style={{ color: MANTEIGA }}>{p}%</span>
              <Barra p={p} />
            </>
          ) : null}
        </span>
      </button>
      {folha}
    </>
  );
}

export function Lendo({ desktop }: { desktop: boolean }) {
  const livros = usePerfil((s) => s.livros);
  const eu = useMeuId();
  const juntas = useConsulta(() => minhasLeiturasJuntas().catch(() => []), []);
  const lendo = useMemo(
    () => livros.filter((l) => l.status === "lendo").sort((a, b) => (b.iniciadoEm ?? b.adicionadoEm ?? "").localeCompare(a.iniciadoEm ?? a.adicionadoEm ?? "")),
    [livros],
  );
  const junto = useMemo(() => {
    const m = new Map<string, { id: string; nomes: string }>();
    for (const j of juntas.dados ?? []) {
      if (j.encerrada_em || j.pessoas.find((p) => p.usuario_id === eu)?.estado === "convidada") continue;
      const outras = j.pessoas.filter((p) => p.usuario_id !== eu && p.estado !== "convidada");
      if (outras.length) m.set(j.livro.id, { id: j.id, nomes: outras.map((p) => nomeDe(p.pessoa)).join(", ") });
    }
    return m;
  }, [juntas.dados, eu]);

  if (!lendo.length)
    return (
      <section aria-label="lendo agora" data-tour="lendo" className="mx-4 rounded-[28px] p-6 lg:mx-0 lg:flex lg:h-[372px] lg:flex-col lg:justify-end lg:p-9" style={{ background: CORES[0], color: CREME }}>
        <h2 className="font-revista text-[28px] leading-[1.1] lg:text-[46px]">qual é o próximo livro?</h2>
        <p className="mt-2 text-[15px]">Comece uma leitura para acompanhar por aqui.</p>
        <Link href="/buscar" className="mt-5 inline-flex h-12 items-center self-start rounded-full px-6 text-[15px] font-semibold" style={{ background: CREME, color: CORES[0] }}>Escolher um livro</Link>
      </section>
    );

  if (desktop) {
    const outros = lendo.slice(1, 4);
    return (
      <section aria-label="lendo agora" data-tour="lendo" className={`grid h-[372px] gap-4 ${outros.length ? (outros.length === 1 ? "grid-cols-[minmax(0,1fr)_208px]" : "grid-cols-[minmax(0,1fr)_240px]") : ""}`}>
        <Cartao key={lendo[0].id} l={lendo[0]} cor={CORES[0]} junto={junto.get(lendo[0].id)} so />
        {outros.length ? <div className="flex min-h-0 flex-col gap-3">{outros.map((l, i) => <Outro key={l.id} l={l} cor={CORES[(i + 1) % 3]} alto={outros.length === 1} />)}</div> : null}
      </section>
    );
  }
  return (
    <section aria-label="lendo agora" data-tour="lendo" className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 [scrollbar-width:none]">
      {lendo.map((l, i) => <Cartao key={l.id} l={l} cor={CORES[i % 3]} junto={junto.get(l.id)} so={lendo.length === 1} />)}
    </section>
  );
}
