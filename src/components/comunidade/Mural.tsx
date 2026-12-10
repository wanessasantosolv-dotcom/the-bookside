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

  return (
    <article className="rounded-[20px] border border-linha bg-creme-quente p-3.5">
      <div className="flex items-center gap-2.5">
        <Link href={pessoa?.usuario ? `/u/${pessoa.usuario}` : "/pessoas"} aria-hidden tabIndex={-1}><Avatar pessoa={pessoa} tamanho={34} /></Link>
        <p className="min-w-0 flex-1 text-[14px] leading-tight">
          <b>{nome}</b> {a.tipo === "clube" ? "no clube" : a.tipo === "progresso" ? "está lendo" : verbo[a.tipo]}
          <span className="block text-[12px] text-cinza">{quandoFoi(a.criado_em)}{a.clube ? ` · ${a.clube.nome}` : ""}</span>
        </p>
      </div>
      {encontro ? null : (
        <Link href={`/livro/${a.livro.id}`} onClick={() => lembrarLivros([a.livro])} className="mt-3 flex gap-3">
          <CapaAuto livro={a.livro} className="w-14 flex-none [&>span:last-child]:hidden" />
          <span className="min-w-0 self-center">
            <span className="line-clamp-2 font-revista text-[18px] leading-tight">{a.livro.titulo}</span>
            <span className="mt-0.5 block truncate text-[12px] text-cinza">{a.livro.autor}</span>
            {a.nota ? <span role="img" aria-label={`nota ${String(a.nota).replace(".", ",")} de 5`} className="mt-1 block text-[14px] text-bordo">{"★".repeat(Math.floor(Number(a.nota)))}{Number(a.nota) % 1 ? "½" : ""}</span> : null}
            {pagina ? <span className="mt-1 block text-[12px] text-cinza">página {pagina}{total ? ` de ${total}` : ""}</span> : null}
          </span>
        </Link>
      )}
      {texto ? <Link href={`/atividade/${a.id}`} className="mt-2.5 line-clamp-4 text-[14px] leading-[21px] break-words whitespace-pre-line">{texto}</Link> : null}
      {escolhendo ? (
        <div role="group" aria-label="escolher reação" className="mt-2.5 flex justify-end gap-1">
          {EMOJIS.map((e) => <button key={e} type="button" aria-pressed={minha === e} onClick={() => void escolher(e)} className={`size-11 rounded-full text-[20px] ${minha === e ? "bg-papel ring-1 ring-bordo" : ""}`}>{mostrar(e)}</button>)}
        </div>
      ) : null}
      <div className="mt-2.5 flex items-center gap-2 border-t border-linha pt-2">
        <Link href={`/atividade/${a.id}`} className="flex h-11 min-w-0 flex-1 items-center rounded-full bg-creme px-4 text-[13px] text-cinza">
          <span className="truncate">{a.autor === eu ? "responder" : `responder ${nome.split(" ")[0]}`}{respostas ? ` · ${respostas}` : ""}</span>
        </Link>
        {usados.length ? <span className="flex-none text-[13px] text-cinza" aria-label={`${reacoes.length} ${reacoes.length === 1 ? "reação" : "reações"}`}>{usados.map(mostrar).join("")} {reacoes.length}</span> : null}
        <button type="button" aria-label={minha ? `sua reação: ${mostrar(minha)}. trocar` : "reagir"} aria-expanded={escolhendo} onClick={() => setEscolhendo(!escolhendo)} className="grid size-11 flex-none place-items-center rounded-full text-[20px] text-cinza hover:bg-papel">
          {minha ? mostrar(minha) : (
            <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></svg>
          )}
        </button>
      </div>
      {erro ? <p role="alert" className="mt-1 text-[12px] text-erro">não deu para reagir agora.</p> : null}
    </article>
  );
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
    const [pessoas, conversa] = await Promise.all([
      pessoasPorId(atividades.map((a) => a.autor)),
      reacoesDe(atividades.map((a) => a.id)),
    ]);
    return { eu, quem, atividades, pessoas, conversa };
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
          <ul className="space-y-3">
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
