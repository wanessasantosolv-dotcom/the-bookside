"use client";

import Link from "next/link";
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PainelContextual } from "@/components/PainelContextual";
import { Compor } from "@/components/comunidade/Compor";
import { ehMovimento, Fileira } from "@/components/comunidade/Fileira";
import { Publicacao } from "@/components/comunidade/Publicacao";
import { EtiquetaDe, nomeDaTag } from "@/components/comunidade/Selo";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { FimDaLista } from "@/components/ui/FimDaLista";
import { Avatar } from "@/components/social/Pessoas";
import { Vazio } from "@/components/ui/Vazio";
import { lembrarLivros } from "@/lib/catalogo";
import { chaveTitulo } from "@/lib/chave-titulo";
import { semMarca } from "@/lib/conversa";
import { GRUPOS_DE_TAGS, normalizarFiltro, type FiltroComunidade } from "@/lib/filtros-comunidade";
import { umaAvaliacaoPorLivro } from "@/lib/avaliacoes-publicadas";
import { juntarRegistros } from "@/lib/ate-aqui";
import { conversaDoFeed, idsQueSigo, levaDoFeed, movimentosRecentes, pessoasPorId, useConsulta, useMeuId, type Atividade, type Comentario, type NumerosDaConversa, type PessoaResumo } from "@/lib/social";

const PORCAO = 12;
/** a primeira leva é curta, para abrir na hora; as seguintes vêm maiores, escondidas, antes de a pessoa chegar nelas */
const LEVA_SEGUINTE = 40;
const SEMPRE_PRONTAS = 60;
const CHAVE_RETORNO = "bookside-comunidade-retorno";
type Retorno = { id: string; quem: "todos" | "amigos"; limite: number; topo: number; filtro?: FiltroComunidade };

