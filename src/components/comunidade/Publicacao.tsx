"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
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
import { VALENDO } from "@/lib/ate-aqui";
import { tempoTexto } from "@/lib/progresso-modelo";
import { semMarca } from "@/lib/conversa";
import { EMOJIS } from "@/lib/reacoes";
import { ehSolto, nomeDe, quandoFoi, reagir, useMeuId, type Atividade, type Comentario, type PessoaResumo } from "@/lib/social";
import { dadosBibliograficos } from "@/lib/dados-bibliograficos";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

export function Estrelas({ nota }: { nota: number }) {
  return (
    <span role="img" aria-label={`nota ${String(nota).replace(".", ",")} de 5`} className="mt-1 flex items-center gap-1">
      {Array.from({ length: 5 }, (_, i) => {
        const cheia = Math.max(0, Math.min(1, nota - i));
        return (
          <span key={i} className="relative block size-3 flex-none">
            <Estrela className="absolute inset-0 size-3 opacity-25" />
            {cheia ? <span className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - cheia) * 100}% 0 0)` }}><Estrela className="block size-3" /></span> : null}
          </span>
        );
      })}
      <span className="ml-1 text-[12px] font-semibold">{String(nota).replace(".", ",")}</span>
    </span>
  );
}

type Reacao = { autor: string; emoji: string };

/** o tempo curto que cabe ao lado do nome: 20 min, 3 h, ontem, 12 de dez */
export function tempoCurto(iso: string) {
  return quandoFoi(iso).replace(/^há /, "").replace(/ horas?$/, " h");
}

/** o livro da publicação numa faixa baixa, na cor da capa, com a nota ou o progresso */
export function FaixaDoLivro({ a }: { a: Pick<Atividade, "tipo" | "livro" | "nota" | "texto"> }) {
  const pintura = usePintura(a.livro);
  const [pagina, total] = a.tipo === "progresso" ? (a.texto ?? "").split("/").map(Number) : [0, 0];
  const pct = total ? Math.min(100, Math.round((pagina / total) * 100)) : 0;
  const nota = a.tipo === "avaliou" || a.tipo === "terminou" ? Number(a.nota) || 0 : 0;
  const valendo = VALENDO[(a.livro.valendo ?? 0) - 1];
  const ponto = a.livro.ponto;
  return (
    <Link href={`/livro/${a.livro.id}`} onClick={() => lembrarLivros([a.livro])} style={pintura} className={`${css.vivo} mt-2 flex items-center gap-3 rounded-2xl p-2 pr-3`}>
      <CapaAuto livro={a.livro} className="w-9 flex-none [&>span:last-child]:hidden" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[13px] leading-tight font-semibold">{tituloLimpo(a.livro.titulo)}</span>
        {valendo ? (
          <span className="mt-1 flex items-center gap-2">
            <Estrela className={["size-3", "size-4", "size-5", "size-6"][a.livro.valendo! - 1]} />
            <span className="min-w-0"><span className="block font-accent text-[17px] leading-none italic">{valendo}</span>{ponto ? <span className="mt-0.5 block text-[11px]">{ponto.unidade === "pagina" ? `até a página ${ponto.valor}` : ponto.unidade === "capitulo" ? `até o capítulo ${ponto.valor}` : `até ${tempoTexto(ponto.valor)}`}</span> : null}</span>
          </span>
        ) : nota ? <Estrelas nota={nota} /> : pagina ? (
          <span className="mt-1 flex items-center gap-2 text-[12px] font-semibold tabular-nums">
            {total ? <><span aria-hidden className="block h-1 flex-1 overflow-hidden rounded-full bg-current/20"><span className="block h-full rounded-full bg-current" style={{ width: `${pct}%` }} /></span>{pct}%</> : `página ${pagina}`}
          </span>
        ) : a.livro.autor ? <span className="mt-1 block truncate text-[11px] opacity-75">{a.livro.autor}</span> : null}
      </span>
      <svg aria-hidden className="size-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
    </Link>
  );
}

/**
 * Uma publicação: a foto e uma linha fina na lateral, o texto e, se tem livro,
 * uma faixa baixa na cor da capa com o título e a nota ou o progresso.
 */
export function Publicacao({ a, pessoa, sigo = true, reacoes: iniciais, outrasCurtidas = 0, totalRespostas, respostas: iniciaisRespostas, pessoas: iniciaisPessoas, aoAbrir, inteira, fora = false, fixada = false, menu }: { a: Atividade; pessoa: PessoaResumo | null; reacoes: Reacao[]; /** curtidas além das que vieram em `reacoes` */ outrasCurtidas?: number; /** quando `respostas` traz só as últimas */ totalRespostas?: number; respostas: Comentario[]; pessoas: Map<string, PessoaResumo>; sigo?: boolean; aoAbrir: () => void; /** na página da publicação: o texto todo, e comentar leva ao campo */ inteira?: () => void; /** fora da comunidade (perfil): voltar leva de volta para lá */ fora?: boolean; fixada?: boolean; menu?: ReactNode }) {
  const eu = useMeuId();
  const [reacoes, setReacoes] = useState(iniciais);
  const [lerTudo, setLerTudo] = useState(!!inteira);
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
  // só volta ao que veio do banco quando o banco mudou: a lista crescer não desfaz a curtida recém-dada
  const doBanco = iniciais.map((r) => r.autor + r.emoji).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setReacoes(iniciais), [doBanco]);
  const curtiu = reacoes.some((r) => r.autor === eu);
  const nome = a.autor === eu ? "você" : nomeDe(pessoa);
  const encontro = a.livro.id.startsWith("encontro-");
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
  const n = atualizadas ? respostas.length : totalRespostas ?? respostas.length;
  const post = `/atividade/${a.id}${fora ? "" : "?de=comunidade"}`;
  const router = useRouter();
  const pintura = usePintura(a.livro);
  const longo = (texto?.length ?? 0) > 170 || (texto?.split("\n").length ?? 0) > 4;
  // "ver mais" só quando sobra texto escondido nesta largura de tela
  const [caixa, setCaixa] = useState<HTMLElement | null>(null);
  const [cortado, setCortado] = useState(false);
  useEffect(() => {
    if (!caixa || lerTudo) return;
    const olho = new ResizeObserver(() => setCortado(caixa.scrollHeight > caixa.clientHeight + 6));
    olho.observe(caixa);
    return () => olho.disconnect();
  }, [caixa, lerTudo, texto]);
  const resposta = n ? `${n} ${n === 1 ? "comentário" : "comentários"}` : "comentar";

  const solta = encontro || ehSolto(a.livro);

  /** tocar em qualquer parte que não seja botão ou link abre a publicação */
  function abrir(e: MouseEvent<HTMLElement>) {
    if (inteira || (e.target as Element).closest("a,button,input,textarea,dialog,[role=dialog]") || window.getSelection()?.toString()) return;
    aoAbrir();
    router.push(post);
  }

  const verMais = !inteira && (cortado || lerTudo) ? <button type="button" onClick={() => setLerTudo(!lerTudo)} aria-expanded={lerTudo} className="min-h-9 text-[13px] font-semibold text-cinza">{lerTudo ? "ver menos" : "ver mais"}</button> : null;
  const corpo = texto ? <><p ref={setCaixa} className={`break-words whitespace-pre-line ${inteira ? "text-[15px]" : "text-[13px]"} leading-normal ${solta && !longo ? "font-semibold" : ""} ${lerTudo ? "" : "line-clamp-4"}`}>{texto}</p>{verMais}</> : null;
  const botao = "flex h-11 min-w-11 items-center gap-2 text-[13px] font-semibold";
  const faixa = inteira ? <div className="lg:hidden"><FaixaDoLivro a={a} /></div> : <FaixaDoLivro a={a} />;

  // a folha de comentários fica fora da publicação: não herda o toque que abre a página dela
  return (<>
    {fixada ? <p className="mb-1 flex items-center gap-1 pl-8 text-[12px] font-semibold text-cinza"><svg aria-hidden className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4h6l-1 6 3 3H7l3-3-1-6zM12 13v7" /></svg>fixada</p> : null}
    <article onClick={abrir} className={`flex gap-3 text-texto-post ${inteira ? "" : "cursor-pointer"}`}>
      <div className="flex flex-none flex-col items-center">
        <Link href={perfil} aria-hidden tabIndex={-1}><Avatar pessoa={pessoa} tamanho={36} /></Link>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex min-h-7 items-center gap-2">
          <Link href={perfil} className="min-w-0 truncate text-[13px] font-semibold">{nome}</Link>
          <Link href={post} onClick={aoAbrir} className="flex-none text-[11px] text-cinza"><span className="sr-only">abrir publicação, </span>{tempoCurto(a.criado_em)}</Link>
          {a.autor !== eu && !sigo ? <BotaoSeguir id={a.autor} seguindo={false} mini /> : null}
          <span className="ml-auto flex-none"><Etiqueta a={a} /></span>
        </div>
        {a.clube ? <p className="truncate text-[12px] text-cinza">no clube {a.clube.nome}</p> : null}
        {a.tipo === "trecho" && texto ? <Citacao a={a} texto={texto} lerTudo={lerTudo} verMais={verMais} pintura={pintura} medir={setCaixa} inteira={!!inteira} />
          : <>
            {corpo ? <div className="mt-1">{solta || a.tipo === "clube" ? corpo : <ResenhaProtegida autor={a.autor} livro={a.livro} marcada={a.livro.spoiler} texto={texto}>{corpo}</ResenhaProtegida>}</div> : null}
            {a.livro.pedido === "enquete" && a.livro.opcoes ? <Enquete id={a.id} opcoes={a.livro.opcoes} /> : null}
            {solta ? null : faixa}
          </>}
        {solta && !inteira && !aberta && n > 0 ? (
          <div className="mt-2 space-y-1">
            {respostas.slice(-2).map((c) => (
              <div key={c.id} className="flex min-w-0 items-start gap-2">
                <Avatar pessoa={pessoas.get(c.autor) ?? null} tamanho={24} />
                <p className="min-w-0 flex-1 pt-1 text-[13px] leading-snug break-words">
                  <b className="font-semibold">{c.autor === eu ? "você" : nomeDe(pessoas.get(c.autor))}</b>{" "}
                  <TextoComSpoiler texto={c.texto} proprio={c.autor === eu} /> <button type="button" onClick={() => abrirConversa(c.id)} className="ml-1 text-[12px] font-semibold text-bordo">responder</button>
                </p>
              </div>
            ))}
          </div>
        ) : null}
        <div className="flex items-center gap-2 text-cinza">
          <button type="button" onClick={() => void curtir()} aria-pressed={curtiu} aria-label={curtiu ? "tirar curtida" : "curtir"} className={`${botao} ${curtiu ? "text-bordo" : ""}`}>
            <svg aria-hidden className={`size-5 ${curtiu ? "pulo-coracao" : ""}`} viewBox="0 0 24 24" fill={curtiu ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.7 7.9 3.6 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.3 3.4 4.2 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" /></svg>
            {outrasCurtidas + reacoes.length || null}
          </button>
          <button type="button" onClick={() => inteira ? inteira() : aberta ? setAberta(false) : abrirConversa()} aria-expanded={aberta} aria-label={aberta ? "fechar comentários" : resposta} className={botao}>
            <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z" /></svg>
            {n || null}
          </button>
          {!solta && a.autor !== eu && a.livro.pedido !== "indicacao" ? <QueroLer livro={a.livro} /> : null}
          {a.livro.pedido === "indicacao" ? <button type="button" onClick={() => inteira ? inteira() : abrirConversa()} className="ml-auto min-h-9 rounded-full bg-rosa-fundo px-4 text-[13px] font-semibold text-bordo">indicar um livro</button> : null}
          {menu ? <span className="ml-auto">{menu}</span> : null}
        </div>
        {erro ? <p role="alert" className="pb-2 text-[13px] text-erro">não deu para reagir agora.</p> : null}
      </div>
    </article>
    {aberta ? <FolhaComentarios a={a} pessoa={pessoa} respostaInicial={respostaInicial} aoFechar={() => setAberta(false)} aoAtualizar={setAtualizadas} /> : null}
  </>);
}

/** guardar o livro da publicação sem sair do feed */
function QueroLer({ livro }: { livro: Atividade["livro"] }) {
  const guardado = usePerfil((s) => s.livros.some((l) => l.id === livro.id || (l.titulo ?? "").trim().toLowerCase() === livro.titulo.trim().toLowerCase()));
  const guardar = usePerfil((s) => s.guardarLivro);
  return (
    <button type="button" disabled={guardado} onClick={() => guardar({ ...dadosBibliograficos(livro), status: "quero" })} aria-label={guardado ? "já está na sua estante" : `quero ler ${tituloLimpo(livro.titulo)}`} className="ml-1 flex h-11 items-center gap-2 text-[13px] font-semibold text-bordo disabled:text-cinza">
      <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill={guardado ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M6 4h12v16l-6-4-6 4z" /></svg>
      {guardado ? "na estante" : "quero ler"}
    </button>
  );
}

/** o trecho marcado de leve na cor da capa e, embaixo, o livro na mesma faixa das outras publicações */
function Citacao({ a, texto, lerTudo, verMais, pintura, medir, inteira }: { inteira: boolean; a: Atividade; texto: string; lerTudo: boolean; verMais: ReactNode; pintura: CSSProperties; medir: (el: HTMLElement | null) => void }) {
  return (
    <div className="mt-1">
      <p ref={medir} style={pintura} className={`font-accent text-texto-post ${inteira ? "text-[15px]" : "text-[13px]"} leading-normal break-words whitespace-pre-line italic ${lerTudo ? "" : "line-clamp-6"}`}><span className={css.grifo}>{texto}</span></p>
      {verMais}
      <div className={inteira ? "lg:hidden" : ""}><FaixaDoLivro a={a} /></div>
    </div>
  );
}
