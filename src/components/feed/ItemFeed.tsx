"use client";

import { VALENDO } from "@/lib/ate-aqui";
import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import { EscolhaDeSpoiler, TextoComSpoiler } from "@/components/Spoiler";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import { FolhaComentarios } from "@/components/feed/FolhaComentarios";
import { lembrarLivros } from "@/lib/catalogo";
import { comPagina, semMarca } from "@/lib/conversa";
import { comentar, comentariosDe, curtir, ehSolto, nomeDe, pessoasPorId, quandoFoi, useMeuId, verbo, type Atividade, type Comentario, type LivroAtividade, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/*
 * Uma publicação do feed. Lê-se como frase e ocupa só o que precisa: mudar de página
 * são duas linhas; resenha e trecho ganham o texto. A conversa abre ali mesmo.
 */

const perfilDe = (p: PessoaResumo | null) => (p?.usuario ? `/u/${p.usuario}` : "/pessoas");
const acao = "flex h-11 min-w-11 items-center gap-2 pr-4 text-[15px] font-medium tabular-nums";

function LinkLivro({ livro, href, children, className }: { livro: LivroAtividade; href?: string; children: ReactNode; className?: string }) {
  return <Link href={href ?? `/livro/${livro.id}`} onClick={() => lembrarLivros([livro])} className={className}>{children}</Link>;
}

function Nota({ nota }: { nota: number }) {
  return (
    <span role="img" aria-label={`nota ${String(nota).replace(".", ",")} de 5`} className="mt-2 flex gap-1 text-bordo">
      {[0, 1, 2, 3, 4].map((i) => {
        const cheia = Math.max(0, Math.min(1, nota - i));
        return (
          <span key={i} className="relative size-3.5">
            <Estrela className="size-full opacity-25" />
            {cheia ? <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${cheia * 100}%` }}><Estrela className="size-3.5 max-w-none" /></span> : null}
          </span>
        );
      })}
    </span>
  );
}

function Interacoes({ a, pessoa, soComentarios = false }: { a: Atividade; pessoa: PessoaResumo | null; soComentarios?: boolean }) {
  const eu = useMeuId();
  const campo = useId();
  const [curtiu, setCurtiu] = useState(a.curtidas.some((c) => c.autor === eu));
  const [curtidas, setCurtidas] = useState(a.curtidas.length);
  const [total, setTotal] = useState(a.comentarios[0]?.count ?? 0);
  const [aberta, setAberta] = useState(soComentarios);
  const [folha, setFolha] = useState(false);
  const [lista, setLista] = useState<{ c: Comentario; pessoa: PessoaResumo | null }[] | null>(null);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const vivo = useRef(true);

  async function carregar() {
    const todos = await comentariosDe(a.id);
    const pessoas = await pessoasPorId(todos.map((c) => c.autor));
    if (!vivo.current) return;
    setLista(todos.map((c) => ({ c, pessoa: pessoas.get(c.autor) ?? null })));
    setTotal(todos.length);
  }
  useEffect(() => {
    vivo.current = true;
    // só busca quando há conversa para mostrar
    if (soComentarios || a.comentarios[0]?.count) carregar().catch(() => setErro("Não foi possível carregar os comentários."));
    return () => {
      vivo.current = false;
    };
  }, [a.id, a.ultimoComentarioEm, soComentarios]); // eslint-disable-line react-hooks/exhaustive-deps

  async function alternar() {
    const novo = !curtiu;
    setCurtiu(novo);
    setCurtidas((t) => t + (novo ? 1 : -1));
    try {
      await curtir(a.id, novo);
    } catch {
      setCurtiu(!novo);
      setCurtidas((t) => t + (novo ? -1 : 1));
    }
  }
  const [spoiler, setSpoiler] = useState(false);
  const [paginaDoSpoiler, setPaginaDoSpoiler] = useState("");
  async function enviar() {
    if (!texto.trim() || enviando || (spoiler && !Number(paginaDoSpoiler))) return;
    setEnviando(true);
    setErro("");
    try {
      const novo = await comentar(a.id, spoiler ? comPagina(texto, Number(paginaDoSpoiler)) : texto);
      setLista((atual) => [...(atual ?? []).filter((x) => x.c.id !== novo.id), { c: novo, pessoa: null }]);
      setTotal((t) => t + 1);
      setTexto("");
      setSpoiler(false);
      await carregar().catch(() => {});
    } catch {
      setErro("Não deu para enviar. Tente de novo.");
    }
    setEnviando(false);
  }

  const ultimo = lista?.at(-1);
  const linha = ({ c, pessoa }: { c: Comentario; pessoa: PessoaResumo | null }) => (
    <><b className="font-semibold">{c.autor === eu ? "você" : nomeDe(pessoa)}</b> <TextoComSpoiler texto={c.texto} proprio={c.autor === eu} /></>
  );
  return (
    <>
      {soComentarios ? null : <div className="col-start-1 mt-1 flex items-center">
        <button type="button" onClick={alternar} aria-pressed={curtiu} aria-label={`curtir${curtidas ? `, ${curtidas}` : ""}`} className={`${acao} ${curtiu ? "text-bordo" : "text-cinza hover:text-bordo"}`}>
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill={curtiu ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z" /></svg>
          {curtidas || null}
        </button>
        <button type="button" onClick={() => setFolha(true)} aria-haspopup="dialog" aria-label={total ? `comentários, ${total}` : "comentar"} className={`${acao} text-cinza hover:text-bordo`}>
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M20 12a7.5 7.5 0 0 1-7.5 7.5c-1.3 0-2.5-.3-3.5-.8L4 20l1.4-4.4A7.5 7.5 0 1 1 20 12z" /></svg>
          {total || null}
        </button>
      </div>}
      {!aberta && ultimo ? (
        <button type="button" onClick={() => (soComentarios ? setAberta(true) : setFolha(true))} className="col-span-2 -mt-1 mb-3 block w-full text-left text-[15px] leading-5">
          <span className="line-clamp-2 break-words">{linha(ultimo)}</span>
        </button>
      ) : null}
      {folha ? <FolhaComentarios a={a} pessoa={pessoa} aoFechar={() => { setFolha(false); carregar().catch(() => {}); }} aoMudar={setTotal} /> : null}
      {aberta ? (
        <div className="col-span-2 min-w-0 pb-3">
          <ul>
            {lista?.map((x) => <li key={x.c.id} className="mb-2 text-[15px] leading-5 break-words whitespace-pre-line">{linha(x)} <span className="text-[12px] text-cinza">{quandoFoi(x.c.criado_em)}</span></li>)}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void enviar();
            }}
            className="flex h-11 items-center rounded-full bg-creme pr-1 pl-4 focus-within:ring-2 focus-within:ring-bordo"
          >
            <label htmlFor={campo} className="sr-only">escreva um comentário</label>
            {/* 16px: menor que isso, o iPhone dá zoom ao tocar */}
            <input id={campo} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={1000} autoFocus placeholder="escreva um comentário" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none! placeholder:text-cinza" />
            <button type="submit" disabled={!texto.trim() || enviando} className="h-11 px-3 text-[15px] font-semibold text-bordo disabled:opacity-40">Enviar</button>
          </form>
          <EscolhaDeSpoiler ativo={spoiler} aoAtivar={setSpoiler} pagina={paginaDoSpoiler} aoMudarPagina={setPaginaDoSpoiler} />
          {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
        </div>
      ) : null}
    </>
  );
}

/** a conversa da publicação direto no feed, sem trocar de página */
export function ComentariosNoFeed({ a }: { a: Atividade }) {
  return <Interacoes a={a} pessoa={null} soComentarios />;
}

function Moldura({ a, pessoa, frase, capa, children, interage = true }: { a: Atividade; pessoa: PessoaResumo | null; frase: ReactNode; capa?: ReactNode; children?: ReactNode; interage?: boolean }) {
  const eu = useMeuId();
  return (
    <article className={`flex gap-3 border-b border-linha pt-4 last:border-b-0 ${interage ? "pb-1" : "pb-4"}`}>
      <Link href={perfilDe(pessoa)} aria-hidden tabIndex={-1} className="flex-none"><Avatar pessoa={pessoa} tamanho={36} /></Link>
      {/* a capa acompanha o texto e as ações; a conversa usa a largura toda */}
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_auto] content-start">
          <div className={capa ? "min-w-0" : "col-span-2 min-w-0"}>
            <p className="text-[15px] leading-[21px] break-words">
              <Link href={perfilDe(pessoa)} className="font-semibold">{a.autor === eu ? "você" : nomeDe(pessoa)}</Link> {frase}
            </p>
            <p className="mt-px text-[13px] leading-[18px] text-cinza">
              {quandoFoi(a.criado_em)}
              {a.clube ? <> no <Link href={`/clubes/${a.clube.id}`} className="font-semibold hover:text-bordo">{a.clube.nome}</Link></> : null}
            </p>
            {children}
          </div>
          {capa ? <div className="row-span-2 ml-3">{capa}</div> : null}
        {interage ? <Interacoes a={a} pessoa={pessoa} /> : null}
      </div>
    </article>
  );
}

export function ItemFeed({ a, pessoa }: { a: Atividade; pessoa: PessoaResumo | null }) {
  const encontro = a.livro.id.startsWith("encontro-");
  // movimento do clube leva ao clube; o resto, ao livro
  const href = a.tipo === "clube" && a.clube ? `/clubes/${a.clube.id}` : undefined;
  const livro = <LinkLivro livro={a.livro} href={href} className="font-semibold hover:text-bordo">{tituloLimpo(a.livro.titulo)}</LinkLivro>;
  const [pagina, total] = a.tipo === "progresso" ? (a.texto ?? "").split("/").map(Number) : [0, 0];
  const frase = a.tipo === "clube" ? (a.texto ? semMarca(a.texto) : livro) : a.tipo === "progresso" && pagina ? <>está na página {pagina}{total ? ` de ${total}` : ""} de {livro}</> : a.livro.valendo ? <>está achando {livro} {VALENDO[a.livro.valendo - 1]}</> : <>{verbo[a.tipo]} {livro}</>;
  const texto = a.tipo === "progresso" || a.tipo === "clube" ? null : a.texto;
  return (
    <Moldura
      a={a}
      pessoa={pessoa}
      frase={frase}
      capa={encontro ? null : <LinkLivro livro={a.livro} href={href} className="flex-none"><CapaAuto livro={a.livro} className="w-11 [&>span:last-child]:hidden" /></LinkLivro>}
    >
      {a.nota ? <Nota nota={Number(a.nota)} /> : null}
      {texto ? (
        a.tipo === "trecho" ? (
          <blockquote className="mt-2 line-clamp-4 font-revista text-[17px] leading-6 break-words text-bordo">{texto}</blockquote>
        ) : (
          <ResenhaProtegida autor={a.autor} livro={a.livro} marcada={a.livro.spoiler} texto={ehSolto(a.livro) ? null : texto}><Link href={`/atividade/${a.id}`} className="mt-2 line-clamp-3 text-[15px] leading-[22px] break-words">{texto}</Link></ResenhaProtegida>
        )
      ) : null}
    </Moldura>
  );
}

const FRASES: Record<string, string> = { quer: "quer ler", comecou: "começou a ler", terminou: "terminou" };

/** várias iguais seguidas ("quer ler 4 livros") viram uma só, com as capas em fila */
export function GrupoFeed({ itens, pessoa }: { itens: Atividade[]; pessoa: PessoaResumo | null }) {
  return (
    <Moldura a={itens[0]} pessoa={pessoa} frase={<>{FRASES[itens[0].tipo]} <b className="font-semibold">{itens.length} livros</b></>} interage={false}>
      <ul className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {itens.map((x) => (
          <li key={x.id} className="flex-none"><LinkLivro livro={x.livro}><span className="sr-only">{tituloLimpo(x.livro.titulo)}</span><CapaAuto livro={x.livro} className="w-11 [&>span:last-child]:hidden" /></LinkLivro></li>
        ))}
      </ul>
    </Moldura>
  );
}