/** a mesma novidade publicada duas vezes (ex.: nota ajustada) aparece uma só */
function semRepetidas(lista: Atividade[]) {
  const vistas = new Set<string>();
  // começar um livro na estante e no clube é a mesma novidade: fica uma, com o nome do clube
  const chaveDeInicio = (a: Atividade) => `${a.autor}|${a.livro.titulo.trim().toLowerCase()}`;
  const inicioNoClube = (a: Atividade) => a.tipo === "clube" && /^começou a leitura/i.test(semMarca(a.texto ?? ""));
  const abertos = new Set(lista.filter((a) => a.tipo === "comecou").map(chaveDeInicio));
  const doClube = new Map(lista.filter(inicioNoClube).map((a) => [chaveDeInicio(a), a.clube]));
  const unidas = juntarRegistros(lista)
    .filter((a) => !(inicioNoClube(a) && abertos.has(chaveDeInicio(a)) && !(a.comentarios[0]?.count)))
    .map((a) => (a.tipo === "comecou" && doClube.get(chaveDeInicio(a)) ? { ...a, clube: doClube.get(chaveDeInicio(a)) } : a));
  return unidas.filter((a) => {
    if (a.tipo === "post" || a.tipo === "clube" || a.tipo === "trecho" || a.tipo === "ficha" || (a.comentarios[0]?.count ?? 0) > 0) return true;
    const chave = `${a.autor}|${a.tipo}|${a.livro.id}`;
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}

/**
 * Por pessoa e livro, só o mais recente; até 40 capas. A nota de quem estava lendo conta como "terminou";
 * a de um livro lido faz tempo fica só no feed.
 */
export function soMovimentos(lista: Atividade[]) {
  const chave = (a: Atividade) => `${a.autor}|${chaveTitulo(a.livro.titulo) || a.livro.id}`;
  const lendo = new Map<string, string>();
  for (const a of lista) if (a.tipo === "comecou" || a.tipo === "progresso") {
    const antes = lendo.get(chave(a));
    if (!antes || a.criado_em < antes) lendo.set(chave(a), a.criado_em);
  }
  const vistos = new Set<string>();
  const saida: Atividade[] = [];
  for (const a of lista) {
    const k = chave(a);
    const abriu = lendo.get(k);
    const terminou = a.tipo === "avaliou" && !!abriu && abriu < a.criado_em;
    if (!(terminou || a.tipo === "comecou" || a.tipo === "progresso" || a.tipo === "terminou") || a.livro.id.startsWith("encontro-") || vistos.has(k)) continue;
    vistos.add(k);
    if (a.livro.abandonou) continue;
    saida.push(terminou ? { ...a, tipo: "terminou" } : a);
  }
  return saida.slice(0, 40);
}

type Leva = Awaited<ReturnType<typeof lerLeva>>;
/** uma leva do feed com as curtidas, as respostas e as pessoas que aparecem nela */
async function lerLeva(quem: "todos" | "amigos", filtro: FiltroComunidade, antes: string | null) {
  const [leva, recentes] = await Promise.all([
    levaDoFeed(quem, filtro, antes, antes ? LEVA_SEGUINTE : undefined),
    !antes && filtro === "todas" ? movimentosRecentes(quem).catch(() => null) : null,
  ]);
  const atividades = leva.atividades.map((a) => ({ ...a, curtidas: [] }));
  lembrarLivros(atividades.map((a) => a.livro));
  const movimentos = recentes && soMovimentos(recentes.map((a) => ({ ...a, curtidas: [] })));
  if (movimentos) lembrarLivros(movimentos.map((a) => a.livro));
  const conversa = await conversaDoFeed(atividades.map((a) => a.id));
  const pessoas = await pessoasPorId([...new Set([...atividades.map((a) => a.autor), ...conversa.respostas.map((c) => c.autor), ...(movimentos ?? []).map((a) => a.autor)])]).catch(() => new Map<string, PessoaResumo>());
  return { atividades, proxima: leva.proxima, conversa, pessoas, movimentos };
}

type Inicio = { eu: string | null; quem: "todos" | "amigos"; filtro: FiltroComunidade; leva: Leva; sigo: Set<string> | null };
/** a primeira leva fica guardada no aparelho: o feed abre na hora e se atualiza em seguida */
const CHAVE_GUARDADA = "bookside-feed-v1";
const VALE_POR = 3 * 86_400_000;
const ESPERA_PARA_CONFERIR = 3 * 60_000;
function lerGuardada(eu: string | null, quem: "todos" | "amigos"): Inicio | null {
  if (!eu) return null;
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE_GUARDADA) ?? "null");
    if (g?.eu !== eu || g.quem !== quem || Date.now() - g.em > VALE_POR) return null;
    return { eu, quem, filtro: "todas", leva: { ...g.leva, pessoas: new Map(g.pessoas) }, sigo: g.sigo ? new Set(g.sigo) : null };
  } catch { return null; }
}
function guardarLeva({ eu, quem, filtro, leva, sigo }: Inicio) {
  if (!eu || filtro !== "todas") return;
  try { localStorage.setItem(CHAVE_GUARDADA, JSON.stringify({ eu, quem, em: Date.now(), leva: { ...leva, pessoas: undefined }, pessoas: [...leva.pessoas], sigo: sigo ? [...sigo] : null })); } catch { /* sem espaço ou sem armazenamento */ }
}


type Dados = { atividades: Atividade[]; numeros: Record<string, NumerosDaConversa>; movimentos?: Atividade[] | null };
/** os movimentos pequenos sobem para a fileira de capas; o resto é a lista. "quer ler" só aparece pelo filtro */
function separar(dados: Dados | undefined, filtro: FiltroComunidade) {
  // cada leva já vem sem repetição; aqui é entre uma leva e outra
  const todas = umaAvaliacaoPorLivro(dados?.atividades ?? []);
  // com um filtro escolhido, cada publicação aparece inteira
  if (filtro !== "todas") return { movimentos: [], publicacoes: todas };
  const publicacoes = todas.filter((a) => !ehMovimento(a, dados?.numeros[a.id]?.comentarios ?? 0));
  return { movimentos: dados?.movimentos ?? soMovimentos(todas), publicacoes };
}

