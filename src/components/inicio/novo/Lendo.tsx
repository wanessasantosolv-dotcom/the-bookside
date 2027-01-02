"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import Link from "next/link";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { RegistrarLeitura } from "@/components/leituras/FolhaDeRegistro";
import { CapaLivro } from "@/components/CapaLivro";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { PainelContextual } from "@/components/PainelContextual";
import { PerguntaTermino, type Termino } from "@/components/PerguntaTermino";
import { DestinoDaLeitura } from "@/components/leituras/DestinoDaLeitura";
import { temReleituraAberta } from "@/lib/leituras";
import { dadosDeVoltaAoQuero } from "@/lib/jornada-leitura";
import { corDoLivro } from "@/lib/cores";
import { coresVivas, useCores } from "@/lib/corDaCapa";
import { useModoEscuro } from "@/lib/modo-escuro";
import { minhasLeiturasJuntas } from "@/lib/lerjunto";
import { meusClubes } from "@/lib/clubes";
import { livroNaEstante } from "@/lib/identidade-livro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { percentualDoLivro, registroDoLivro, rotuloDoProgresso, salvarRegistro } from "@/lib/progresso-pessoal";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { chaveTitulo } from "@/lib/chave-titulo";

/* O que a pessoa está lendo: um cartão de cor forte por livro, com foco e registro à mão. */

const CORES = ["#75132c", "#35466c", "#4a5a32"];
const CREME = "#f6f0e5";
const MANTEIGA = "#f1dfa0";
const capaLisa = "[&>span:last-child]:hidden";
const capaLenta = (l: LivroSalvo) => chaveTitulo(l.titulo) === "torto arado" && chaveTitulo(l.autor) === "itamar vieira junior";

