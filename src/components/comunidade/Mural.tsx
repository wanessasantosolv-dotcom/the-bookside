"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { FileiraEmAlta } from "@/components/descobrir/EmAlta";
import { Publicar } from "@/components/feed/Publicar";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { lembrarLivros } from "@/lib/catalogo";
import { semMarca } from "@/lib/conversa";
import { feedDeAmigas, feedDeTodos, nomeDe, pessoasPorId, quandoFoi, reacoesDe, reagir, useConsulta, useMeuId, verbo, type Atividade, type PessoaResumo } from "@/lib/social";

const EMOJIS = ["♥", "😭", "😂", "😮", "🔥"] as const;
const mostrar = (e: string) => (e === "♥" ? "❤️" : e);
const PORCAO = 12;

type Reacao = { autor: string; emoji: string };

/** uma publicação: quem, o livro, o texto e uma linha só para responder e reagir */
function Cartao({ a, pessoa, reacoes: iniciais, respostas }: { a: Atividade; pessoa: PessoaResumo | null; reacoes: Reacao[]; respostas: number }) {
  const eu = useMeuId();
  const [reacoes, setReacoes] = useState(iniciais);
  const [escolhendo, setEscolhendo] = useState(false);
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
  const livro = `/livro/${a.livro.id}`;
  const lembrar = () => lembrarLivros([a.livro]);
  const capa = (classe: string) => (encontro ? null : (
    <Link href={livro} onClick={lembrar} aria-label={a.livro.titulo} className={`block flex-none ${classe}`}><CapaAuto livro={a.livro} className="w-full shadow-lg [&>span:last-child]:hidden" /></Link>
  ));
  const nomeDoLivro = (classe = "text-[19px]") => (encontro ? null : (
    <Link href={livro} onClick={lembrar} className="block min-w-0">
      <span className={`line-clamp-2 font-revista leading-tight ${classe}`}>{a.livro.titulo}</span>
      <span className="mt-0.5 block truncate text-[12px] opacity-70">{a.livro.autor}</span>
    </Link>
  ));
  const escrito = (classe = "text-[14px] leading-[21px]") => (texto ? <Link href={`/atividade/${a.id}`} className={`line-clamp-4 break-words whitespace-pre-line ${classe}`}>{texto}</Link> : null);
  const pct = total ? Math.min(100, Math.round((pagina / total) * 100)) : 0;
  const nota = Number(a.nota) || 0;

  // cada tipo de publicação tem o seu desenho
  const tom = a.tipo === "comecou" ? "inverso bg-bordo text-creme" : a.tipo === "avaliou" || a.tipo === "terminou" ? "bg-manteiga/20" : a.tipo === "quer" ? "bg-rosa-fundo" : "bg-creme-quente";
  const acao = a.tipo === "clube" ? "no clube" : a.tipo === "progresso" ? "está lendo" : a.tipo === "comecou" ? "abriu um livro novo" : verbo[a.tipo];

  const miolo =
    a.tipo === "progresso" ? (
      <>
        <div className="flex gap-3">{capa("w-14")}<div className="min-w-0 self-center">{nomeDoLivro()}</div></div>
        <div className="mt-4 flex items-center gap-3">
          <div role="img" aria-label={`página ${pagina}${total ? ` de ${total}` : ""}`} className="relative h-6 min-w-0 flex-1">
            <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-linha" />
            <span className="absolute top-1/2 left-0 h-1.5 -translate-y-1/2 rounded-full bg-bordo" style={{ width: `${pct}%` }} />
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${Math.max(3, Math.min(97, pct))}%` }}><Estrela className="block size-5 text-bordo" /></span>
          </div>
          {total ? <span className="flex-none font-revista text-[24px] leading-none text-bordo tabular-nums">{pct}%</span> : null}
        </div>
        <p className="mt-1 text-[12px] text-cinza">página {pagina}{total ? ` de ${total}` : ""}</p>
      </>
    ) : a.tipo === "avaliou" || a.tipo === "terminou" ? (
      <>
        <div className="flex gap-4">
          {capa("w-[76px] -rotate-3")}
          <div className="min-w-0 self-center">
            {nota ? <span role="img" aria-label={`nota ${String(nota).replace(".", ",")} de 5`} className="mb-1 flex items-center gap-1 text-bordo">{Array.from({ length: 5 }, (_, i) => <Estrela key={i} className={`size-[18px] ${i < Math.round(nota) ? "" : "opacity-20"}`} />)}{nota % 1 ? <span className="ml-1 text-[12px] font-bold">{String(nota).replace(".", ",")}</span> : null}</span> : <span className="mb-1.5 inline-block -rotate-2 rounded-md border-2 border-bordo px-2 text-[11px] font-bold tracking-[.12em] text-bordo uppercase">lido</span>}
            {nomeDoLivro("text-[20px]")}
          </div>
        </div>
        {texto ? <div className="mt-3">{escrito("font-revista text-[17px] leading-snug italic")}</div> : null}
      </>
    ) : a.tipo === "comecou" ? (
      <div className="relative flex items-end gap-4">
        <div className="min-w-0 flex-1">{nomeDoLivro("text-[24px]")}</div>
        <Estrela className="absolute -top-8 right-1 size-7 text-manteiga" />
        <Estrela className="absolute top-0 right-[104px] size-3 text-manteiga opacity-70" />
        {capa("w-[84px] rotate-3")}
      </div>
    ) : a.tipo === "trecho" ? (
      <>
        <span aria-hidden className="block h-6 font-revista text-[56px] leading-none text-bordo">“</span>
        {escrito("font-revista text-[20px] leading-snug italic")}
        <div className="mt-3 flex items-center gap-2.5">{capa("w-9")}{nomeDoLivro("text-[15px]")}</div>
      </>
    ) : a.tipo === "quer" ? (
      <div className="flex items-center gap-4">
        {capa("w-14")}
        <div className="min-w-0 flex-1">{nomeDoLivro()}</div>
        <svg aria-hidden width="26" height="40" viewBox="0 0 26 40" className="-mt-10 flex-none self-start text-bordo"><path fill="currentColor" d="M2 0h22v38l-11-8-11 8z" /></svg>
      </div>
    ) : (
      <>
        {escrito("text-[15px] leading-[22px]")}
        {encontro ? null : <div className={`flex items-center gap-3 ${texto ? "mt-3" : ""}`}>{capa("w-11")}{nomeDoLivro("text-[16px]")}</div>}
      </>
    );

  return (
    <article className={`overflow-hidden rounded-[24px] p-4 ${tom}`}>
      <div className="mb-4 flex items-center gap-2.5">
        <Link href={perfil} aria-hidden tabIndex={-1}><Avatar pessoa={pessoa} tamanho={34} /></Link>
        <p className="min-w-0 flex-1 text-[14px] leading-tight">
          <b>{nome}</b> {acao}
          <span className="block text-[12px] opacity-65">{quandoFoi(a.criado_em)}{a.clube ? ` · ${a.clube.nome}` : ""}</span>
        </p>
      </div>
      {miolo}
      <div className="mt-3 flex items-center gap-1">
        <Link href={`/atividade/${a.id}`} aria-label={respostas ? `${respostas} ${respostas === 1 ? "comentário" : "comentários"}` : "comentar"} className="-ml-2 flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] font-bold">
          <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z" /></svg>
          {respostas || null}
        </Link>
        <button type="button" aria-label={minha ? `sua reação: ${mostrar(minha)}. trocar` : "reagir"} aria-expanded={escolhendo} onClick={() => setEscolhendo(!escolhendo)} className="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] font-bold">
          {minha ? <span className="text-[20px]">{mostrar(minha)}</span> : (
            <svg aria-hidden width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></svg>
          )}
        </button>
        {usados.length ? <span className="text-[13px] opacity-75" aria-label={`${reacoes.length} ${reacoes.length === 1 ? "reação" : "reações"}`}>{usados.map(mostrar).join("")} {reacoes.length}</span> : null}
      </div>
      {escolhendo ? (
        <div role="group" aria-label="escolher reação" className="surgir mt-1 flex w-fit gap-0.5 rounded-full bg-creme p-1 text-ameixa shadow-md">
          {EMOJIS.map((e) => <button key={e} type="button" aria-pressed={minha === e} onClick={() => void escolher(e)} className={`size-11 rounded-full text-[22px] ${minha === e ? "bg-rosa-fundo" : ""}`}>{mostrar(e)}</button>)}
        </div>
      ) : null}
      {erro ? <p role="alert" className="mt-1 text-[12px] text-erro">não deu para reagir agora.</p> : null}
    </article>
  );
}

/** a mesma novidade publicada duas vezes (ex.: nota ajustada) aparece uma só */
function semRepetidas(lista: Atividade[]) {
  const vistas = new Set<string>();
  return lista.filter((a) => {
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
      <div className="flex items-center justify-between gap-3">
        <div role="group" aria-label="de quem ver" className="flex">
          {(["todos", "amigos"] as const).map((q) => (
            <button key={q} type="button" aria-pressed={quem === q} onClick={() => escolher(q)} className={`h-11 rounded-full px-4 text-[13px] font-bold ${quem === q ? "bg-ameixa text-creme" : "text-cinza"}`}>{q}</button>
          ))}
        </div>
        <Publicar discreto onPublicado={() => setVersao((v) => v + 1)} />
      </div>
      {feed.erro ? <ErroOuFalta erro={feed.erro} onTentar={feed.recarregar} /> : !dados ? <Carregando /> : !dados.atividades.length ? (
        <p className="py-6 text-[15px] text-cinza">
          {quem === "todos" ? "ninguém publicou nada ainda. que tal começar?" : <>quando seus amigos publicarem, aparece aqui. <Link href="/pessoas" className="font-bold text-bordo">encontrar pessoas</Link></>}
        </p>
      ) : (
        <>
          <FileiraEmAlta atividades={dados.atividades} />
          <ul className="space-y-4">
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
