"use client";

import { ComentariosNoFeed } from "@/components/feed/ItemFeed";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Compor } from "@/components/comunidade/Compor";
import { Enquete } from "@/components/comunidade/Enquete";
import { Selo } from "@/components/comunidade/Selo";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { lembrarLivros } from "@/lib/catalogo";
import { semMarca } from "@/lib/conversa";
import { EMOJIS, mostrar } from "@/lib/reacoes";
import { ehSolto, feedDeAmigas, feedDeTodos, nomeDe, pessoasPorId, quandoFoi, reacoesDe, reagir, useConsulta, useMeuId, type Atividade, type PessoaResumo } from "@/lib/social";

const PORCAO = 12;

type Reacao = { autor: string; emoji: string };

/** uma publicação: quem, o livro, o texto e uma linha só para responder e reagir */
function Cartao({ a, pessoa, reacoes: iniciais, respostas }: { a: Atividade; pessoa: PessoaResumo | null; reacoes: Reacao[]; respostas: number }) {
  const eu = useMeuId();
  const [reacoes, setReacoes] = useState(iniciais);
  const [escolhendo, setEscolhendo] = useState(false);
  const [comentando, setComentando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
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
  const resposta = respostas ? `${respostas} ${respostas === 1 ? "comentário" : "comentários"}` : "comentar";

  // o cartão é o mesmo para tudo; o que muda é o selo e o que vai dentro da caixinha do livro
  return (
    <article className="rounded-[18px] bg-creme-quente px-3 pt-3 pb-1">
      <div className="flex items-center gap-2.5">
        <Link href={perfil} aria-hidden tabIndex={-1}><Avatar pessoa={pessoa} tamanho={30} /></Link>
        <p className="min-w-0 flex-1 leading-tight">
          <b className="block truncate text-[13px]">{nome}</b>
          <span className="block truncate text-[11px] text-cinza">{quandoFoi(a.criado_em)}{a.clube ? ` · no clube ${a.clube.nome}` : ""}</span>
        </p>
        <Selo a={a} />
      </div>
      {texto ? (
        <Link href={`/atividade/${a.id}`} className={`mt-2 line-clamp-4 text-[13px] leading-5 break-words whitespace-pre-line ${a.tipo === "trecho" ? "font-revista italic" : ""}`}>
          {a.tipo === "trecho" ? `“${texto}”` : texto}
        </Link>
      ) : null}
      {a.livro.pedido === "enquete" && a.livro.opcoes ? <Enquete id={a.id} opcoes={a.livro.opcoes} /> : null}
      {a.livro.pedido === "indicacao" ? <Link href={`/atividade/${a.id}`} className="mt-2 inline-flex min-h-9 items-center rounded-full border border-bordo px-3.5 text-[12px] font-bold text-bordo">indicar um livro</Link> : null}
      {encontro || ehSolto(a.livro) ? null : (
        <Link href={`/livro/${a.livro.id}`} onClick={() => lembrarLivros([a.livro])} className="mt-2 flex items-center gap-2.5 rounded-[12px] border border-linha p-2">
          <CapaAuto livro={a.livro} className="w-10 flex-none [&>span:last-child]:hidden" />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-revista text-[14px] leading-tight">{a.livro.titulo}</span>
            <span className="block truncate text-[11px] text-cinza">{a.livro.autor}</span>
            {nota ? (
              <span role="img" aria-label={`nota ${String(nota).replace(".", ",")} de 5`} className="mt-1 flex items-center gap-0.5 text-bordo">
                {Array.from({ length: 5 }, (_, i) => <Estrela key={i} className={`size-3.5 ${i < Math.round(nota) ? "" : "opacity-20"}`} />)}
                <span className="ml-1 text-[11px] font-bold">{String(nota).replace(".", ",")}</span>
              </span>
            ) : null}
            {pagina ? (
              <span className="mt-1 block">
                {total ? (
                  <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${pct}%` }} /></span>
                ) : null}
                <span className="mt-0.5 block text-[11px] text-cinza tabular-nums">{total ? <><b className="text-bordo">{pct}%</b> · </> : null}página {pagina}{total ? ` de ${total}` : ""}</span>
              </span>
            ) : null}
          </span>
        </Link>
      )}
      <div className="flex items-center justify-end gap-1">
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
        <button type="button" onClick={() => { setEscolhendo(false); setComentando((v) => !v); }} aria-expanded={comentando} aria-label={resposta} className="-mr-2 flex h-10 min-w-10 items-center justify-center gap-1 rounded-full px-2 text-[12px] font-bold text-cinza">
          {respostas || null}
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z" /></svg>
        </button>
      </div>
      {escolhendo ? (
        <div role="group" aria-label="escolher reação" className="surgir mb-2 ml-auto grid w-fit grid-cols-6 gap-0.5 rounded-[22px] bg-creme p-1 shadow-md">
          {EMOJIS.map((e) => <button key={e} type="button" aria-pressed={minha === e} onClick={() => void escolher(e)} className={`size-11 rounded-full text-[20px] ${minha === e ? "bg-rosa-fundo" : ""}`}>{mostrar(e)}</button>)}
        </div>
      ) : null}
      {comentando ? <div className="pb-2"><ComentariosNoFeed a={a} /></div> : null}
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
    .filter((a) => !(inicioNoClube(a) && abertos.has(chaveDeInicio(a))))
    .map((a) => (a.tipo === "comecou" && doClube.get(chaveDeInicio(a)) ? { ...a, clube: doClube.get(chaveDeInicio(a)) } : a));
  return unidas.filter((a) => {
    if (a.tipo === "post" || a.tipo === "clube" || a.tipo === "trecho" || a.tipo === "ficha") return true;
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
  const [quem, setQuem] = useState<"todos" | "amigos">(() => {
    try {
      return localStorage.getItem("bookside-feed-quem") === "amigos" ? "amigos" : "todos";
    } catch {
      return "todos";
    }
  });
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
    const atividades = quem === "todos" ? await feedDeTodos(60) : await feedDeAmigas(undefined, 60);
    lembrarLivros(atividades.map((a) => a.livro));
    const unicas = semRepetidas(atividades);
    const [pessoas, conversa] = await Promise.all([
      pessoasPorId(atividades.map((a) => a.autor)),
      reacoesDe(atividades.map((a) => a.id)),
    ]);
    return { eu, quem, atividades: unicas, pessoas, conversa };
  }, [eu, versao, quem]);
  const dados = feed.dados?.eu === eu && feed.dados.quem === quem ? feed.dados : undefined;

  return (
    <div className="space-y-4">
      <h1 className="sr-only">comunidade</h1>
      <Compor onPublicado={() => setVersao((v) => v + 1)} />
      <div className="flex items-center gap-3">
        <div role="group" aria-label="de quem ver" className="ml-auto inline-flex rounded-pill border border-linha bg-creme-quente p-1">
          {(["todos", "amigos"] as const).map((q) => (
            <button key={q} type="button" aria-pressed={quem === q} onClick={() => escolher(q)} className={`min-h-9 rounded-pill px-5 text-[13px] capitalize transition-colors ${quem === q ? "bg-tinta font-semibold text-creme" : "font-medium text-cinza hover:text-tinta"}`}>{q}</button>
          ))}
        </div>
      </div>
      {feed.erro ? <ErroOuFalta erro={feed.erro} onTentar={feed.recarregar} /> : !dados ? <Carregando /> : !dados.atividades.length ? (
        <p className="py-6 text-[15px] text-cinza">
          {quem === "todos" ? "ninguém publicou nada ainda. que tal começar?" : <>quando seus amigos publicarem, aparece aqui. <Link href="/pessoas" className="font-bold text-bordo">encontrar pessoas</Link></>}
        </p>
      ) : (
        <>
          <ul className="space-y-2">
            {dados.atividades.slice(0, limite).map((a) => (
              <li key={a.id}>
                <Cartao
                  a={a}
                  pessoa={dados.pessoas.get(a.autor) ?? null}
                  reacoes={dados.conversa.curtidas.filter((c) => c.atividade_id === a.id).map((c) => ({ autor: c.autor, emoji: c.emoji ?? "♥" }))}
                  respostas={dados.conversa.respostas.filter((r) => r.atividade_id === a.id).length}
                />
              </li>
            ))}
          </ul>
          {dados.atividades.length > limite ? <button type="button" onClick={() => setLimite((n) => n + PORCAO)} className="flex h-12 w-full items-center justify-center gap-2 text-[14px] font-bold text-bordo"><Estrela className="size-3" />ver mais</button> : null}
        </>
      )}
    </div>
  );
}