type Passo = "registrar" | "terminei" | "opcoes" | "pausado" | "abandonado" | "retirar" | "confirmar-remocao" | null;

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
      <RegistrarLeitura l={l} aoFechar={() => setPasso(null)} aoTerminar={() => setPasso("terminei")} />
    ) : passo === "terminei" ? (
      <PerguntaTermino
        titulo={tituloLimpo(l.titulo)}
        autor={l.autor}
        capa={l.capa}
        anterior={l}
        formatoInicial={registroDoLivro(l).unidade === "tempo" ? "audio" : l.formato}
        onCancelar={() => setPasso(null)}
        onConfirmar={terminar}
      />
    ) : passo === "retirar" ? (
      <PainelContextual titulo="tirar do lendo agora" aoFechar={() => setPasso("opcoes")}>
        <p className="mt-2 text-cinza">Como você quer deixar este livro?</p>
        <div className="mt-4 grid gap-3">
          {temReleituraAberta(l) ? <button type="button" className="rounded-xl border border-linha bg-creme-quente p-3 text-left" onClick={async () => { if (await confirmar("cancelar a releitura e restaurar a conclusão anterior?", { sim: "cancelar releitura", nao: "manter releitura" })) { usePerfil.getState().cancelarReleitura(l.id); setPasso(null); } }}><b className="block text-bordo">cancelar releitura</b><span className="text-xs text-cinza">Volte aos lidos sem apagar o histórico.</span></button> : null}
          <button type="button" className="rounded-xl border border-linha bg-creme-quente p-3 text-left" onClick={() => { const atual = livroNaEstante(usePerfil.getState().livros, l); if (atual) editar(atual, dadosDeVoltaAoQuero(atual) ?? { status: "quero" }); setPasso(null); }}><b className="block text-bordo">voltar para quero ler</b><span className="text-xs text-cinza">Guarde o livro para depois, mantendo registros existentes.</span></button>
          <button type="button" className="rounded-xl border border-linha bg-creme-quente p-3 text-left" onClick={() => setPasso("confirmar-remocao")}><b className="block text-bordo">remover da biblioteca</b><span className="text-xs text-cinza">Retire o registro pessoal, sem marcar como abandonado.</span></button>
        </div>
      </PainelContextual>
    ) : passo === "confirmar-remocao" ? (
      <PainelContextual titulo="remover da biblioteca?" aoFechar={() => setPasso("retirar")}>
        <p className="mt-3 text-cinza">O livro, seu progresso e o histórico pessoal serão removidos da biblioteca. Isso não cancela sua participação em leituras em grupo.</p>
        <footer><button type="button" onClick={() => setPasso("retirar")}>cancelar</button><button type="button" onClick={() => { const perfil = usePerfil.getState(); const atual = livroNaEstante(perfil.livros, l); if (atual) perfil.removerLivro(atual.id); setPasso(null); }}>remover livro</button></footer>
      </PainelContextual>
    ) : passo === "opcoes" ? (
      <PainelContextual titulo="sua leitura" aoFechar={() => setPasso(null)}>
        <div className="mt-3 grid gap-2">
          <button type="button" className="flex min-h-12 items-center gap-3 rounded-lg border border-linha bg-creme-quente px-3 py-2 text-left font-sans text-[15px] font-medium text-ameixa transition-colors hover:border-bordo focus-visible:outline-2 focus-visible:outline-bordo" onClick={() => setPasso("retirar")}><span className="grid size-8 shrink-0 place-items-center rounded-full bg-bordo/10 text-bordo"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14l-5-5 5-5M4 9h10a6 6 0 010 12h-2"/></svg></span><span className="min-w-0"><span className="block">tirar do lendo agora</span><span className="block text-[12px] font-normal text-cinza">Escolha o que fazer com o registro.</span></span></button>
          <button type="button" className="flex min-h-12 items-center gap-3 rounded-lg border border-linha bg-creme-quente px-3 py-2 text-left font-sans text-[15px] font-medium text-ameixa transition-colors hover:border-bordo focus-visible:outline-2 focus-visible:outline-bordo" onClick={() => setPasso("pausado")}><span className="grid size-8 shrink-0 place-items-center rounded-full bg-bordo/10 text-bordo"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5v14M15 5v14"/></svg></span><span>pausar leitura</span></button>
          <button type="button" className="flex min-h-12 items-center gap-3 rounded-lg border border-linha bg-creme-quente px-3 py-2 text-left font-sans text-[15px] font-medium text-ameixa transition-colors hover:border-bordo focus-visible:outline-2 focus-visible:outline-bordo" onClick={() => setPasso("abandonado")}><span className="grid size-8 shrink-0 place-items-center rounded-full bg-bordo/10 text-bordo"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg></span><span>abandonar leitura</span></button>
          <button type="button" className="flex min-h-12 items-center gap-3 rounded-lg border border-linha bg-creme-quente px-3 py-2 text-left font-sans text-[15px] font-medium text-ameixa transition-colors hover:border-bordo focus-visible:outline-2 focus-visible:outline-bordo" onClick={() => setPasso("terminei")}><span className="grid size-8 shrink-0 place-items-center rounded-full bg-bordo/10 text-bordo"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6"/></svg></span><span>finalizar leitura</span></button>
        </div>
      </PainelContextual>
    ) : passo === "pausado" || passo === "abandonado" ? (
      <DestinoDaLeitura livro={l} acao={passo === "pausado" ? "pausar leitura?" : "abandonar leitura?"} executar={async () => {}} aoFechar={() => setPasso("opcoes")} aoConcluir={() => setPasso(null)} />
    ) : null;
  return { registrar: () => setPasso("registrar"), opcoes: () => setPasso("opcoes"), folha };
}