const SEM_RESPOSTAS: Comentario[] = [];
function porPublicacao(respostas: Comentario[], mapa: Map<string, Comentario[]>) {
  const daLeva = new Map<string, Comentario[]>();
  for (const r of respostas) daLeva.set(r.atividade_id, [...(daLeva.get(r.atividade_id) ?? []), r]);
  daLeva.forEach((lista, id) => mapa.set(id, lista));
  return mapa;
}
type DaVez = { a: Atividade; pessoas: Map<string, PessoaResumo>; numeros?: NumerosDaConversa; respostas: Comentario[]; sigo: boolean; eu: string | null; aoAbrir: (id: string) => void };
/** cada publicação só se redesenha quando ela mesma muda, e não a cada leva que chega */
const Item = memo(function Item({ a, pessoas, numeros, respostas, sigo, eu, aoAbrir }: DaVez) {
  const curti = !!numeros?.curti && !!eu;
  return (
    <li id={`publicacao-${a.id}`} className="scroll-mt-24">
      <Publicacao
        a={a}
        aoAbrir={() => aoAbrir(a.id)}
        pessoa={pessoas.get(a.autor) ?? null}
        reacoes={curti ? [{ autor: eu, emoji: "♥" }] : []}
        outrasCurtidas={(numeros?.curtidas ?? 0) - (curti ? 1 : 0)}
        respostas={respostas}
        totalRespostas={numeros?.comentarios ?? respostas.length}
        pessoas={pessoas}
        sigo={sigo}
      />
    </li>
  );
}, (x, y) => x.a === y.a && x.respostas === y.respostas && x.numeros === y.numeros && x.sigo === y.sigo && x.eu === y.eu);

