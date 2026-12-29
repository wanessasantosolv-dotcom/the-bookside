"use client";

import { avisar as avisarRapido } from "@/lib/aviso";

import { PainelEmAlta } from "@/components/descobrir/PainelEmAlta";
import { enderecoDaLista } from "@/components/listas/Listas";
import { ConviteLivreiro } from "@/components/biblioteca/ConviteLivreiro";
import { VersoCarta } from "@/components/entrelinhas/Carta";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { Titulo } from "@/components/ui/Titulo";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { PeloClima } from "@/components/descobrir/PeloClima";
import { useCapaDoLivro } from "@/lib/catalogo";
import { coresVivas, useCores } from "@/lib/corDaCapa";
import { useModoEscuro } from "@/lib/modo-escuro";
import { Busca, type BuscaControle } from "@/components/descoberta/Busca";
import { useHidratado } from "@/components/PerfilHidratacao";
import {
  dadosDoTermino,
  PerguntaTermino,
  type Termino,
} from "@/components/PerguntaTermino";
import { chaveTitulo } from "@/lib/catalogo";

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

  const emAlta = useSearchParams().get("aba") === "em-alta";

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
        <div className="lg:mb-5 lg:flex lg:min-h-11 lg:items-center lg:justify-between lg:gap-6">
          <Titulo nivel="tela" className="sr-only lg:not-sr-only">explorar</Titulo>
          {buscando ? null : <AbasDoExplorar emAlta={emAlta} />}
        </div>
        {buscando ? <button type="button" onClick={() => controle.current?.limpar()} className="mb-2 flex min-h-10 items-center text-[13px] font-semibold text-bordo">‹ voltar a explorar</button> : null}
        {emAlta ? <PainelEmAlta /> : <>
        <div className={buscando ? "mx-auto w-full max-w-[960px] lg:max-w-none" : "w-full"}>
          <Busca modo={{ tipo: "descobrir" }} chaveSessao="bookside-busca-descobrir" placeholder="Livro, autor ou o que você quer sentir" sugestoes={[]} onAtiva={setBuscando} controle={definirControle} />
        </div>
        {hidratado && !buscando ? (
          <div className="mt-3 flex min-w-0 flex-col gap-6 lg:mt-5 lg:gap-8">
            {/* no computador, a indicação e o livreiro lado a lado, da mesma altura */}
            <div className="contents lg:grid lg:grid-cols-2 lg:gap-6">
              <UmaPorVez estantes={estantes} />
              <ConviteLivreiro />
            </div>
            <PeloClima explorar={explorar} />
            <ConviteEntrelinhas />
          </div>
        ) : null}
        </>}
      </div>
    </div>
  );
}

/** as duas partes do explorar, sempre à vista; a escolha fica no endereço, para o voltar respeitar */
function AbasDoExplorar({ emAlta }: { emAlta: boolean }) {
  const aba = (href: string, nome: string, on: boolean) => (
    <Link href={href} replace scroll={false} aria-current={on ? "page" : undefined} className={`flex min-h-9 flex-1 items-center justify-center rounded-full text-[13px] font-semibold transition-colors ${on ? "bg-creme-quente text-bordo shadow-[0_2px_6px_-2px_rgba(60,10,25,.35)]" : "text-cinza"}`}>{nome}</Link>
  );
  return (
    <nav aria-label="partes do explorar" className="mb-3 flex rounded-full bg-linha/60 p-1 lg:mb-0 lg:w-[300px]">
      {aba("/descobrir", "para você", !emAlta)}
      {aba("/descobrir?aba=em-alta", "em alta ✦", emAlta)}
    </nav>
  );
}