/** um livro em andamento: cartão baixo, com a capa, um fio de progresso e as ações de compartilhar, foco e registro */
type ContextoLeitura = { href: string; nome: string };
/** sem as medidas grandes do computador: o cartão cabe na coluna do lado */
const semGrande = (classes: string) => classes.replace(/\blg:\S+/g, "");
function Cartao({ l, cor: reserva, junto, compacto = false }: { l: LivroSalvo; compacto?: boolean; /** quando a capa não tem uma cor viva, ou ainda não carregou */ cor: string; junto?: ContextoLeitura[] }) {
  const { registrar, opcoes, folha } = usePassos(l);
  const c = compacto ? semGrande : (classes: string) => classes;
  const daCapa = useCores(l.capa);
  // sem cor da capa, o fundo desfocado sai da cor de reserva: nenhum cartão fica liso
  const suave = !useModoEscuro();
  const vivas = useMemo(() => (daCapa ? coresVivas(daCapa, suave) : null) ?? coresVivas(reserva, suave), [daCapa, reserva, suave]);
  const claro = !!vivas?.claro;
  const realce = vivas?.tinta ?? MANTEIGA;
  const pilula = claro ? "bg-white/60 group-hover:bg-white/80 group-active:bg-white/90" : "bg-white/15 group-hover:bg-white/25 group-active:bg-white/30";
  const bruto = percentualDoLivro(l);
  const p = bruto !== null && Number.isFinite(bruto) ? Math.max(0, Math.min(100, Math.round(bruto))) : null;
  const rotulo = rotuloDoProgresso(l).replace(/^./, (c) => c.toLowerCase());
  return (
    <article className={c("flex w-full gap-4 rounded-3xl p-4 max-[380px]:gap-3 max-[380px]:p-3 lg:gap-[26px] lg:p-[26px]")} style={{ background: vivas?.fundo ?? reserva, color: claro ? realce : CREME }}>
      <Link href={`/livro/${l.id}`} aria-label={`abrir ${tituloLimpo(l.titulo)}`} className={c("w-[72px] flex-none self-start max-[380px]:w-14 lg:w-[138px]")}>
        <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} carregarLogo tentarDiretaEmParalelo={capaLenta(l)} className={`w-full ${capaLenta(l) ? "" : capaLisa}`} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-1"><Link href={`/livro/${l.id}`} className={c(`min-w-0 flex-1 line-clamp-2 font-revista leading-[1.15] ${l.titulo.length > 24 ? "text-[16px] lg:text-[28px]" : "text-[17px] lg:text-[34px]"}`)}>{tituloLimpo(l.titulo)}</Link><button type="button" onClick={opcoes} aria-label={`opções de leitura de ${tituloLimpo(l.titulo)}`} className="grid size-10 -mt-2 -mr-2 shrink-0 place-items-center rounded-full hover:bg-white/15"><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button></div>
        <p className={c("mt-2 truncate text-[13px] opacity-85 lg:text-[16px]")}>{l.autor}</p>
        {junto?.length ? <div className="mt-2 flex flex-wrap gap-2">{junto.map((c) => <Link key={c.href} href={c.href} className="max-w-full truncate rounded-full border border-current px-2 py-1 text-[11px] opacity-90">{c.nome}</Link>)}</div> : null}
        <div className={c("mt-auto pt-5 lg:pt-6")}>
          {p !== null ? (
            <span role="progressbar" aria-label="progresso da leitura" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} className="relative mx-[7px] block h-[3px] rounded-full" style={{ background: "color-mix(in srgb, currentColor 22%, transparent)" }}>
              <span className="block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${p}%`, background: realce }} />
              {/* a estrela marca onde a leitura está */}
              <span aria-hidden className="absolute top-1/2 -translate-1/2 transition-[left] duration-500 motion-reduce:transition-none" style={{ left: `${p}%`, color: realce }}><Estrela className="size-4" /></span>
            </span>
          ) : null}
          <div className={c("-mb-2 mt-2 flex min-h-11 flex-wrap lg:mt-3 items-center gap-x-1 text-[12px] font-semibold max-lg:gap-y-0")}>
            <p className={c("shrink-0 whitespace-nowrap font-normal tabular-nums lg:flex-1")} title={rotulo}>{rotulo === "ainda não iniciado" ? rotulo : p !== null ? <span className="text-[15px]" style={{ color: realce }}>{p}%</span> : !l.paginas && l.paginaAtual ? <button type="button" onClick={registrar} className="min-h-11 text-[13px] underline decoration-current/40 underline-offset-4">pág. {l.paginaAtual} de quantas?</button> : rotulo.startsWith("sem ") ? null : rotulo}</p>
            <div className={c("ml-auto flex max-w-full flex-wrap items-center justify-end gap-2 whitespace-nowrap lg:gap-3")}>
              {compacto ? null : <Link
                href={`/story?tipo=lendo&livro=${encodeURIComponent(l.id)}`}
                aria-label={`compartilhar progresso de ${tituloLimpo(l.titulo)}`}
                title="compartilhar progresso"
                className="group grid size-9 flex-none place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ color: realce }}
              >
                <span className={`grid size-[30px] place-items-center rounded-full transition-colors ${pilula}`}>
                  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M13 5h6v6M19 5l-9 9M10 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" /></svg>
                </span>
              </Link>}
              <Link href={`/foco?livro=${encodeURIComponent(l.id)}`} aria-label={`iniciar foco com ${tituloLimpo(l.titulo)}`} className="group flex h-11 items-center">
                <span className={`flex h-[30px] items-center gap-1 rounded-full pr-3 pl-2 max-lg:gap-1 max-lg:px-2 max-lg:text-xs transition-colors ${pilula}`}>
                  <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.2c0-.8.9-1.3 1.6-.9l12 7.8c.6.4.6 1.4 0 1.8l-12 7.8c-.7.4-1.6 0-1.6-.9z" /></svg>
                  foco
                </span>
              </Link>
              <button type="button" onClick={registrar} aria-label={`registrar leitura de ${tituloLimpo(l.titulo)}, ${rotulo}`} className="group flex h-11 items-center">
                <span className="flex h-[30px] items-center gap-1 rounded-full pr-3 pl-3 max-[380px]:gap-1 max-[380px]:px-2 max-[380px]:text-xs" style={{ background: realce, color: vivas?.sobreTinta ?? reserva }}>
                  <Estrela className="size-3.5 transition-transform duration-500 group-hover:rotate-[103deg] group-active:rotate-[103deg] motion-reduce:transition-none" />
                  registrar
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
      {folha}
    </article>
  );
}

