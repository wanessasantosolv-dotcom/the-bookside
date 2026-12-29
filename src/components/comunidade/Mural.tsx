"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { PainelContextual } from "@/components/PainelContextual";
import { Compor } from "@/components/comunidade/Compor";
import { ehMovimento, Fileira } from "@/components/comunidade/Fileira";
import { Publicacao } from "@/components/comunidade/Publicacao";
import { EtiquetaDe, nomeDaTag } from "@/components/comunidade/Selo";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { FimDaLista } from "@/components/ui/FimDaLista";
import { Vazio } from "@/components/ui/Vazio";
import { lembrarLivros } from "@/lib/catalogo";
import { semMarca } from "@/lib/conversa";
import { GRUPOS_DE_TAGS, normalizarFiltro, type FiltroComunidade } from "@/lib/filtros-comunidade";
import { umaAvaliacaoPorLivro } from "@/lib/avaliacoes-publicadas";
import { idsQueSigo, levaDoFeed, pessoasPorId, reacoesDe, useConsulta, useMeuId, type Atividade, type PessoaResumo } from "@/lib/social";

const PORCAO = 12;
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
  const unidas = lista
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

type Leva = Awaited<ReturnType<typeof lerLeva>>;
/** uma leva do feed com as curtidas, as respostas e as pessoas que aparecem nela */
async function lerLeva(quem: "todos" | "amigos", filtro: FiltroComunidade, antes: string | null) {
  const { atividades, proxima } = await levaDoFeed(quem, filtro, antes);
  lembrarLivros(atividades.map((a) => a.livro));
  const conversa = await reacoesDe(atividades.map((a) => a.id));
  const pessoas = await pessoasPorId([...new Set([...atividades.map((a) => a.autor), ...conversa.respostas.map((c) => c.autor)])]).catch(() => new Map<string, PessoaResumo>());
  return { atividades, proxima, conversa, pessoas };
}

type Dados = { atividades: Atividade[]; conversa: { respostas: { atividade_id: string }[] } };
/** os movimentos pequenos sobem para a fileira de capas; o resto é a lista. "quer ler" só aparece pelo filtro */
function separar(dados: Dados | undefined, filtro: FiltroComunidade) {
  // cada leva já vem sem repetição; aqui é entre uma leva e outra
  const todas = umaAvaliacaoPorLivro(dados?.atividades ?? []);
  const comResposta = new Set(dados?.conversa.respostas.map((r) => r.atividade_id));
  // com um filtro escolhido, cada publicação aparece inteira
  if (filtro !== "todas") return { movimentos: [], publicacoes: todas };
  const publicacoes = todas.filter((a) => !ehMovimento(a, comResposta.has(a.id) ? 1 : 0));
  // por pessoa e livro, só o mais recente
  const vistos = new Set<string>();
  const movimentos = todas.filter((a) => {
    const chave = `${a.autor}|${a.livro.id}`;
    if (a.tipo === "quer" || publicacoes.includes(a) || vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
  return { movimentos: movimentos.slice(0, 20), publicacoes };
}

export function Mural() {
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
  const [filtrando, setFiltrando] = useState(false);
  const [compondo, setCompondo] = useState(false);
  // vindo do card "pergunte à comunidade" (?postar=…): já abre a folha de publicar
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("postar")) setCompondo(true);
  }, []);
  function fecharCompor() {
    setCompondo(false);
    // sem o pedido no endereço, a próxima vez abre em branco
    if (new URLSearchParams(window.location.search).has("postar")) window.history.replaceState(null, "", "/comunidade");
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
  const inicio = feed.dados?.eu === eu && feed.dados.quem === quem && feed.dados.filtro === filtro ? feed.dados : undefined;
  // as levas seguintes valem só para a lista em que foram pedidas
  const [extras, setExtras] = useState<{ de: Leva; levas: Leva[] } | null>(null);
  const [mais, setMais] = useState<"" | "carregando" | "erro">("");
  const dados = useMemo(() => {
    if (!inicio) return undefined;
    const levas = [inicio.leva, ...(extras?.de === inicio.leva ? extras.levas : [])];
    const vistas = new Set<string>();
    return {
      sigo: inicio.sigo,
      proxima: levas[levas.length - 1].proxima,
      atividades: semRepetidas(levas.flatMap((l) => l.atividades).filter((a) => !vistas.has(a.id) && vistas.add(a.id))),
      conversa: { curtidas: levas.flatMap((l) => l.conversa.curtidas), respostas: levas.flatMap((l) => l.conversa.respostas) },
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
      const nova = await lerLeva(quem, filtro, dados.proxima);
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
    <div className="space-y-4">
      <h1 className="sr-only">comunidade</h1>
      <div className="flex items-center gap-2">
        <div role="group" aria-label="de quem ver" className="flex rounded-full bg-linha/60 p-1">
          {(["todos", "amigos"] as const).map((q) => (
            <button key={q} type="button" aria-pressed={quem === q} onClick={() => escolher(q)} className={`min-h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${quem === q ? "bg-creme-quente text-bordo shadow-[0_2px_6px_-2px_rgba(60,10,25,.35)]" : "text-cinza"}`}>{q}</button>
          ))}
        </div>
        <button type="button" onClick={() => setFiltrando(true)} aria-haspopup="dialog" className="ml-auto flex min-h-11 min-w-0 items-center gap-2 rounded-full bg-creme-quente px-4 text-[13px] font-semibold text-bordo">
          <svg aria-hidden className="size-5 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M7 12h10M10 17h4" /></svg>
          <span className="truncate">{filtro === "todas" ? "tudo" : nomeDaTag(filtro)}</span>
        </button>
        <button type="button" onClick={() => setCompondo(true)} aria-haspopup="dialog" aria-label="publicar" title="publicar" className="grid size-11 flex-none place-items-center rounded-full bg-bordo text-creme">
          <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m4 20 1-4L16 5l3 3L8 19l-4 1ZM14 7l3 3" /></svg>
        </button>
      </div>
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
        <Compor aoFechar={fecharCompor} onPublicado={() => { fecharCompor(); setVersao((v) => v + 1); }} />
      ) : null}
      {feed.erro ? <ErroOuFalta erro={feed.erro} onTentar={feed.recarregar} /> : !dados ? <Carregando /> : !movimentos.length && !publicacoes.length ? (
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
          <Fileira lista={movimentos} pessoas={dados.pessoas} eu={eu} aoAbrir={guardarRetorno} />
          <ul className="space-y-4">
            {publicacoes.slice(0, limite).map((a) => (
              <li key={a.id} id={`publicacao-${a.id}`} className="scroll-mt-24">
                <Publicacao
                  a={a}
                  aoAbrir={() => guardarRetorno(a.id)}
                  pessoa={dados.pessoas.get(a.autor) ?? null}
                  reacoes={dados.conversa.curtidas.filter((c) => c.atividade_id === a.id).map((c) => ({ autor: c.autor, emoji: c.emoji ?? "♥" }))}
                  respostas={dados.conversa.respostas.filter((r) => r.atividade_id === a.id)}
                  pessoas={dados.pessoas}
                  sigo={dados.sigo ? dados.sigo.has(a.autor) : true}
                />
              </li>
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
