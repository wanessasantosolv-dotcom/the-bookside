"use client";

import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import { FILTROS_COMUNIDADE, normalizarFiltro, type FiltroComunidade } from "@/lib/filtros-comunidade";
import { TextoComSpoiler } from "@/components/Spoiler";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import type { RespostasAtualizadas } from "@/components/comunidade/ConversaPublicacao";
import { FolhaComentarios } from "@/components/feed/FolhaComentarios";
import { Compor } from "@/components/comunidade/Compor";
import { Enquete } from "@/components/comunidade/Enquete";
import { Selo } from "@/components/comunidade/Selo";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { Avatar, BotaoSeguir } from "@/components/social/Pessoas";
import { lembrarLivros } from "@/lib/catalogo";
import { semMarca } from "@/lib/conversa";
import { EMOJIS, mostrar } from "@/lib/reacoes";
import { ehSolto, feedDeAmigas, feedDeTodos, nomeDe, pessoasPorId, quandoFoi, reacoesDe, reagir, useConsulta, useMeuId, idsQueSigo, type Atividade, type Comentario, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { Vazio } from "@/components/ui/Vazio";

const ICONES_FILTRO: Record<FiltroComunidade, string> = {
  todas: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  publicacoes: "M4 4h16v12H9l-5 4V4z M8 8h8 M8 12h5",
  leituras: "M12 5v15 M12 5C9 3 5 3 2 4v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1z",
  resenhas: "m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z",
  trechos: "M3 6h7v8H6l-2 4 M14 6h7v8h-4l-2 4",
};

const PORCAO = 12;
const CHAVE_RETORNO = "bookside-comunidade-retorno";
type Retorno = { id: string; quem: "todos" | "amigos"; limite: number; topo: number; filtro?: FiltroComunidade };

type Reacao = { autor: string; emoji: string };

/** uma publicação: quem, o livro, o texto e uma linha só para responder e reagir */
function Cartao({ a, pessoa, sigo = true, reacoes: iniciais, respostas: iniciaisRespostas, pessoas: iniciaisPessoas, aoAbrir }: { a: Atividade; pessoa: PessoaResumo | null; reacoes: Reacao[]; respostas: Comentario[]; pessoas: Map<string, PessoaResumo>; sigo?: boolean; aoAbrir: () => void }) {
  const eu = useMeuId();
  const [reacoes, setReacoes] = useState(iniciais);
  const [escolhendo, setEscolhendo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const [aberta, setAberta] = useState(false);
  const [respostaInicial, setRespostaInicial] = useState<string | null>(null);
  const [atualizadas, setAtualizadas] = useState<RespostasAtualizadas | null>(null);
  const respostas = atualizadas?.comentarios ?? iniciaisRespostas;
  const pessoas = atualizadas?.pessoas ?? iniciaisPessoas;
  function abrirConversa(cid: string | null = null) {
    setRespostaInicial(cid);
    setAberta(true);
  }
  useEffect(() => setReacoes(iniciais), [iniciais]);
  const minha = reacoes.find((r) => r.autor === eu)?.emoji;
  const usados = [...new Set(reacoes.map((r) => r.emoji))].slice(0, 3);
  const nome = a.autor === eu ? "você" : nomeDe(pessoa);
  const encontro = a.livro.id.startsWith("encontro-");
  const [pagina, total] = a.tipo === "progresso" ? (a.texto ?? "").split("/").map(Number) : [0, 0];
  const texto = a.tipo === "progresso" ? null : a.tipo === "clube" ? (a.texto ? semMarca(a.texto) : null) : a.texto;

  async function escolher(e: string) {
    if (ocupado || !eu) return;
    const antes = reacoes;
    const nova = minha === e ? null : e;
    setOcupado(true);
    setErro(false);
    setEscolhendo(false);
    setReacoes([...antes.filter((r) => r.autor !== eu), ...(nova ? [{ autor: eu, emoji: nova }] : [])]);
    try {
      await reagir(a.id, nova);
    } catch {
      setReacoes(antes);
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }

  const perfil = pessoa?.usuario ? `/u/${pessoa.usuario}` : "/pessoas";
  const pct = total ? Math.min(100, Math.round((pagina / total) * 100)) : 0;
  const nota = a.tipo === "avaliou" || a.tipo === "terminou" ? Number(a.nota) || 0 : 0;
  const n = respostas.length;
  const post = `/atividade/${a.id}?de=comunidade`;
  const resposta = n ? `${n} ${n === 1 ? "comentário" : "comentários"}` : "comentar";

  // o cartão é o mesmo para tudo; o que muda é o selo e o que vai dentro da caixinha do livro
  return (
    <article className="rounded-[16px] bg-creme-quente px-3 pt-3 pb-1">
      <div className="flex items-center gap-3">
        <Link href={perfil} aria-hidden tabIndex={-1}><Avatar pessoa={pessoa} tamanho={30} /></Link>
        <p className="min-w-0 flex-1 leading-tight">
          <span className="flex items-center gap-2">
            <Link href={perfil} className="min-w-0 truncate text-[13px] font-bold">{nome}</Link>
            {a.autor !== eu && !sigo ? <BotaoSeguir id={a.autor} seguindo={false} mini /> : null}
          </span>
          <Link href={post} onClick={aoAbrir} className="block truncate text-[11px] text-cinza" aria-label="abrir publicação">{quandoFoi(a.criado_em)}{a.clube ? ` · no clube ${a.clube.nome}` : ""}</Link>
        </p>
        <Selo a={a} />
      </div>
      {texto ? (
        a.tipo === "trecho" || a.tipo === "clube" || ehSolto(a.livro) ? (
        <Link href={post} onClick={aoAbrir} className={`mt-2 line-clamp-4 text-[13px] leading-5 break-words whitespace-pre-line ${a.tipo === "trecho" ? "font-revista italic" : ""}`}>
          {a.tipo === "trecho" ? `“${texto}”` : texto}
        </Link>
        ) : (
          <ResenhaProtegida autor={a.autor} livro={a.livro} marcada={a.livro.spoiler} texto={texto}>
            <Link href={post} onClick={aoAbrir} className="mt-2 line-clamp-4 text-[13px] leading-5 break-words whitespace-pre-line">{texto}</Link>
          </ResenhaProtegida>
        )
      ) : null}
      {a.livro.pedido === "enquete" && a.livro.opcoes ? <Enquete id={a.id} opcoes={a.livro.opcoes} /> : null}
      {a.livro.pedido === "indicacao" ? <Link href={post} onClick={aoAbrir} className="mt-2 inline-flex min-h-9 items-center rounded-full border border-bordo px-4 text-[12px] font-bold text-bordo">indicar um livro</Link> : null}
      {encontro || ehSolto(a.livro) ? null : (
        <Link href={`/livro/${a.livro.id}`} onClick={() => lembrarLivros([a.livro])} className="mt-2 flex items-center gap-3 rounded-[12px] border border-linha p-2">
          <CapaAuto livro={a.livro} className="w-10 flex-none [&>span:last-child]:hidden" />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-revista text-[15px] leading-tight">{tituloLimpo(a.livro.titulo)}</span>
            <span className="block truncate text-[11px] text-cinza">{a.livro.autor}</span>
            {nota ? (
              <span role="img" aria-label={`nota ${String(nota).replace(".", ",")} de 5`} className="mt-1 flex items-center gap-1 text-bordo">
                {Array.from({ length: 5 }, (_, i) => {
                  const cheia = Math.max(0, Math.min(1, nota - i));
                  return (
                    <span key={i} className="relative block size-3.5 flex-none">
                      <Estrela className="absolute inset-0 size-3.5 opacity-20" />
                      {cheia ? <span className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - cheia) * 100}% 0 0)` }}><Estrela className="block size-3.5" /></span> : null}
                    </span>
                  );
                })}
                <span className="ml-1 text-[11px] font-bold">{String(nota).replace(".", ",")}</span>
              </span>
            ) : null}
            {pagina ? (
              <span className="mt-1 block">
                {total ? (
                  <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${pct}%` }} /></span>
                ) : null}
                <span className="mt-1 block text-[11px] text-cinza tabular-nums">{total ? <><b className="text-bordo">{pct}%</b> · </> : null}página {pagina}{total ? ` de ${total}` : ""}</span>
              </span>
            ) : null}
          </span>
        </Link>
      )}
      <div className="flex items-center justify-end gap-1">
        <Link href={post} onClick={aoAbrir} className="mr-auto flex min-h-11 items-center text-[12px] font-semibold text-bordo">ver publicação</Link>
        {/* uma só reação à mostra: a sua (ou a mais usada) com o total ao lado */}
        <button type="button" aria-label={minha ? `sua reação: ${mostrar(minha)}. trocar` : "reagir"} aria-expanded={escolhendo} onClick={() => setEscolhendo(!escolhendo)} className="flex h-10 min-w-10 items-center justify-center gap-1 rounded-full px-2 text-cinza">
          {minha || usados[0] ? (
            <>
              <span className="text-[16px]">{mostrar(minha ?? usados[0])}</span>
              {reacoes.length ? <span className="text-[12px] font-bold tabular-nums">{reacoes.length}</span> : null}
            </>
          ) : (
            <svg aria-hidden width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></svg>
          )}
        </button>
        <button type="button" onClick={() => aberta ? setAberta(false) : abrirConversa()} aria-expanded={aberta} aria-label={aberta ? "fechar comentários" : resposta} className="-mr-2 flex h-11 min-w-11 items-center justify-center gap-1 rounded-full px-2 text-[12px] font-bold text-cinza">
          {n || null}
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z" /></svg>
        </button>
      </div>
      {escolhendo ? (
        <div role="group" aria-label="escolher reação" className="surgir mb-2 ml-auto grid w-fit grid-cols-6 gap-1 rounded-[24px] bg-creme p-1 shadow-md">
          {EMOJIS.map((e) => <button key={e} type="button" aria-pressed={minha === e} onClick={() => void escolher(e)} className={`size-11 rounded-full text-[20px] ${minha === e ? "bg-rosa-fundo" : ""}`}>{mostrar(e)}</button>)}
        </div>
      ) : null}
      {!aberta && n > 0 ? (
        <div className="space-y-2 border-t border-linha pt-2 pb-2">
          {respostas.slice(-2).map((c) => (
            <div key={c.id} className="flex min-w-0 items-start gap-2">
              <Avatar pessoa={pessoas.get(c.autor) ?? null} tamanho={22} />
              <p className="min-w-0 flex-1 break-words text-[13px] leading-snug">
                <b>{c.autor === eu ? "você" : nomeDe(pessoas.get(c.autor))}</b>{" "}
                <TextoComSpoiler texto={c.texto} proprio={c.autor === eu} /> <button type="button" onClick={() => abrirConversa(c.id)} className="ml-1 text-[11px] text-bordo hover:underline">responder</button>
              </p>
            </div>
          ))}
          <button type="button" onClick={() => abrirConversa()} className="inline-flex min-h-8 items-center text-[12px] font-semibold text-bordo">
            {n > 2 ? `ver todos os ${n} comentários` : "ver conversa"}
          </button>
        </div>
      ) : null}
      {aberta ? <FolhaComentarios a={a} pessoa={pessoa} respostaInicial={respostaInicial} aoFechar={() => setAberta(false)} aoAtualizar={setAtualizadas} /> : null}
      {erro ? <p role="alert" className="pb-2 text-[12px] text-erro">não deu para reagir agora.</p> : null}
    </article>
  );
}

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
    const atividades = quem === "todos" ? await feedDeTodos(60, filtro) : await feedDeAmigas(undefined, 60, filtro);
    lembrarLivros(atividades.map((a) => a.livro));
    const unicas = semRepetidas(atividades);
    const conversa = await reacoesDe(atividades.map((a) => a.id));
    const pessoas = await pessoasPorId([...new Set([...atividades.map((a) => a.autor), ...conversa.respostas.map((c) => c.autor)])]).catch(() => new Map<string, PessoaResumo>());
    const sigo = await idsQueSigo().catch(() => null);
    return { eu, quem, filtro, atividades: unicas, pessoas, conversa, sigo };
  }, [eu, versao, quem, filtro]);
  const dados = feed.dados?.eu === eu && feed.dados.quem === quem && feed.dados.filtro === filtro ? feed.dados : undefined;

  useEffect(() => {
    if (!retorno || restaurado.current || !dados || feed.carregando || retorno.quem !== quem || (retorno.filtro ?? "todas") !== filtro) return;
    const indice = dados.atividades.findIndex((a) => a.id === retorno.id);
    if (indice >= limite) {
      setLimite(Math.ceil((indice + 1) / PORCAO) * PORCAO);
      return;
    }
    const frame = requestAnimationFrame(() => {
      const card = document.getElementById(`publicacao-${retorno.id}`);
      if (card) window.scrollTo({ top: window.scrollY + card.getBoundingClientRect().top - retorno.topo, behavior: "instant" });
      restaurado.current = true;
      try { sessionStorage.removeItem(CHAVE_RETORNO); } catch { /* sem armazenamento */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [retorno, dados, feed.carregando, quem, limite, filtro]);

  return (
    <div className="space-y-4">
      <h1 className="sr-only">comunidade</h1>
      <Compor onPublicado={() => setVersao((v) => v + 1)} />
      <div className="space-y-3">
      <div className="flex items-center justify-end">
        <div role="group" aria-label="de quem ver" className="inline-flex rounded-pill border border-linha bg-creme-quente p-1">
          {(["todos", "amigos"] as const).map((q) => (
            <button key={q} type="button" aria-pressed={quem === q} onClick={() => escolher(q)} className={`min-h-7 rounded-pill px-3 text-[12px] capitalize transition-colors ${quem === q ? "bg-bordo font-semibold text-creme" : "font-medium text-cinza hover:text-tinta"}`}>{q}</button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="Tipo de publicação" className="grid grid-cols-5 gap-1">
        {FILTROS_COMUNIDADE.map(f => (
          <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => { setFiltro(f.id); setLimite(PORCAO); }}
            className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11px] min-[375px]:text-[11px] sm:text-[13px] leading-tight transition-colors focus-visible:outline-2 ${filtro === f.id ? "bg-rosa-fundo font-semibold text-bordo" : "font-medium text-cinza hover:text-bordo"}`}>
            <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={ICONES_FILTRO[f.id]} /></svg>
            {f.nome}
          </button>
        ))}
      </div>
      </div>
      {feed.erro ? <ErroOuFalta erro={feed.erro} onTentar={feed.recarregar} /> : !dados ? <Carregando /> : !dados.atividades.length ? (
        filtro !== "todas" ? (
          <Vazio gato="passeio" titulo={<>nada desse tipo por <em className="font-accent">aqui</em></>} texto="ninguém publicou isso ainda.">
            <button type="button" onClick={() => {setFiltro("todas"); setLimite(PORCAO);}} className="min-h-11 px-3 text-[15px] font-semibold text-bordo">ver todas</button>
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
          <ul className="space-y-2">
            {dados.atividades.slice(0, limite).map((a) => (
              <li key={a.id} id={`publicacao-${a.id}`} className="scroll-mt-24">
                <Cartao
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
          {dados.atividades.length > limite ? <button type="button" onClick={() => setLimite((n) => n + PORCAO)} className="flex h-12 w-full items-center justify-center gap-2 text-[15px] font-bold text-bordo"><Estrela className="size-3" />ver mais</button> : null}
        </>
      )}
    </div>
  );
}
