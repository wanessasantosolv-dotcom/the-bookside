"use client";

import { Voltar } from "@/components/Voltar";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { EntreLeitores } from "@/components/descobrir/Secoes";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { PrateleirasPersonalizadas } from "@/components/descoberta/PrateleirasPersonalizadas";
import { Busca, type BuscaControle } from "@/components/descoberta/Busca";
import { SelecaoDoMomento, SelecoesEditoriais } from "@/components/descoberta/Selecoes";
import { useClassificacoes } from "@/lib/generos";
import { useHidratado } from "@/components/PerfilHidratacao";
import {
  dadosDoTermino,
  PerguntaTermino,
  type Termino,
} from "@/components/PerguntaTermino";
import { chaveTitulo, livrosDoGoogle } from "@/lib/catalogo";

import { estrelas } from "@/lib/estantes";
import {
  lembrarPassado,
  migrarPassados,
  useIndicacoes,
  type Indicacao,
} from "@/lib/indicacoes";
import { nuvemPronta } from "@/lib/nuvem";
import { estantesDasAmigas, nomeDe, type PessoaResumo } from "@/lib/social";
import { usePerfil, type StatusLivro } from "@/lib/perfil-store";

/**
 * Descobrir livros: um lugar fixo no menu, com uma indicação por vez —
 * passar, quero ler ou já li. O que passou não volta, em nenhum aparelho.
 */