/** o teste "nas entrelinhas", para quem ainda não tem a carta (depois ela fica no perfil) */
function ConviteEntrelinhas() {
  const feito = useEntrelinhas((s) => !!s.resultado);
  const carta = usePerfil((s) => s.cartaLiteraria);
  if (feito || carta) return null;
  return (
    <Link href="/nas-entrelinhas" className="flex min-w-0 items-center gap-3 border-y border-linha py-3 text-[15px] text-ameixa">
      <VersoCarta largura={24} className="rotate-6" />
      <span className="min-w-0 flex-1">descubra sua carta literária <span className="text-cinza">nas entrelinhas</span></span>
      <span aria-hidden className="text-bordo">→</span>
    </Link>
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
    if (fila === null && (!indicacoes.carregando || (pedidoDisponivel && indicacoes.lista.length))) {
      // Mantém a ordem calculada pelo motor de afinidade.
      const ordenada = [...indicacoes.lista];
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

  const proximo = fila?.[indice + 1];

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
    // o cartão troca na hora: o aviso conta o que aconteceu com o livro que saiu
    avisarRapido(!status ? "passou: não indico mais esse" : status === "lido" ? "marcado como lido na sua estante" : "guardado em quero ler, na sua estante");
    setIndice((i) => i + 1);
  }

  function maisUmaRodada() {
    levasVazias.current = 0;
    pedindo.current = true;
    if (!indicacoes.carregando) indicacoes.maisUmaRodada();
  }

  return (
    <section className="min-w-0">
      <h2 className="sr-only">para você</h2>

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
        <div key={livro.id}>
          <Carta livro={livro} proximo={proximo} leram={leram.length ? (leram.length === 1 ? `${nomeDe(leram[0])} leu` : `${nomeDe(leram[0])} e mais ${leram.length - 1} leram`) : ""} responder={responder} />
          {/* a página do livro não tem isto: fica aqui para não se perder */}
          <div className="mt-2 flex min-h-9 items-center"><AdicionarALista livro={livro} /></div>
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
          <p className="mt-2 font-accent text-sm italic text-cinza">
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

const icone = (d: string) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const RESERVAS = ["#75132c", "#35466c", "#4a5a32"];

/** o mesmo desfoque claro do início e do juntos; capa sem cor usa uma reserva */
function useDesfoque(capa: string | undefined, id: string) {
  const daCapa = useCores(capa);
  const suave = !useModoEscuro();
  const reserva = RESERVAS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % RESERVAS.length];
  return (daCapa ? coresVivas(daCapa, suave) : null) ?? coresVivas(reserva, suave)!;
}

/** a indicação da vez: um cartão nas cores da capa, com o próximo aparecendo atrás; arrastar passa */
function Carta({ livro, proximo, leram, responder }: { livro: Indicacao; proximo?: Indicacao; leram: string; responder: (status: StatusLivro | null) => void }) {
  const capa = useCapaDoLivro(livro);
  const { fundo, claro, tinta } = useDesfoque(capa, livro.id);
  const pilula = claro ? "bg-white/60" : "bg-white/20";
  const [dx, setDx] = useState(0);
  const inicio = useRef<number | null>(null);
  const arrastou = useRef(false);
  const soltar = () => {
    if (inicio.current === null) return;
    inicio.current = null;
    if (Math.abs(dx) > 90) responder(null);
    setDx(0);
  };
  const redondo = `grid size-11 shrink-0 place-items-center rounded-full ${pilula}`;
  return (
    <div className="relative mt-2 mr-3 animate-subir lg:mt-0 lg:min-h-[290px] [&>div]:lg:min-h-[290px]">
      {proximo ? <Atras livro={proximo} /> : null}
      <div
        className="relative flex touch-pan-y gap-3.5 rounded-3xl p-3.5 shadow-[0_14px_26px_-18px_rgba(56,37,44,.5)] select-none"
        style={{ background: fundo, color: tinta, transform: dx ? `translateX(${dx}px) rotate(${dx / 28}deg)` : undefined, transition: dx ? "none" : "transform .2s" }}
        onPointerDown={(e) => { inicio.current = e.clientX; arrastou.current = false; }}
        onPointerMove={(e) => {
          if (inicio.current === null) return;
          const d = e.clientX - inicio.current;
          if (Math.abs(d) < 8 && !arrastou.current) return;
          if (!arrastou.current) e.currentTarget.setPointerCapture(e.pointerId);
          arrastou.current = true;
          setDx(d);
        }}
        onPointerUp={soltar}
        onPointerCancel={() => { inicio.current = null; setDx(0); }}
        onClickCapture={(e) => { if (arrastou.current) { e.preventDefault(); e.stopPropagation(); arrastou.current = false; } }}
      >
        <Link href={`/livro/${livro.id}`} draggable={false} className="block w-[42%] max-w-[174px] flex-none">
          <CapaLivro titulo={tituloLimpo(livro.titulo)} autor={livro.autor} capa={capa} cor={livro.cor} carregarLogo className="!w-full shadow-[0_14px_24px_-8px_rgba(0,0,0,.6)]" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <Link href={`/livro/${livro.id}`} draggable={false} className="line-clamp-3 text-[21px] leading-[1.15] font-extrabold tracking-[-.02em] break-words">{tituloLimpo(livro.titulo)}</Link>
          <Link href={`/autor/${encodeURIComponent(livro.autor)}`} draggable={false} className="mt-1 line-clamp-2 text-[13px] opacity-80">{livro.autor}</Link>
          <p className="mt-2.5 line-clamp-3 text-[13px] leading-snug">{livro.motivo || "seleção do bookside"}</p>
          {leram ? <p className="mt-1.5 text-[12px] opacity-80">{leram}</p> : null}
          <div className="mt-auto flex gap-2 pt-3">
            {([
              ["passar", "Passar para a próxima indicação", "M6 6l12 12M18 6 6 18", null, redondo],
              ["já li", "Já li", "M5 12.5l4.5 4.5L19 7.5", "lido", redondo],
              ["quero ler", "Quero ler", "M7 4h10v16l-5-4-5 4Z", "quero", "grid size-11 shrink-0 place-items-center rounded-full bg-[#711427] text-[#fffaf0]"],
            ] as const).map(([nome, rotulo, desenho, status, classe]) => (
              <button key={nome} type="button" aria-label={rotulo} className="flex w-[52px] flex-col items-center gap-1 transition-transform active:scale-90" onClick={() => responder(status)}>
                <span className={classe}>{icone(desenho)}</span>
                <span className="text-[11px] font-semibold whitespace-nowrap">{nome}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** a pontinha do próximo cartão, já na cor dele */
function Atras({ livro }: { livro: Indicacao }) {
  const { fundo } = useDesfoque(useCapaDoLivro(livro), livro.id);
  return <span aria-hidden className="absolute top-3.5 -right-3 bottom-3.5 left-6 rounded-[22px]" style={{ background: fundo }} />;
}
