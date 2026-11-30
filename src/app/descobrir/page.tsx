"use client";

import { EntrePalavras } from "@/components/inicio/Edicao";
import { Voltar } from "@/components/Voltar";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { EntreLeitores } from "@/components/descobrir/Secoes";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { AlemDosFavoritos } from "@/components/descoberta/AlemDosFavoritos";
import { Busca, type BuscaControle } from "@/components/descoberta/Busca";
import { SelecaoDoMomento, SelecoesEditoriais } from "@/components/descoberta/Selecoes";
import { SUGESTOES_INICIAIS } from "@/lib/descoberta";
import { useClassificacoes } from "@/lib/generos";
import { useHidratado } from "@/components/PerfilHidratacao";
import {
  dadosDoTermino,
  PerguntaTermino,
  type Termino,
} from "@/components/PerguntaTermino";
import { buscarLivros, chaveTitulo, sinopseDaObra } from "@/lib/catalogo";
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
export default function DescobrirPage() {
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
  const definirControle = useCallback((c: BuscaControle) => {
    controle.current = c;
  }, []);
  const explorar = useCallback((q: string) => {
    controle.current?.pesquisar(q);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  // quatro a seis sugestões por visita, variando (sempre com "me surpreenda")
  const [sugestoes] = useState(() => [...SUGESTOES_INICIAIS].sort(() => Math.random() - 0.5).slice(0, 3).concat("Me surpreenda"));

  return (
    <AppShell aba="descobrir">
      <div className="flex flex-1 flex-col pb-10 lg:px-12 lg:py-10">
        <div className="mx-auto w-full max-w-[1140px]">
          {hidratado ? (
            <div className={`grid gap-y-6 lg:gap-x-8 ${buscando ? "" : "lg:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)]"}`}>
              {/* coluna principal */}
              <div className="min-w-0">
                <header className="px-6 pt-3 lg:px-0 lg:pt-0">
                  {buscando ? (
                    <button type="button" onClick={() => controle.current?.limpar()} className="-ml-2 mb-1 flex min-h-11 items-center gap-1 px-2 text-[13px] font-semibold text-bordo">
                      ← voltar ao descobrir
                    </button>
                  ) : (
                    <Voltar padrao="/" rotulo="início" className="-ml-2 mb-1 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo lg:hidden" />
                  )}
                  <h1 className="text-[27px] font-semibold leading-tight text-ameixa lg:text-[36px]">Descobrir</h1>
                </header>
                <div className="mt-5 px-6 lg:px-0">
                  <Busca
                    modo={{ tipo: "descobrir" }}
                    chaveSessao="bookside-busca-descobrir"
                    placeholder="Livros, autores, temas"
                    sugestoes={[]}
                    onAtiva={setBuscando}
                    controle={definirControle}
                  />
                </div>
                {!buscando && <>
                  <div className="mt-4 px-6 lg:px-0">
                    <EntrePalavras proposta />
                  </div>
                  <UmaPorVez />
                </>}
              </div>

              {!buscando ? (
                <>
                  <div className="min-w-0 px-6 lg:mt-[118px] lg:px-0">
                    <SelecaoDoMomento explorar={explorar} />
                  </div>
                  <div className="min-w-0 space-y-6 px-6 lg:col-span-2 lg:px-0">
                    <SelecoesEditoriais explorar={explorar} />
                <section aria-labelledby="sugestoes-descobrir">
                  <h2 id="sugestoes-descobrir" className="text-lg font-semibold text-ameixa">Por onde começar</h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {sugestoes.map((sugestao) => (
                      <button key={sugestao} type="button" onClick={() => explorar(sugestao)} className="min-h-10 rounded-full border border-linha bg-creme-quente px-3.5 text-sm text-ameixa hover:text-bordo">
                        {sugestao}
                      </button>
                    ))}
                  </div>
                </section>

                    <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
                      <AlemDosFavoritos explorar={explorar} />
                      <EntreLeitores />
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}

const trechosPromocionais = /^(?:(?:[✦★*]\s*)?(?:(?:o |a |um |uma )?(?:best[- ]seller|vencedor[ae]?|finalista|premiad[oa]|indicad[oa]|ganhador[ae]?)\b|(?:foi|foram)\s+(?:indicad[oa]s?|premiad[oa]s?)\b|(?:do|da) autor(?:a)?\s+(?:de|premiad[oa]|vencedor[ae]?)\b|(?:livro|romance|obra)\s+(?:vencedor[ae]?|finalista|premiad[oa]|indicad[oa])\b|(?:ganhou|recebeu|venceu)\s+(?:o|a|um|uma)\s+(?:prêmio|prémio|medalha)\b))/iu;

function limparSinopse(texto?: string) {
  if (!texto) return "";
  return texto.split(/\n+/).map((paragrafo) => {
    const frases = Array.from(new Intl.Segmenter("pt-BR", { granularity: "sentence" }).segment(paragrafo));
    return frases.map(({ segment }) => segment.trim()).filter((frase) => !trechosPromocionais.test(frase) && !/^[“"«].+[”"»]\s*[—–-]\s*\S/u.test(frase)).join(" ");
  }).filter(Boolean).join("\n\n");
}

/**
 * A sinopse da indicação: a que veio junto ou, se não veio (como nos livros
 * em alta no the bookside), a do catálogo, buscada na hora.
 */
function useSinopse(livro: Indicacao | undefined) {
  const [buscadas, setBuscadas] = useState<Record<string, string | null>>({});
  const id = livro?.id;
  const titulo = livro?.titulo ?? "";
  const autor = livro?.autor ?? "";
  const original = limparSinopse(livro?.sinopse);
  const precisa = !!livro && !original && !(livro.id in buscadas);
  useEffect(() => {
    if (!precisa || !id) return;
    const ctrl = new AbortController();
    (async () => {
      // pelo código do catálogo; se não for de lá, pelo título e autoria
      const daObra = await sinopseDaObra(id, ctrl.signal).catch(() => undefined);
      const limpa = limparSinopse(daObra);
      if (limpa) return limpa;
      const achados = await buscarLivros(`${titulo} ${autor}`.trim()).catch(
        () => [],
      );
      return achados.filter((l) => chaveTitulo(l.titulo) === chaveTitulo(titulo))
        .map((l) => limparSinopse(l.sinopse)).find(Boolean);
    })()
      .then((s) => !ctrl.signal.aborted && setBuscadas((b) => ({ ...b, [id]: s ?? null })))
      .catch(() => setBuscadas((b) => ({ ...b, [id]: null })));
    return () => ctrl.abort();
  }, [precisa, id, titulo, autor]);
  if (!livro) return undefined;
  return original || buscadas[livro.id] || undefined;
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
function useAmigasQueLeram() {
  const [mapa, setMapa] = useState<Map<string, PessoaResumo[]>>(new Map());
  useEffect(() => {
    let vivo = true;
    estantesDasAmigas()
      .then((lista) => {
        const m = new Map<string, PessoaResumo[]>();
        for (const { pessoa, livros } of lista)
          for (const l of livros)
            if (l.status === "lido") {
              const k = chaveTitulo(l.titulo);
              m.set(k, [...(m.get(k) ?? []), pessoa]);
            }
        if (vivo) setMapa(m);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  return mapa;
}

function UmaPorVez() {
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const queroLer = usePerfil(
    (s) => s.livros.filter((l) => l.status === "quero").length,
  );
  const indicacoes = useIndicacoes();
  // livro pedido de fora (ex.: a recomendação do início) — essa é a leitura
  // que a pessoa clicou, então ela tem que ser a primeira da fila
  const pedido = useSearchParams().get("livro");
  // a fila fica parada durante a visita (os livros guardados não somem do meio dela)
  const [fila, setFila] = useState<Indicacao[] | null>(null);
  const [indice, setIndice] = useState(0);
  const [perguntarTermino, setPerguntarTermino] = useState(false);
  useEffect(() => {
    if (fila === null && !indicacoes.carregando) {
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
  const sinopse = useSinopse(livro);
  const classificacaoDe = useClassificacoes(livro ? [livro] : [], (l) => l.genero);
  const tipos = livro ? classificacaoDe(livro).generos : [];
  const amigas = useAmigasQueLeram();
  const leram = livro ? (amigas.get(chaveTitulo(livro.titulo)) ?? []) : [];
  const [sinopseAberta, setSinopseAberta] = useState(false);
  useEffect(() => setSinopseAberta(false), [livro?.id]);

  // infinita: perto do fim da fila já busca outra leva e junta no fim (sem repetir)
  const pedindo = useRef(false);
  const levasVazias = useRef(0);
  useEffect(() => {
    if (!fila || pedindo.current || indicacoes.carregando) return;
    if (indice >= fila.length - 2 && levasVazias.current < 3) {
      pedindo.current = true;
      indicacoes.maisUmaRodada();
    }
  }, [indice, fila, indicacoes]);
  useEffect(() => {
    if (!pedindo.current || indicacoes.carregando || !fila) return;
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
    indicacoes.maisUmaRodada();
  }

  const botao = "grid size-11 shrink-0 place-items-center rounded-full border border-descoberta text-descoberta-tinta hover:bg-creme";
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
    <section className="mx-6 mt-5 rounded-[24px_54px_24px_24px] bg-descoberta-suave p-4 lg:mx-0 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold text-descoberta-tinta">Para você</h2>
        {queroLer ? <Link href="/estantes" className="text-xs font-semibold text-descoberta-tinta underline">{queroLer} na lista Quero ler</Link> : null}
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
          className="mt-3 grid animate-subir grid-cols-[auto_minmax(0,1fr)] items-start gap-3 sm:gap-5"
        >
          <Link href={`/livro/${livro.id}`} className="flex-none">
            <CapaAuto livro={livro} cor={livro.cor} className="w-[62px] sm:w-[96px] lg:w-[112px]" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            {!/^pra\s/i.test(livro.motivo) ? <p className="text-xs font-medium text-descoberta-tinta">{livro.motivo}</p> : null}
            <p className="mt-1 break-words font-revista text-[21px] leading-tight text-ameixa sm:text-[26px]">
              {livro.titulo}
            </p>
            <p className="mt-1 text-sm text-tinta-suave">
              <Link href={`/autor/${encodeURIComponent(livro.autor)}`} className="underline-offset-4 hover:text-bordo hover:underline">
                {livro.autor}
              </Link>
              {livro.ano ? ` · ${livro.ano}` : ""}
              {livro.paginas ? ` · ${livro.paginas} páginas` : ""}
            </p>
            {tipos.length ? (
              <ul aria-label="Tipos de livro" className="mt-3 flex flex-wrap gap-1.5">
                {tipos.map((tipo) => <li key={tipo} className="rounded-full border border-descoberta/40 bg-creme-quente px-2.5 py-1 text-xs font-medium capitalize text-descoberta-tinta">{tipo}</li>)}
              </ul>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => responder("quero")} className="min-h-11 rounded-full bg-bordo px-3.5 text-sm font-semibold text-creme hover:bg-bordo-suave">Quero ler</button>
              <button type="button" aria-label="Dispensar recomendação" title="Dispensar recomendação" className={botao} onClick={() => responder(null)}>
                {icone("M6 6l12 12M18 6L6 18")}
              </button>
              <button type="button" aria-label="Registrar como lido" title="Registrar como lido" className={botao} onClick={() => responder("lido")}>
                {icone("M5 12.5l4.5 4.5L19 7.5")}
              </button>
            </div>
            <details className="mt-2 text-tinta-suave">
              <summary className="inline-flex min-h-9 cursor-pointer items-center text-xs font-semibold text-descoberta-tinta hover:underline">Avaliações e opções</summary>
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
        {sinopse ? (
          <div className="col-span-2 mt-1 border-t border-descoberta/30 pt-3">
            <p className="font-semibold text-ameixa">Sinopse</p>
            <p className={`mt-1 whitespace-pre-line text-sm leading-relaxed text-tinta-suave ${sinopseAberta ? "" : "line-clamp-4"}`}>{sinopse}</p>
            {sinopse.length > 150 ? (
              <button type="button" aria-expanded={sinopseAberta} onClick={() => setSinopseAberta((v) => !v)} className="mt-1 min-h-10 text-xs font-semibold text-bordo hover:underline">
                {sinopseAberta ? "Ler menos" : "Ler sinopse completa"}
              </button>
            ) : null}
          </div>
        ) : null}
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