/** o que está sendo lido, do começado há menos tempo para o mais antigo */
function useLendo() {
  const livros = usePerfil((s) => s.livros);
  return useMemo(
    () => livros.filter((l) => l.status === "lendo").sort((a, b) => (b.iniciadoEm ?? b.adicionadoEm ?? "").localeCompare(a.iniciadoEm ?? a.adicionadoEm ?? "")),
    [livros],
  );
}

export function Lendo({ compacto = false }: { /** na coluna do lado, no computador */ compacto?: boolean }) {
  const livros = usePerfil((s) => s.livros);
  const eu = useMeuId();
  const juntas = useConsulta(() => eu ? minhasLeiturasJuntas().catch(() => []) : Promise.resolve([]), [eu]);
  const clubes = useConsulta(() => eu ? meusClubes().catch(() => []) : Promise.resolve([]), [eu]);
  const lendo = useLendo();
  const junto = useMemo(() => {
    const m = new Map<string, ContextoLeitura[]>();
    const incluir = (id: string, item: ContextoLeitura) => m.set(id, [...(m.get(id) ?? []), item]);
    for (const j of juntas.dados ?? []) {
      const minha = j.pessoas.find((p) => p.usuario_id === eu);
      if (j.encerrada_em || !minha || minha.terminou || minha.estado === "convidada") continue;
      const outras = j.pessoas.filter((p) => p.usuario_id !== eu && p.estado !== "convidada");
      const pessoal = livroNaEstante(livros, j.livro);
      if (pessoal) incluir(pessoal.id, { href: `/co-read/${j.id}`, nome: outras.length ? `Com ${outras.map((p) => nomeDe(p.pessoa).split(" ")[0]).join(", ")}` : "Ler juntos" });
    }
    for (const c of clubes.dados ?? []) {
      if (!c.lendo) continue;
      const pessoal = livroNaEstante(livros, c.lendo.livro);
      if (pessoal) incluir(pessoal.id, { href: `/clubes/${c.id}`, nome: c.nome });
    }
    return m;
  }, [juntas.dados, clubes.dados, eu, livros]);

  if (!lendo.length)
    return (
      <section aria-label="lendo agora" data-tour="lendo" className="mx-4 flex items-center justify-between gap-4 rounded-[16px] p-5 lg:mx-0" style={{ background: CORES[0], color: CREME }}>
        <p className="font-revista text-[20px] leading-tight">qual é o próximo livro?</p>
        <Link href="/buscar" className="flex h-11 flex-none items-center rounded-full px-5 text-[15px] font-semibold" style={{ background: CREME, color: CORES[0] }}>escolher</Link>
      </section>
    );

  return <Carrossel lendo={lendo} junto={junto} compacto={compacto} />;
}

