"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import css from "@/components/comunidade/Comunidade.module.css";
import type { RespostasAtualizadas } from "@/components/comunidade/ConversaPublicacao";
import { usePintura } from "@/components/comunidade/cores";
import { Enquete } from "@/components/comunidade/Enquete";
import { Etiqueta } from "@/components/comunidade/Selo";
import { FolhaComentarios } from "@/components/feed/FolhaComentarios";
import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar, BotaoSeguir } from "@/components/social/Pessoas";
import { TextoComSpoiler } from "@/components/Spoiler";
import { lembrarLivros } from "@/lib/catalogo";
import { semMarca } from "@/lib/conversa";
import { EMOJIS } from "@/lib/reacoes";
import { ehSolto, nomeDe, quandoFoi, reagir, useMeuId, type Atividade, type Comentario, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

function Estrelas({ nota }: { nota: number }) {
  return (
    <span role="img" aria-label={`nota ${String(nota).replace(".", ",")} de 5`} className={`${css.estrelas} mt-2 flex items-center gap-1 text-bordo`}>
      {Array.from({ length: 5 }, (_, i) => {
        const cheia = Math.max(0, Math.min(1, nota - i));
        return (
          <span key={i} className="relative block size-4 flex-none">
            <Estrela className="absolute inset-0 size-4 opacity-20" />
            {cheia ? <span className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - cheia) * 100}% 0 0)` }}><Estrela className="block size-4" /></span> : null}
          </span>
        );
      })}
      <span className="ml-1 text-[13px] font-semibold">{String(nota).replace(".", ",")}</span>
    </span>
  );
}

type Reacao = { autor: string; emoji: string };

/**
 * Uma publicação. Sobre um livro (avaliação, trecho, ficha, livro terminado), um cartão na cor da capa;
 * conversa (papo, enquete, indicação, clube), sem cartão, com as últimas respostas à mostra.
 */
export function Publicacao({ a, pessoa, sigo = true, reacoes: iniciais, respostas: iniciaisRespostas, pessoas: iniciaisPessoas, aoAbrir }: { a: Atividade; pessoa: PessoaResumo | null; reacoes: Reacao[]; respostas: Comentario[]; pessoas: Map<string, PessoaResumo>; sigo?: boolean; aoAbrir: () => void }) {
  const eu = useMeuId();
  const [reacoes, setReacoes] = useState(iniciais);
  const [lerTudo, setLerTudo] = useState(false);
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
  const curtiu = reacoes.some((r) => r.autor === eu);
  const nome = a.autor === eu ? "você" : nomeDe(pessoa);
  const encontro = a.livro.id.startsWith("encontro-");
  const [pagina, total] = a.tipo === "progresso" ? (a.texto ?? "").split("/").map(Number) : [0, 0];
  const texto = a.tipo === "progresso" ? null : a.tipo === "clube" ? (a.texto ? semMarca(a.texto) : null) : a.texto;

  /** só o coração: toca para curtir, toca de novo para tirar */
  async function curtir() {
    if (ocupado || !eu) return;
    const antes = reacoes;
    const nova = curtiu ? null : EMOJIS[0];
    setOcupado(true);
    setErro(false);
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
  const router = useRouter();
  const pintura = usePintura(a.livro);
  const longo = (texto?.length ?? 0) > 170 || (texto?.split("\n").length ?? 0) > 4;
  const resposta = n ? `${n} ${n === 1 ? "comentário" : "comentários"}` : "comentar";

  const solta = encontro || ehSolto(a.livro);
  const vivo = !solta && (["avaliou", "ficha", "trecho"].includes(a.tipo) || (a.tipo === "terminou" && !!nota));

  /** tocar em qualquer parte que não seja botão ou link abre a publicação */
  function abrir(e: MouseEvent<HTMLElement>) {
    if ((e.target as Element).closest("a,button,input,textarea,dialog,[role=dialog]") || window.getSelection()?.toString()) return;
    aoAbrir();
    router.push(post);
  }

  const cabeca = (
    <div className="flex items-center gap-3">
      <Link href={perfil} aria-hidden tabIndex={-1}><Avatar pessoa={pessoa} tamanho={36} /></Link>
      <p className="min-w-0 flex-1 leading-tight">
        <span className={`${css.quem} flex items-center gap-2`}>
          <Link href={perfil} className="min-w-0 truncate text-[15px] font-semibold">{nome}</Link>
          {a.autor !== eu && !sigo ? <BotaoSeguir id={a.autor} seguindo={false} mini /> : null}
        </span>
        <Link href={post} onClick={aoAbrir} className="mt-1 block truncate text-[12px] opacity-75"><span className="sr-only">abrir publicação, </span>{quandoFoi(a.criado_em)}{a.clube ? ` · no clube ${a.clube.nome}` : ""}</Link>
      </p>
      <Etiqueta a={a} />
    </div>
  );
  const verMais = longo ? <button type="button" onClick={() => setLerTudo(!lerTudo)} aria-expanded={lerTudo} className="min-h-9 text-[13px] font-semibold opacity-75">{lerTudo ? "ver menos" : "ver mais"}</button> : null;
  const paragrafo = texto ? <p className={`max-w-[68ch] text-[15px] leading-normal break-words whitespace-pre-line ${lerTudo ? "" : "line-clamp-4"}`}>{texto}</p> : null;
  const acoes = (forma: string) => (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => void curtir()} aria-pressed={curtiu} aria-label={curtiu ? "tirar curtida" : "curtir"} className={`flex h-11 min-w-11 items-center justify-center gap-2 rounded-full text-[13px] font-semibold ${forma}`}>
        <svg aria-hidden className={`size-5 ${curtiu ? "pulo-coracao" : ""}`} viewBox="0 0 24 24" fill={curtiu ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.7 7.9 3.6 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.3 3.4 4.2 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" /></svg>
        {reacoes.length || null}
      </button>
      <button type="button" onClick={() => aberta ? setAberta(false) : abrirConversa()} aria-expanded={aberta} aria-label={aberta ? "fechar comentários" : resposta} className={`flex h-11 min-w-11 items-center justify-center gap-2 rounded-full text-[13px] font-semibold ${forma}`}>
        <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z" /></svg>
        {n || null}
      </button>
    </div>
  );
  const fim = <>
    {aberta ? <FolhaComentarios a={a} pessoa={pessoa} respostaInicial={respostaInicial} aoFechar={() => setAberta(false)} aoAtualizar={setAtualizadas} /> : null}
    {erro ? <p role="alert" className="pb-2 text-[13px]">não deu para reagir agora.</p> : null}
  </>;

  // a folha de comentários fica fora do cartão: não herda a cor nem o toque que abre a publicação
  if (vivo) return (<>
    <article style={pintura} onClick={abrir} className={`${css.vivo} cursor-pointer rounded-3xl p-4`}>
      {cabeca}
      {a.tipo === "trecho" ? <>
        <p className={`mt-4 font-accent text-[20px] leading-snug break-words whitespace-pre-line italic ${lerTudo ? "" : "line-clamp-6"}`}>“{texto}”</p>
        {verMais}
        <div className="mt-3 flex items-center justify-between gap-3">
          <Link href={`/livro/${a.livro.id}`} onClick={() => lembrarLivros([a.livro])} className="flex min-w-0 items-center gap-2">
            <CapaAuto livro={a.livro} className="w-7 flex-none [&>span:last-child]:hidden" />
            <span className="line-clamp-2 text-[13px] leading-tight font-semibold">{tituloLimpo(a.livro.titulo)}</span>
          </Link>
          <div className="flex-none">{acoes(`${css.pilula} px-3`)}</div>
        </div>
      </> : <>
        <div className="mt-4 flex gap-4">
          <Link href={`/livro/${a.livro.id}`} onClick={() => lembrarLivros([a.livro])} aria-label={`abrir ${tituloLimpo(a.livro.titulo)}`} className="w-[88px] flex-none -rotate-3 self-start">
            <CapaAuto livro={a.livro} className="w-full !rounded-md shadow-[0_14px_22px_-12px_rgba(40,8,18,.65)]" />
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={`/livro/${a.livro.id}`} onClick={() => lembrarLivros([a.livro])} className="line-clamp-3 text-[20px] leading-snug font-semibold tracking-tight">{tituloLimpo(a.livro.titulo)}</Link>
            <p className="mt-1 truncate text-[13px] opacity-75">{a.livro.autor}</p>
            {nota ? <Estrelas nota={nota} /> : null}
          </div>
        </div>
        {paragrafo ? <div className="mt-3"><ResenhaProtegida className={css.coberta} autor={a.autor} livro={a.livro} marcada={a.livro.spoiler} texto={texto}>{paragrafo}{verMais}</ResenhaProtegida></div> : null}
        <div className="mt-3">{acoes(`${css.pilula} px-4`)}</div>
      </>}
    </article>
    {fim}
  </>);

  return (<>
    <article onClick={abrir} className="cursor-pointer px-1 pt-3">
      {cabeca}
      {texto ? <div className="mt-3">{solta || a.tipo === "clube"
        ? <><p className={`break-words whitespace-pre-line ${solta && !longo ? "text-[17px] leading-snug font-semibold" : "text-[15px] leading-normal"} ${lerTudo ? "" : "line-clamp-6"}`}>{texto}</p>{verMais}</>
        : <ResenhaProtegida autor={a.autor} livro={a.livro} marcada={a.livro.spoiler} texto={texto}>{paragrafo}{verMais}</ResenhaProtegida>}</div> : null}
      {a.livro.pedido === "enquete" && a.livro.opcoes ? <Enquete id={a.id} opcoes={a.livro.opcoes} /> : null}
      {solta ? null : (
        <Link href={`/livro/${a.livro.id}`} onClick={() => lembrarLivros([a.livro])} style={pintura} className={`${css.vivo} mt-3 flex items-center gap-3 rounded-2xl p-2 pr-4`}>
          <CapaAuto livro={a.livro} className="w-10 flex-none [&>span:last-child]:hidden" />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-[15px] leading-tight font-semibold">{tituloLimpo(a.livro.titulo)}</span>
            {pagina ? <>
              {total ? <span aria-hidden className="mt-2 block h-1 overflow-hidden rounded-full bg-current/20"><span className="block h-full rounded-full bg-current" style={{ width: `${pct}%` }} /></span> : null}
              <span className="mt-1 block text-[12px] opacity-80 tabular-nums">{total ? `${pct}% · ` : ""}página {pagina}{total ? ` de ${total}` : ""}</span>
            </> : <span className="mt-1 block truncate text-[12px] opacity-75">{a.livro.autor}</span>}
          </span>
        </Link>
      )}
      {!aberta && n > 0 ? (
        <div className="mt-3 space-y-2">
          {respostas.slice(-2).map((c) => (
            <div key={c.id} className="flex min-w-0 items-start gap-2">
              <Avatar pessoa={pessoas.get(c.autor) ?? null} tamanho={24} />
              <p className="min-w-0 flex-1 pt-1 text-[13px] leading-snug break-words">
                <b className="font-semibold">{c.autor === eu ? "você" : nomeDe(pessoas.get(c.autor))}</b>{" "}
                <TextoComSpoiler texto={c.texto} proprio={c.autor === eu} /> <button type="button" onClick={() => abrirConversa(c.id)} className="ml-1 text-[12px] font-semibold text-bordo">responder</button>
              </p>
            </div>
          ))}
          {n > 2 ? <button type="button" onClick={() => abrirConversa()} className="inline-flex min-h-9 items-center text-[13px] font-semibold text-bordo">ver os {n} comentários</button> : null}
        </div>
      ) : null}
      <div className="mt-1 -ml-3 flex items-center justify-between text-cinza">
        {acoes("px-3")}
        {a.livro.pedido === "indicacao" ? <button type="button" onClick={() => abrirConversa()} className="min-h-11 rounded-full bg-rosa-fundo px-4 text-[13px] font-semibold text-bordo">indicar um livro</button> : null}
      </div>
    </article>
    {fim}
  </>);
}