/** o feed. No início, vem logo abaixo do que você está lendo; `intervalo` entra depois das primeiras publicações */
export function Mural({ noInicio = false, intervalo }: { noInicio?: boolean; intervalo?: ReactNode }) {
  const eu = useMeuId();
  const [versao, setVersao] = useState(0);
  const [limite, setLimite] = useState(PORCAO);
  const [filtro, setFiltro] = useState<FiltroComunidade>("todas");
  const [retorno, setRetorno] = useState<Retorno | null>(null);
  const restaurado = useRef(false);
  const [quem, setQuem] = useState<"todos" | "amigos">(() => {
    try {
      return localStorage.getItem("bookside-feed-quem") === "amigos" ? "amigos" : "todos";
    } catch {
      return "todos";
    }
  });
  useEffect(() => {
    try {
      const salvo = JSON.parse(sessionStorage.getItem(CHAVE_RETORNO) ?? "null") as Retorno | null;
      const alvo = window.location.hash.startsWith("#publicacao-") ? window.location.hash.slice(12) : "";
      if (salvo && (!alvo || salvo.id === alvo) && (salvo.quem === "todos" || salvo.quem === "amigos")) {
        const filtroSalvo = normalizarFiltro(salvo.filtro);
        setRetorno({ ...salvo, filtro: filtroSalvo });
        setQuem(salvo.quem);
        setFiltro(filtroSalvo);
        setLimite(Math.max(PORCAO, salvo.limite));
      } else if (alvo) {
        setRetorno({ id: alvo, quem, limite: PORCAO, topo: 100 });
      }
    } catch { /* armazenamento indisponível */ }
    // restaura somente na montagem da comunidade
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function guardarRetorno(id: string) {
    const topo = document.getElementById(`publicacao-${id}`)?.getBoundingClientRect().top ?? 100;
    try { sessionStorage.setItem(CHAVE_RETORNO, JSON.stringify({ id, quem, limite, topo, filtro })); } catch { /* sem armazenamento */ }
  }
  // o mesmo endereço sempre: as publicações já desenhadas usam a versão atual sem se redesenhar
  const retornoAtual = useRef(guardarRetorno);
  useEffect(() => { retornoAtual.current = guardarRetorno; });
  const aoAbrir = useCallback((id: string) => retornoAtual.current(id), []);
  const [filtrando, setFiltrando] = useState(false);
  const [compondo, setCompondo] = useState(false);
  // vindo do card "pergunte à comunidade" (?postar=…): já abre a folha de publicar
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("postar")) setCompondo(true);
  }, []);
  function fecharCompor() {
    setCompondo(false);
    // sem o pedido no endereço, a próxima vez abre em branco
    if (new URLSearchParams(window.location.search).has("postar")) window.history.replaceState(null, "", window.location.pathname);
  }
  function filtrar(f: FiltroComunidade) {
    setFiltro(f);
    setLimite(PORCAO);
    setFiltrando(false);
  }
  const escolher = (q: "todos" | "amigos") => {
    setQuem(q);
    setLimite(PORCAO);
    try {
      localStorage.setItem("bookside-feed-quem", q);
    } catch {
      /* sem armazenamento */
    }
  };
  const feed = useConsulta(async () => {
    const [leva, sigo] = await Promise.all([lerLeva(quem, filtro, null), idsQueSigo().catch(() => null)]);
    return { eu, quem, filtro, leva, sigo };
  }, [eu, versao, quem, filtro]);
  const fresca = feed.dados?.eu === eu && feed.dados.quem === quem && feed.dados.filtro === filtro ? feed.dados : undefined;
  const caixa = useRef<HTMLDivElement>(null);
  const [exibida, setExibida] = useState<Inicio | null>(null);
  /** chegou publicação nova enquanto a pessoa lia lá embaixo: espera o toque dela, sem a tela pular */
  const [nova, setNova] = useState<Inicio | null>(null);
  const daLista = (x: Inicio | null | undefined) => (x && x.eu === eu && x.quem === quem && x.filtro === filtro ? x : undefined);
  const guardada = useMemo(() => (filtro === "todas" ? lerGuardada(eu, quem) : null), [eu, quem, filtro]);
  const inicio = daLista(exibida) ?? daLista(guardada);
  const naTela = useRef<Inicio | undefined>(undefined);
  useEffect(() => { naTela.current = inicio; });
  const publicou = useRef(false);
  const conferidoEm = useRef(0);
  useEffect(() => {
    if (!fresca || feed.carregando) return;
    conferidoEm.current = Date.now();
    guardarLeva(fresca);
    const atual = naTela.current;
    const lendo = !!atual && (caixa.current?.getBoundingClientRect().top ?? 0) < -40;
    if (!lendo || publicou.current) {
      publicou.current = false;
      setNova(null);
      setExibida(fresca);
      return;
    }
    const conhecidas = new Set(atual.leva.atividades.map((a) => a.id));
    const chegou = fresca.leva.atividades.some((a) => !conhecidas.has(a.id) && a.criado_em > (atual.leva.atividades[0]?.criado_em ?? ""));
    if (chegou) setNova(fresca);
  }, [fresca, feed.carregando]);
  function verNovas() {
    if (nova) setExibida(nova);
    setNova(null);
    setLimite(PORCAO);
    const topo = (caixa.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 116;
    window.scrollTo({ top: Math.max(0, topo), behavior: "instant" });
  }
  // voltou ao app depois de um tempo: confere se chegou algo
  const recarregar = feed.recarregar;
  useEffect(() => {
    const voltou = () => { if (document.visibilityState === "visible" && conferidoEm.current && Date.now() - conferidoEm.current > ESPERA_PARA_CONFERIR) { conferidoEm.current = Date.now(); recarregar(); } };
    document.addEventListener("visibilitychange", voltou);
    return () => document.removeEventListener("visibilitychange", voltou);
  }, [recarregar]);
  // as levas seguintes valem só para a lista em que foram pedidas
  const [extras, setExtras] = useState<{ de: Leva; levas: Leva[] } | null>(null);
  const [mais, setMais] = useState<"" | "carregando" | "erro">("");
  const dados = useMemo(() => {
    if (!inicio) return undefined;
    const levas = [inicio.leva, ...(extras?.de === inicio.leva ? extras.levas : [])];
    const vistas = new Set<string>();
    return {
      sigo: inicio.sigo,
      movimentos: inicio.leva.movimentos,
      proxima: levas[levas.length - 1].proxima,
      atividades: semRepetidas(levas.flatMap((l) => l.atividades).filter((a) => !vistas.has(a.id) && vistas.add(a.id))),
      numeros: Object.assign({}, ...levas.map((l) => l.conversa.numeros)) as Record<string, NumerosDaConversa>,
      respostas: levas.reduce((m, l) => porPublicacao(l.conversa.respostas, m), new Map<string, Comentario[]>()),
      pessoas: new Map(levas.flatMap((l) => [...l.pessoas])),
    };
  }, [inicio, extras]);
  const pedindo = useRef<Leva | null>(null);
  async function carregarMais() {
    const de = inicio?.leva;
    if (!de || !dados?.proxima || pedindo.current === de) return;
    pedindo.current = de;
    setMais("carregando");
    try {
      // um pedido que nunca volta não pode travar o feed: vira "tentar de novo"
      const nova = await Promise.race([lerLeva(quem, filtro, dados.proxima), new Promise<never>((_, falha) => setTimeout(() => falha(new Error("demorou")), 15_000))]);
      // trocou de filtro no meio: esta leva não serve mais
      if (pedindo.current === de) setExtras((e) => ({ de, levas: [...(e?.de === de ? e.levas : []), nova] }));
      setMais("");
    } catch {
      setMais("erro");
    } finally {
      if (pedindo.current === de) pedindo.current = null;
    }
  }
  const { movimentos, publicacoes } = useMemo(() => separar(dados, filtro), [dados, filtro]);
  // sempre um bom tanto já carregado à frente do que está na tela: rolar não espera a internet
  const faltaAdiantar = !!fresca && !!dados?.proxima && mais === "" && publicacoes.length - limite < SEMPRE_PRONTAS;
  useEffect(() => {
    if (!faltaAdiantar) return;
    const t = setTimeout(() => void carregarMais(), 150);
    return () => clearTimeout(t);
    // carregarMais usa a lista desta renderização
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faltaAdiantar, dados]);

  useEffect(() => {
    if (!retorno || restaurado.current || !dados || feed.carregando || retorno.quem !== quem || (retorno.filtro ?? "todas") !== filtro) return;
    const indice = publicacoes.findIndex((a) => a.id === retorno.id);
    if (indice >= limite) {
      setLimite(Math.ceil((indice + 1) / PORCAO) * PORCAO);
      return;
    }
    // a publicação estava mais embaixo do que a primeira leva alcança
    if (indice < 0 && dados.proxima && publicacoes.length < limite && mais !== "erro") {
      void carregarMais();
      return;
    }
    const frame = requestAnimationFrame(() => {
      const card = document.getElementById(`publicacao-${retorno.id}`);
      if (card) window.scrollTo({ top: window.scrollY + card.getBoundingClientRect().top - retorno.topo, behavior: "instant" });
      restaurado.current = true;
      try { sessionStorage.removeItem(CHAVE_RETORNO); } catch { /* sem armazenamento */ }
    });
    return () => cancelAnimationFrame(frame);
    // carregarMais usa a lista desta renderização
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retorno, dados, publicacoes, feed.carregando, quem, limite, filtro, mais]);

  return (
    <div ref={caixa} className="space-y-4">
      {noInicio ? <h2 className="sr-only">feed</h2> : <h1 className="sr-only">comunidade</h1>}
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => setCompondo(true)} aria-haspopup="dialog" className="mr-1 flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-creme-quente pr-3 pl-1.5 text-left text-[14px] text-cinza">
          <Avatar pessoa={eu ? dados?.pessoas.get(eu) ?? null : null} tamanho={32} />
          <span className="min-w-0 flex-1 truncate">o que está achando do livro?</span>
        </button>
        {/* apagado mostra todo mundo; aceso, só quem a pessoa segue */}
        <button type="button" aria-pressed={quem === "amigos"} aria-label="ver só amigos" title="ver só amigos" onClick={() => escolher(quem === "amigos" ? "todos" : "amigos")} className={`grid size-11 flex-none place-items-center rounded-full transition-colors ${quem === "amigos" ? "bg-bordo text-creme" : "text-cinza"}`}>
          <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="9" cy="8" r="3.500" /><path d="M2.500 19.500c.6-3.600 3-5.500 6.500-5.500s5.900 1.900 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2 .8 3.200 2.500 3.500 5" /></svg>
        </button>
        <button type="button" onClick={() => setFiltrando(true)} aria-haspopup="dialog" aria-label={filtro === "todas" ? "filtrar por tipo" : `filtrando: ${nomeDaTag(filtro)}`} className={`-mr-2 grid size-11 flex-none place-items-center rounded-full transition-colors ${filtro === "todas" ? "text-cinza" : "bg-rosa-fundo text-bordo"}`}>
          <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M7 12h10M10 17h4" /></svg>
        </button>
      </div>
      {nova ? (
        <button type="button" onClick={verNovas} className="fixed top-[calc(env(safe-area-inset-top)+var(--fixo,0px)+12px)] left-1/2 z-40 flex min-h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme shadow-[0_10px_24px_-10px_rgba(60,10,25,.6)]">
          <svg aria-hidden className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
          novas publicações
        </button>
      ) : null}
      {filtrando ? (
        <PainelContextual fecharFora titulo="o que você quer ver?" aoFechar={() => setFiltrando(false)}>
          {GRUPOS_DE_TAGS.map((g) => (
            <div key={g.nome} role="group" aria-label={g.nome} className="mt-4">
              <p className="text-[13px] font-semibold text-cinza">{g.nome}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {g.tags.map((t) => <button key={t} type="button" aria-pressed={filtro === t} onClick={() => filtrar(t)} className="rounded-full outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-bordo"><EtiquetaDe tipo={t} tamanho="grande" /></button>)}
              </div>
            </div>
          ))}
          <button type="button" onClick={() => filtrar("todas")} className="mt-5 min-h-12 w-full rounded-full bg-bordo text-[15px] font-semibold text-creme">ver tudo</button>
        </PainelContextual>
      ) : null}
      {compondo ? (
        <Compor aoFechar={fecharCompor} onPublicado={() => { fecharCompor(); publicou.current = true; setVersao((v) => v + 1); }} />
      ) : null}
      {feed.erro && dados ? <p role="status" className="text-center text-[13px] text-cinza">sem conexão agora, mostrando o que já tinha chegado. <button type="button" onClick={feed.recarregar} className="min-h-11 font-semibold text-bordo">atualizar</button></p> : null}
      {feed.erro && !dados ? <ErroOuFalta erro={feed.erro} onTentar={feed.recarregar} /> : !dados ? <Carregando /> : !movimentos.length && !publicacoes.length ? (
        filtro !== "todas" ? (
          <Vazio gato="passeio" titulo={<>nada desse tipo por <em className="font-accent">aqui</em></>} texto="ninguém publicou isso ainda.">
            <button type="button" onClick={() => filtrar("todas")} className="min-h-11 px-3 text-[15px] font-semibold text-bordo">ver todas</button>
          </Vazio>
        ) : quem === "todos" ? (
          <Vazio gato="espiando" titulo={<>que tal <em className="font-accent">começar?</em></>} texto="ninguém publicou nada ainda." />
        ) : (
          <Vazio gato="passeio" titulo={<>seus amigos estão <em className="font-accent">quietinhos</em></>} texto="quando eles publicarem, aparece aqui.">
            <Link href="/pessoas" className="inline-flex min-h-11 items-center rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">encontrar pessoas</Link>
          </Vazio>
        )
      ) : (
        <>
          <Fileira lista={movimentos} pessoas={dados.pessoas} eu={eu} aoAbrir={aoAbrir} />
          <ul className="space-y-4">
            {publicacoes.slice(0, limite).map((a, i, vistas) => (
              <Fragment key={a.id}>
                <Item a={a} aoAbrir={aoAbrir} pessoas={dados.pessoas} numeros={dados.numeros[a.id]} respostas={dados.respostas.get(a.id) ?? SEM_RESPOSTAS} sigo={dados.sigo ? dados.sigo.has(a.autor) : true} eu={eu} />
                {intervalo && filtro === "todas" && i === Math.min(4, vistas.length - 1) ? <li className="py-2 empty:hidden">{intervalo}</li> : null}
              </Fragment>
            ))}
          </ul>
          {publicacoes.length <= limite && mais === "erro" ? (
            <p role="alert" className="flex min-h-16 items-center justify-center gap-2 text-[13px] text-cinza">não deu para carregar mais. <button type="button" onClick={() => void carregarMais()} className="min-h-11 font-semibold text-bordo">tentar de novo</button></p>
          ) : publicacoes.length > limite || dados.proxima ? (
            <FimDaLista
              chave={`${quem}-${filtro}-${limite}-${dados.atividades.length}-${dados.proxima}`}
              carregando={mais === "carregando" || feed.carregando}
              aoChegar={() => { if (publicacoes.length > limite) setLimite((n) => n + PORCAO); else void carregarMais(); }}
            />
          ) : (
            <p className="flex min-h-16 items-center justify-center gap-2 text-[13px] text-cinza"><Estrela className="size-3 text-bordo" />você viu tudo</p>
          )}
        </>
      )}
    </div>
  );
}