/** um livro por vez: desliza com o dedo; as bolinhas e, no computador, as setas também passam */
export function Carrossel({ lendo, junto, cartao, compacto }: { lendo: LivroSalvo[]; compacto?: boolean; junto?: Map<string, ContextoLeitura[]>; /** no perfil de outra pessoa: o cartão sem as ações */ cartao?: (l: LivroSalvo) => ReactNode }) {
  const trilho = useRef<HTMLUListElement>(null);
  const [posicao, setPosicao] = useState(0);
  const atual = Math.min(posicao, lendo.length - 1);
  const ir = (i: number) => {
    const alvo = trilho.current?.children[i] as HTMLElement | undefined;
    if (alvo) trilho.current!.scrollTo({ left: alvo.offsetLeft - (trilho.current!.children[0] as HTMLElement).offsetLeft, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const seta = (d: 1 | -1) => (
    <button type="button" aria-label={d < 0 ? "livro anterior" : "próximo livro"} disabled={d < 0 ? atual === 0 : atual === lendo.length - 1} onClick={() => ir(atual + d)} className="hidden size-9 place-items-center text-bordo disabled:opacity-30 lg:grid">
      <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d < 0 ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} /></svg>
    </button>
  );
  return (
    <section aria-label="lendo agora" aria-roledescription="carrossel" data-tour="lendo" className="flex min-w-0 flex-col">
      <ul
        ref={trilho}
        onScroll={(e) => setPosicao(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className="flex flex-1 snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {lendo.map((l, i) => (
          <li key={l.id} aria-label={`${i + 1} de ${lendo.length}`} inert={i !== atual} className="flex w-full flex-none snap-center snap-always px-4 lg:px-0">
            {cartao ? cartao(l) : <Cartao l={l} cor={CORES[i % 3]} junto={junto?.get(l.id)} compacto={compacto} />}
          </li>
        ))}
      </ul>
      {lendo.length > 1 ? (
        <div className="-mb-2 flex items-center justify-center">
          {seta(-1)}
          {lendo.map((l, i) => (
            <button key={l.id} type="button" onClick={() => ir(i)} aria-label={`mostrar ${tituloLimpo(l.titulo)}`} aria-current={i === atual ? "true" : undefined} className="grid h-7 min-w-6 place-items-center">
              <span className={`block h-1.5 rounded-full transition-all motion-reduce:transition-none ${i === atual ? "w-5 bg-bordo" : "w-1.5 bg-bege"}`} />
            </button>
          ))}
          {seta(1)}
        </div>
      ) : null}
    </section>
  );
}