export function ConteudoDescobrir({ integrado = false }: { integrado?: boolean } = {}) {
  const hidratado = useHidratado();
  useEffect(() => {
    // os "passar" antigos, guardados só neste navegador, vão para o perfil
    const t = setInterval(() => {
      if (nuvemPronta()) {
        migrarPassados();
        clearInterval(t);
      }
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const controle = useRef<BuscaControle | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [estantes, setEstantes] = useState<Awaited<ReturnType<typeof estantesDasAmigas>>>([]);
  useEffect(() => {
    if (!hidratado) return;
    let ativo = true;
    estantesDasAmigas().then((lista) => { if (ativo) setEstantes(lista); }).catch(() => {});
    return () => { ativo = false; };
  }, [hidratado]);
  const definirControle = useCallback((c: BuscaControle) => {
    controle.current = c;
  }, []);
  const explorar = useCallback((q: string) => {
    controle.current?.pesquisar(q);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className={integrado ? "flex min-w-0 flex-1 flex-col pb-6" : "flex min-w-0 flex-1 flex-col px-5 pb-10 pt-4 lg:px-10 lg:py-8"}>
      <div className="mx-auto w-full min-w-0 max-w-[1600px]">
        {!integrado ? (
          <header className="mb-4">
            <Voltar padrao="/" rotulo="início" className="mb-1 flex min-h-10 items-center text-[13px] font-semibold text-bordo lg:hidden" />
            <h1 className="font-revista text-[27px] leading-tight text-ameixa">Descobrir</h1>
          </header>
        ) : null}
        {buscando ? <button type="button" onClick={() => controle.current?.limpar()} className="mb-2 flex min-h-10 items-center text-[13px] font-semibold text-bordo">← Voltar a Descobrir</button> : null}
        <div className={buscando ? "mx-auto w-full max-w-[960px]" : "w-full"}>
          <Busca modo={{ tipo: "descobrir" }} chaveSessao="bookside-busca-descobrir" placeholder="Buscar livros, autores, temas" sugestoes={[]} onAtiva={setBuscando} controle={definirControle} />
        </div>
        {!buscando?<Link href="/descobrir/biblioteca" className="group relative mt-4 flex min-h-[126px] items-center overflow-hidden rounded-xl border border-[#d9c4ae] bg-[#f7ead8] text-[#652638] transition-colors hover:bg-[#f2e2cb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#752638] sm:min-h-[150px] lg:min-h-[166px]"><div className="relative z-10 min-w-0 flex-1 py-4 pl-4 pr-1 sm:py-5 sm:pl-6"><p className="text-[9px] font-semibold uppercase tracking-[.13em] text-[#946b5a] sm:text-[10px]">Curadoria personalizada</p><p className="mt-1 font-revista text-[21px] leading-[1.1] sm:text-[27px]">Converse com o livreiro</p><p className="mt-1.5 max-w-[36ch] text-[11px] leading-relaxed text-[#70564c] sm:text-[13px]">Descubra sua próxima leitura com a ajuda do nosso gato.</p><span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold sm:text-xs">Entrar na biblioteca <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span></span></div><div className="relative w-[38%] max-w-[310px] shrink-0 self-stretch sm:w-[42%]"><img src="/biblioteca/a_clean_illustration_on_transparent_cream_friendly%20(1).png" alt="" className="absolute inset-0 h-full w-full object-contain object-right-bottom" /></div></Link>:null}
        {hidratado && !buscando ? (
          <div className="mt-5 grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_clamp(290px,27vw,400px)] lg:items-start lg:gap-7">
            <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-7">
              <div className="order-1 min-w-0 lg:order-none"><UmaPorVez estantes={estantes} /></div>
              <div className="order-4 min-w-0 lg:order-none lg:border-t lg:border-linha lg:pt-5"><PrateleirasPersonalizadas explorar={explorar} /></div>
              <div className="order-5 min-w-0 lg:order-none"><EntreLeitores estantes={estantes} /></div>
            </div>
            <aside className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6 lg:border-l lg:border-linha lg:pl-5">
              <div className="order-2 min-w-0 lg:order-none"><SelecaoDoMomento explorar={explorar} /></div>
            </aside>
            <div className="order-3 min-w-0 lg:order-none lg:col-span-2"><SelecoesEditoriais explorar={explorar} /></div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** a nota de quem leu no the bookside (e um pedacinho de resenha) */
function OQueAcharam({ livro }: { livro: Indicacao }) {
  if (!livro.notaApp && !livro.resenhaApp) return null;
  return (
    <div className="mt-3 rounded-[10px] border border-linha bg-creme px-3.5 py-2.5 text-left lg:border-fio">
      {livro.notaApp ? (
        <p className="flex flex-wrap items-baseline gap-x-2 text-[12px]">
          <b className="font-display text-[18px] leading-none font-semibold text-bordo">
            {livro.notaApp.toLocaleString("pt-BR", {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })}
          </b>
          <span className="tracking-[1px] text-bordo">
            {estrelas(Math.round(livro.notaApp * 2) / 2)}
          </span>
          <span className="text-cinza">
            {livro.avaliacoesApp === 1
              ? "nota de 1 leitora do the bookside"
              : `média de ${livro.avaliacoesApp ?? "várias"} leitoras do the bookside`}
          </span>
        </p>
      ) : null}
      {livro.resenhaApp ? (
        <p className="mt-1.5 line-clamp-3 text-[13px] leading-[1.5] text-tinta-suave">
          <b className="font-semibold text-ameixa">{livro.resenhaApp.de}:</b>{" "}
          {livro.resenhaApp.texto}
        </p>
      ) : null}
    </div>
  );
}

/* ───────── uma por vez ───────── */

/** quem eu sigo e já leu cada livro (pelo título), carregado uma vez */
function useAmigasQueLeram(estantes: Awaited<ReturnType<typeof estantesDasAmigas>>) {
  return useMemo(() => {
    const mapa = new Map<string, PessoaResumo[]>();
    for (const { pessoa, livros } of estantes) {
      for (const livro of livros) {
        if (livro.status !== "lido") continue;
        const chave = chaveTitulo(livro.titulo);
        const pessoas = mapa.get(chave);
        if (pessoas) pessoas.push(pessoa);
        else mapa.set(chave, [pessoa]);
      }
    }
    return mapa;
  }, [estantes]);
}

function SinopseIndicacao({ livro }: { livro: Indicacao }) {
  const [expandida, setExpandida] = useState(false);
  const [extra, setExtra] = useState<string | null>(null);
  const original = livro.sinopse?.trim();
  useEffect(() => {
    if (original) return;
    let ativo = true;
    const titulo = livro.titulo.replace(/"/g, "");
    const autor = livro.autor.split(" ").pop()?.replace(/"/g, "") ?? "";
    livrosDoGoogle(`intitle:"${titulo}" inauthor:"${autor}"`, "pt")
      .then((lista) => {
        const encontrado = lista.find((l) => chaveTitulo(l.titulo) === chaveTitulo(livro.titulo) && l.sinopse?.trim() && l.idioma === "pt");
        if (ativo) setExtra(encontrado?.sinopse?.trim() || "");
      })
      .catch(() => { if (ativo) setExtra(""); });
    return () => { ativo = false; };
  }, [original, livro.titulo, livro.autor]);
  const sinopse = (original || extra || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return (
    <div className="min-w-0">
      <h3 className="mb-1 text-xs font-semibold text-ameixa">Sinopse</h3>
      {sinopse ? <>
        <p className={`text-[13px] leading-[1.65] text-tinta-suave ${expandida ? "" : "line-clamp-4 lg:line-clamp-3"}`}>{sinopse}</p>
        {sinopse.length > 180 ? <button type="button" aria-expanded={expandida} onClick={() => setExpandida((v) => !v)} className="mt-1 min-h-9 text-xs font-semibold text-bordo hover:underline">{expandida ? "Ler menos" : "Ler mais"}</button> : null}
      </> : <p role="status" className="text-xs text-tinta-suave">{extra === null ? "Buscando sinopse…" : "Sinopse indisponível no catálogo."}</p>}
    </div>
  );
}

function UmaPorVez({ estantes }: { estantes: Awaited<ReturnType<typeof estantesDasAmigas>> }) {
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const queroLer = usePerfil(
    (s) => s.livros.filter((l) => l.status === "quero").length,
  );
  const indicacoes = useIndicacoes({ mostrarReserva: true });
  // livro pedido de fora (ex.: a recomendação do início) — essa é a leitura
  // que a pessoa clicou, então ela tem que ser a primeira da fila
  const pedido = useSearchParams().get("livro");
  // a fila fica parada durante a visita (os livros guardados não somem do meio dela)
  const [fila, setFila] = useState<Indicacao[] | null>(null);
  const [indice, setIndice] = useState(0);
  const [perguntarTermino, setPerguntarTermino] = useState(false);
  useEffect(() => {
    const pedidoDisponivel = pedido && indicacoes.lista.some((livro) => livro.id === pedido);
    if (fila === null && (!indicacoes.carregando || (indicacoes.lista.length && (!pedido || pedidoDisponivel)))) {
      const ordenada = [...indicacoes.lista].sort(
        (a, b) => Number(!!b.sinopse) - Number(!!a.sinopse),
      );
      const i = pedido ? ordenada.findIndex((l) => l.id === pedido) : -1;
      setFila(
        i > 0
          ? [ordenada[i], ...ordenada.slice(0, i), ...ordenada.slice(i + 1)]
          : ordenada,
      );
    }
  }, [fila, indicacoes.carregando, indicacoes.lista, pedido]);
  // a versão mais nova do livro (a reserva ganha capa e sinopse depois que chega)
  const naFila = fila?.[indice];
  const livro =
    naFila &&
    (indicacoes.lista.find(
      (l) => chaveTitulo(l.titulo) === chaveTitulo(naFila.titulo),
    ) ??
      naFila);

  const classificacaoDe = useClassificacoes(livro ? [livro] : [], (l) => l.genero);
  const tipos = livro ? classificacaoDe(livro).generos : [];
  const amigas = useAmigasQueLeram(estantes);
  const leram = livro ? (amigas.get(chaveTitulo(livro.titulo)) ?? []) : [];


  // infinita: perto do fim da fila já busca outra leva e junta no fim (sem repetir)
  const pedindo = useRef(false);
  const atualizouFila = useRef(false);
  const levasVazias = useRef(0);
  useEffect(() => {
    if (!fila || !atualizouFila.current || pedindo.current || indicacoes.carregando) return;
    if (indice >= fila.length - 2 && levasVazias.current < 3) {
      pedindo.current = true;
      indicacoes.maisUmaRodada();
    }
  }, [indice, fila, indicacoes]);
  useEffect(() => {
    if (indicacoes.carregando || !fila || (atualizouFila.current && !pedindo.current)) return;
    atualizouFila.current = true;
    pedindo.current = false;
    const vistos = new Set(fila.map((l) => chaveTitulo(l.titulo)));
    const novos = indicacoes.lista.filter((l) => !vistos.has(chaveTitulo(l.titulo)));
    levasVazias.current = novos.length ? 0 : levasVazias.current + 1;
    if (novos.length) setFila((f) => [...(f ?? []), ...novos]);
  }, [indicacoes.carregando, indicacoes.lista, fila]);

  function responder(status: StatusLivro | null, termino?: Termino) {
    if (!livro) return;
    if (status === "lido" && !termino) return setPerguntarTermino(true);
    if (!status) lembrarPassado(livro.titulo);
    else
      guardarLivro({
        id: livro.id,
        titulo: livro.titulo,
        autor: livro.autor,
        capa: livro.capa,
        genero: livro.genero,
        categorias: livro.categorias,
        status,
        ...(termino ? dadosDoTermino(termino) : {}),
      });
    setIndice((i) => i + 1);
  }

  function maisUmaRodada() {
    levasVazias.current = 0;
    pedindo.current = true;
    if (!indicacoes.carregando) indicacoes.maisUmaRodada();
  }

  const botao = "grid size-10 shrink-0 place-items-center rounded-full border border-linha text-bordo hover:bg-creme-quente";
  const icone = (d: string, cor = "currentColor") => (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke={cor}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="text-[16px] font-semibold text-ameixa">Para você</h2>
        {queroLer ? <Link href="/estantes" className="text-xs font-medium text-cinza">{queroLer} na lista Quero ler</Link> : null}
      </div>

      {fila === null ? (
        <div className="mt-3 flex animate-pulse items-start gap-3 sm:gap-5">
          <span className="block aspect-[2/3] w-[66px] shrink-0 rounded-md bg-linha sm:w-[100px]" />
          <span className="w-full flex-1 space-y-3 pt-2">
            <span className="block h-3 w-2/3 rounded bg-linha" />
            <span className="block h-7 w-full rounded bg-linha" />
            <span className="block h-3 w-3/4 rounded bg-linha" />
            <span className="block h-16 w-full rounded bg-linha/70" />
          </span>
        </div>
      ) : livro ? (
        <div
          key={livro.id}
          className="mt-2 animate-subir rounded-xl border border-linha bg-creme p-3.5 text-ameixa sm:p-5"
        >
          <div className="grid grid-cols-[80px_minmax(0,1fr)] items-start gap-x-4 gap-y-3 sm:grid-cols-[104px_minmax(0,1fr)] lg:grid-cols-[124px_minmax(0,1fr)] lg:gap-x-5">
            <div className="col-start-2 row-start-1 min-w-0 self-center lg:self-start">
              <p className="text-[11px] font-medium text-cinza">{tipos[0] ?? "Seleção literária"}</p>
              <Link href={`/livro/${livro.id}`} className="mt-1 block break-words font-revista text-[20px] leading-[1.2] text-bordo sm:text-[25px]">{livro.titulo}</Link>
              <Link href={`/autor/${encodeURIComponent(livro.autor)}`} className="mt-1 block text-[13px] text-tinta-suave">{livro.autor}</Link>
              {livro.paginas ? <p className="mt-1 text-xs text-cinza">{livro.paginas} páginas</p> : null}
            </div>
            <Link href={`/livro/${livro.id}`} className="col-start-1 row-start-1 flex min-w-0 items-start justify-start self-start lg:row-span-3">
              <CapaAuto livro={livro} cor={livro.cor} className="w-full max-w-[124px] shadow-sm [&>span:last-child]:hidden" />
            </Link>
          <div className="col-span-2 lg:col-span-1 lg:col-start-2"><SinopseIndicacao key={livro.id} livro={livro} /></div>
          <div className="col-span-2 flex min-w-0 flex-wrap items-center gap-2 lg:col-span-1 lg:col-start-2">
            <button type="button" onClick={() => responder("quero")} className="min-h-10 rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme">+ Quero ler</button>
            <button type="button" aria-label="Dispensar recomendação" className={botao} onClick={() => responder(null)}>{icone("M6 6l12 12M18 6L6 18")}</button>
            <button type="button" aria-label="Registrar como lido" className={botao} onClick={() => responder("lido")}>{icone("M5 12.5l4.5 4.5L19 7.5")}</button>
          </div>
          </div>
          <div className="mt-2 lg:ml-[144px]">
            <details className="text-tinta-suave">
              <summary className="min-h-9 cursor-pointer text-xs font-medium text-cinza hover:text-bordo">Avaliações e opções</summary>
            {leram.length ? (
              <p className="mt-2 flex items-center justify-start gap-1.5 text-[11px] text-tinta-suave sm:justify-start">
                <span className="flex -space-x-1.5">
                  {leram.slice(0, 3).map((p) =>
                    p.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={p.id} src={p.foto} alt="" className="size-4 rounded-full border border-creme object-cover" />
                    ) : (
                      <span key={p.id} className="size-4 rounded-full border border-creme bg-rosa-claro" />
                    ),
                  )}
                </span>
                {leram.length === 1 ? `${nomeDe(leram[0])} leu` : `${nomeDe(leram[0])} e mais ${leram.length - 1} leram`}
              </p>
            ) : null}
            <OQueAcharam livro={livro} />
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Link href={`/livro/${livro.id}`} className="text-[12px] font-semibold text-cinza underline underline-offset-4">
                ver a página do livro
              </Link>
              <AdicionarALista livro={livro} />
            </div>
            </details>
          </div>
        </div>
      ) : pedindo.current || indicacoes.carregando ? (
        <div className="mt-3 flex animate-pulse items-start gap-3 sm:gap-5">
          <span className="block aspect-[2/3] w-[66px] shrink-0 rounded-md bg-linha sm:w-[100px]" />
          <span className="w-full flex-1 space-y-3 pt-2">
            <span className="block h-3 w-2/3 rounded bg-linha" />
            <span className="block h-7 w-full rounded bg-linha" />
          </span>
        </div>
      ) : (
        <div className="py-6 text-center sm:text-left">
          <p className="font-display text-[22px] leading-tight font-semibold italic text-bordo lg:font-revista lg:font-normal">
            {fila.length
              ? "você viu todas desta leva ✦"
              : "não achei indicações novas agora"}
          </p>
          <p className="mt-1.5 font-accent text-sm italic text-cinza">
            {fila.length
              ? "os que você passou não voltam. quer mais?"
              : "pode ser a internet ou o limite de buscas do dia. tente outra leva daqui a pouco."}
          </p>
          <button
            type="button"
            onClick={maisUmaRodada}
            className="mt-4 h-11 rounded-pill bg-bordo px-6 text-[13px] font-semibold text-creme hover:bg-bordo-suave"
          >
            mais indicações
          </button>
        </div>
      )}

      {perguntarTermino && livro ? (
        <PerguntaTermino
          titulo={livro.titulo}
          autor={livro.autor}
          capa={livro.capa}
          onCancelar={() => setPerguntarTermino(false)}
          onConfirmar={(t) => {
            setPerguntarTermino(false);
            responder("lido", t);
          }}
        />
      ) : null}
    </section>
  );
}
