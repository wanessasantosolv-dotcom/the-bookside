"use client";

import { Titulo } from "@/components/ui/Titulo";
import { EmAlta } from "@/components/descobrir/EmAlta";
import { ListasEmAlta } from "@/components/descobrir/ListasEmAlta";
import { enderecoDaLista } from "@/components/listas/Listas";
import { ConviteLivreiro } from "@/components/biblioteca/ConviteLivreiro";
import { VersoCarta } from "@/components/entrelinhas/Carta";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { PeloClima, TextoDoLivro } from "@/components/descobrir/PeloClima";
import { Busca, type BuscaControle } from "@/components/descoberta/Busca";
import { useClassificacoes } from "@/lib/generos";
import { useHidratado } from "@/components/PerfilHidratacao";
import {
  dadosDoTermino,
  PerguntaTermino,
  type Termino,
} from "@/components/PerguntaTermino";
import { chaveTitulo } from "@/lib/catalogo";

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
import { tituloLimpo } from "@/lib/titulo-limpo";

/**
 * Descobrir livros: um lugar fixo no menu, com uma indicação por vez —
 * passar, quero ler ou já li. O que passou não volta, em nenhum aparelho.
 */
export function ConteudoDescobrir() {
  const hidratado = useHidratado();
  const router = useRouter();
  // links antigos de lista compartilhada abrem a página da lista
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const dono = q.get("criador"), estante = q.get("estante");
    if (dono && estante) router.replace(enderecoDaLista(dono, estante));
  }, [router]);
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
    <div className="largura-app flex min-w-0 flex-1 flex-col px-5 pt-2 pb-8 lg:px-10 lg:py-8">
      <div className="mx-auto w-full min-w-0 lg:max-w-none">
        <h1 className="sr-only lg:not-sr-only lg:mb-4 lg:text-[26px] lg:font-revista">explorar</h1>
        {buscando ? <button type="button" onClick={() => controle.current?.limpar()} className="mb-2 flex min-h-10 items-center text-[13px] font-semibold text-bordo">← voltar a explorar</button> : null}
        <div className={buscando ? "mx-auto w-full max-w-[960px] lg:max-w-none" : "w-full"}>
          <Busca modo={{ tipo: "descobrir" }} chaveSessao="bookside-busca-descobrir" placeholder="Livro, autor ou o que você quer sentir" sugestoes={[]} onAtiva={setBuscando} controle={definirControle} />
        </div>
        {hidratado && !buscando ? (
          <div className="mt-3 flex min-w-0 flex-col gap-6 lg:mt-5 lg:gap-8">
            <ConviteLivreiro />
            <UmaPorVez estantes={estantes} />
            <PeloClima explorar={explorar} />
            <EmAlta />
            <ListasEmAlta />
            <ConviteEntrelinhas />
            <DicaDoApp />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** uma dica por dia sobre uma função do app que a pessoa pode não conhecer */
const DICAS = [
  { texto: "aperte e segure a capa de um livro para abrir o menu de ações: favoritar, mover de estante e mais.", rotulo: "ver minha estante", href: "/estantes" },
  { texto: "suas estantes podem ficar na madeira: escolha o visual Móvel ou as prateleiras flutuantes.", rotulo: "ver minhas estantes", href: "/estantes" },
  { texto: "você pode entrar em leituras juntas com outras pessoas, com vagas abertas.", rotulo: "ver leituras juntas", href: "/juntos" },
];

function DicaDoApp() {
  const hoje = Math.floor(Date.now() / 86400000);
  const dica = DICAS[hoje % DICAS.length];
  return (
    <section aria-label="dica do bookside" className="flex min-w-0 flex-col gap-2 border-y border-linha py-3">
      <p className="font-revista text-[12px] italic text-cinza">você sabia?</p>
      <p className="text-[14px] leading-snug text-ameixa">{dica.texto}</p>
      <Link href={dica.href} className="self-start text-[13px] font-semibold text-bordo">{dica.rotulo} →</Link>
    </section>
  );
}

/** o teste "nas entrelinhas", para quem ainda não tem a carta (depois ela fica no perfil) */
function ConviteEntrelinhas() {
  const feito = useEntrelinhas((s) => !!s.resultado);
  const carta = usePerfil((s) => s.cartaLiteraria);
  if (feito || carta) return null;
  return (
    <Link href="/nas-entrelinhas" className="flex min-w-0 items-center gap-3 border-y border-linha py-3 text-[14px] text-ameixa">
      <VersoCarta largura={24} className="rotate-6" />
      <span className="min-w-0 flex-1">descubra sua carta literária <span className="text-cinza">nas entrelinhas</span></span>
      <span aria-hidden className="text-bordo">→</span>
    </Link>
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
              ? "nota de 1 leitor do the bookside"
              : `média de ${livro.avaliacoesApp ?? "várias"} leitores do the bookside`}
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
      // prioriza os que já têm sinopse disponível
      const peso = (l: Indicacao) => (l.sinopse ? 1 : 0);
      const ordenada = [...indicacoes.lista].sort((a, b) => peso(b) - peso(a));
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

  const botao = "grid size-12 shrink-0 place-items-center rounded-full border border-linha text-bordo hover:bg-creme-quente lg:size-10";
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
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 lg:row-start-1">
        <Titulo>para você</Titulo>
        {queroLer ? <Link href="/estantes" className="text-xs font-medium text-cinza">{queroLer} no quero ler</Link> : null}
      </div>

      {fila === null ? (
        <div className="mt-3 flex animate-pulse items-start gap-3 sm:gap-5 lg:row-start-2">
          <span className="block aspect-[2/3] w-[66px] shrink-0 rounded-md bg-linha sm:w-[100px]" />
          <span className="w-full flex-1 space-y-3 pt-2">
            <span className="block h-3 w-2/3 rounded bg-linha" />
            <span className="block h-7 w-full rounded bg-linha" />
            <span className="block h-3 w-3/4 rounded bg-linha" />
            <span className="block h-16 w-full rounded bg-linha/70" />
          </span>
        </div>
      ) : livro ? (
        // a indicação vira um cartão grande, pintado com a cor da capa: é o destaque da página
        <div key={livro.id} className="mt-3 animate-subir rounded-3xl p-4 sm:p-6 lg:row-start-2 lg:grid lg:grid-cols-[104px_minmax(0,1fr)] lg:items-start lg:gap-x-4 lg:rounded-2xl lg:p-4 xl:grid-cols-[120px_minmax(0,1fr)] xl:p-5" style={{ background: `color-mix(in srgb, ${livro.cor ?? "var(--color-bordo)"} 17%, var(--color-creme-quente))` }}>
          <p className="inline-flex max-w-full rounded-pill bg-creme/85 px-3 py-1 text-[12px] font-semibold text-bordo lg:col-span-2 lg:mb-3 lg:justify-self-start"><span className="truncate">{livro.motivo || tipos[0] || "seleção do the bookside"}</span></p>
          <div className="mt-4 grid grid-cols-[120px_minmax(0,1fr)] items-start gap-x-4 sm:grid-cols-[170px_minmax(0,1fr)] lg:contents">
            <Link href={`/livro/${livro.id}`} className="block min-w-0 lg:col-start-1 lg:row-start-2 lg:row-end-8">
              <CapaAuto livro={livro} cor={livro.cor} className="w-full shadow-[0_18px_30px_-14px_rgba(43,20,32,.6)] [&>span:last-child]:hidden" />
            </Link>
            <div className="min-w-0 lg:col-start-2 lg:row-start-2">
              <Link href={`/livro/${livro.id}`} className="block break-words font-revista text-[26px] leading-[1.1] text-bordo sm:text-[34px] lg:text-[24px] lg:leading-[1.2]">{tituloLimpo(livro.titulo)}</Link>
              <Link href={`/autor/${encodeURIComponent(livro.autor)}`} className="mt-1 block text-[13px] text-tinta-suave">{livro.autor}</Link>
              <p className="mt-0.5 text-xs text-cinza">{[tipos[0], livro.paginas ? `${livro.paginas} páginas` : ""].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          <div className="mt-4 lg:col-start-2 lg:row-start-3 lg:mt-2"><TextoDoLivro key={livro.id} livro={livro} grande /></div>
          {leram.length ? (
            <p className="mt-3 flex items-center gap-1.5 text-[12px] text-tinta-suave lg:col-start-2 lg:row-start-4">
              <span className="flex -space-x-1.5">
                {leram.slice(0, 3).map((p) =>
                  p.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={p.id} src={p.foto} alt="" className="size-5 rounded-full border border-creme object-cover" />
                  ) : (
                    <span key={p.id} className="size-5 rounded-full border border-creme bg-rosa-claro" />
                  ),
                )}
              </span>
              {leram.length === 1 ? `${nomeDe(leram[0])} leu` : `${nomeDe(leram[0])} e mais ${leram.length - 1} leram`}
            </p>
          ) : null}
          <div className="contents lg:col-start-2 lg:row-start-5 lg:block"><OQueAcharam livro={livro} /></div>
          <div className="mt-4 flex items-center gap-2.5 lg:col-start-2 lg:row-start-6 lg:mt-3 lg:gap-2">
            <button type="button" onClick={() => responder("quero")} className="min-h-12 flex-1 rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme sm:max-w-[240px] lg:min-h-10 lg:max-w-[168px] lg:text-[14px]">Quero ler</button>
            <button type="button" aria-label="Já li" title="Já li" className={botao} onClick={() => responder("lido")}>{icone("M5 12.5l4.5 4.5L19 7.5")}</button>
            <button type="button" aria-label="Passar para a próxima indicação" title="Próxima" className={botao} onClick={() => responder(null)}>{icone("M5 12h14M13 6l6 6-6 6")}</button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 lg:col-start-2 lg:row-start-7 lg:mt-1">
            <Link href={`/livro/${livro.id}`} className="min-h-10 content-center text-[12px] font-semibold text-cinza lg:min-h-8">ver a página do livro</Link>
            <AdicionarALista livro={livro} />
          </div>
        </div>
      ) : pedindo.current || indicacoes.carregando ? (
        <div className="mt-3 flex animate-pulse items-start gap-3 sm:gap-5 lg:row-start-2">
          <span className="block aspect-[2/3] w-[66px] shrink-0 rounded-md bg-linha sm:w-[100px]" />
          <span className="w-full flex-1 space-y-3 pt-2">
            <span className="block h-3 w-2/3 rounded bg-linha" />
            <span className="block h-7 w-full rounded bg-linha" />
          </span>
        </div>
      ) : (
        <div className="py-6 text-center sm:text-left lg:row-start-2">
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
          titulo={tituloLimpo(livro.titulo)}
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
