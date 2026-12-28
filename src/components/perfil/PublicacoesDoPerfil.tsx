"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { FaixaDoLivro, Publicacao, tempoCurto } from "@/components/comunidade/Publicacao";
import { MenuDeAcoes } from "@/components/estantes/Biblioteca";
import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { TextoComSpoiler } from "@/components/Spoiler";
import { avisar, confirmar } from "@/components/ui/Confirmacao";
import { Vazio } from "@/components/ui/Vazio";
import { usePerfil } from "@/lib/perfil-store";
import { apagarComentario, apagarPublicacao, curtidasComentarios, curtirComentario, ehSolto, idsQueSigo, minhasCurtidas, nomeDe, pessoasPorId, postsDe, reacoesDe, respostasDe, useConsulta, useMeuId, type Atividade, type Comentario, type PessoaResumo } from "@/lib/social";

type Lista = "posts" | "respostas" | "curtidas";
const PORCAO = 15;
const CHAVE = "bookside-perfil-publicacoes";

const listaDaUrl = (proprio: boolean): Lista => {
  const l = new URLSearchParams(window.location.search).get("lista");
  return l === "respostas" || (l === "curtidas" && proprio) ? l : "posts";
};

/** o que a pessoa escreveu na comunidade e a quem respondeu; as curtidas, só ela vê */
export function PublicacoesDoPerfil({ dono, proprio, fixada }: { dono: string; proprio: boolean; fixada?: string | null }) {
  const eu = useMeuId();
  const atualizar = usePerfil((s) => s.atualizar);
  const [lista, setLista] = useState<Lista>(() => listaDaUrl(proprio));
  const [limite, setLimite] = useState(PORCAO);
  const [apagados, setApagados] = useState<string[]>([]);
  const consulta = useConsulta(async () => {
    const respostas = lista === "respostas" ? await respostasDe(dono) : [];
    const posts = lista === "posts" ? await postsDe(dono) : lista === "curtidas" ? await minhasCurtidas() : [];
    const [conversa, coracoes, sigo] = await Promise.all([
      reacoesDe(posts.map((a) => a.id)),
      curtidasComentarios(respostas.map((r) => r.resposta.id)).catch(() => []),
      idsQueSigo().catch(() => null),
    ]);
    const pessoas = await pessoasPorId([...new Set([dono, ...posts.map((a) => a.autor), ...conversa.respostas.map((c) => c.autor), ...respostas.flatMap((r) => [r.em.autor, ...(r.pai ? [r.pai.autor] : [])])])]).catch(() => new Map<string, PessoaResumo>());
    return { lista, dono, posts, respostas, conversa, coracoes, pessoas, sigo };
  }, [lista, dono, eu]);
  const dados = consulta.dados?.lista === lista && consulta.dados.dono === dono ? consulta.dados : undefined;

  // de volta de uma publicação: a lista reabre no mesmo ponto
  const voltou = useRef(false);
  useEffect(() => {
    if (!dados || voltou.current) return;
    voltou.current = true;
    try {
      const salvo = JSON.parse(sessionStorage.getItem(CHAVE) ?? "null") as { url: string; topo: number; limite: number } | null;
      sessionStorage.removeItem(CHAVE);
      if (!salvo || salvo.url !== window.location.href) return;
      setLimite(salvo.limite);
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: salvo.topo, behavior: "instant" })));
    } catch { /* sem armazenamento */ }
  }, [dados]);
  const guardar = () => {
    try { sessionStorage.setItem(CHAVE, JSON.stringify({ url: window.location.href, topo: window.scrollY, limite })); } catch { /* sem armazenamento */ }
  };

  function escolher(l: Lista) {
    setLista(l);
    setLimite(PORCAO);
    const url = new URL(window.location.href);
    if (l === "posts") url.searchParams.delete("lista");
    else url.searchParams.set("lista", l);
    window.history.replaceState(null, "", url);
  }

  async function apagar(id: string, qual: "publicação" | "resposta") {
    if (!(await confirmar(`apagar esta ${qual}? ela sai da comunidade para todo mundo.`, { sim: "apagar", perigo: true }))) return;
    try {
      await (qual === "publicação" ? apagarPublicacao(id) : apagarComentario(id));
      setApagados((v) => [...v, id]);
      if (fixada === id) atualizar({ publicacaoFixada: null });
    } catch {
      void avisar("não deu para apagar agora. tente de novo.");
    }
  }

  const posts = (dados?.posts ?? []).filter((a) => !apagados.includes(a.id));
  if (lista === "posts" && fixada) posts.sort((a, b) => Number(b.id === fixada) - Number(a.id === fixada));
  const respostas = (dados?.respostas ?? []).filter((r) => !apagados.includes(r.resposta.id));
  const total = lista === "respostas" ? respostas.length : posts.length;
  const opcoes: Lista[] = proprio ? ["posts", "respostas", "curtidas"] : ["posts", "respostas"];

  return (
    <div className="mx-auto max-w-[680px]">
      <div role="group" aria-label="o que ver" className="flex rounded-full bg-linha/60 p-1">
        {opcoes.map((l) => (
          <button key={l} type="button" aria-pressed={lista === l} onClick={() => escolher(l)} className={`flex min-h-9 flex-1 items-center justify-center gap-1 rounded-full text-[15px] font-semibold transition-colors ${lista === l ? "bg-creme-quente text-bordo shadow-[0_2px_6px_-2px_rgba(60,10,25,.35)]" : "text-cinza"}`}>
            {l}
            {l === "curtidas" ? <svg role="img" aria-label="só você vê" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg> : null}
          </button>
        ))}
      </div>
      <div className="mt-5">
        {consulta.erro ? <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /> : !dados ? <Carregando /> : !total ? <Nada lista={lista} proprio={proprio} /> : (
          <>
            {lista === "respostas" ? (
              <ul className="space-y-4">
                {respostas.slice(0, limite).map((r) => (
                  <li key={r.resposta.id} className="border-b border-linha pb-2 last:border-0">
                    <Resposta {...r} pessoas={dados.pessoas} curtidas={dados.coracoes.filter((c) => c.comentario_id === r.resposta.id).map((c) => c.autor)} aoAbrir={guardar} aoApagar={proprio ? () => void apagar(r.resposta.id, "resposta") : undefined} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="space-y-4">
                {posts.slice(0, limite).map((a) => (
                  <li key={a.id}>
                    <Publicacao
                      a={a}
                      fora
                      aoAbrir={guardar}
                      fixada={lista === "posts" && a.id === fixada}
                      pessoa={dados.pessoas.get(a.autor) ?? null}
                      reacoes={dados.conversa.curtidas.filter((c) => c.atividade_id === a.id).map((c) => ({ autor: c.autor, emoji: c.emoji ?? "♥" }))}
                      respostas={dados.conversa.respostas.filter((r) => r.atividade_id === a.id)}
                      pessoas={dados.pessoas}
                      sigo={lista === "posts" || !dados.sigo || dados.sigo.has(a.autor)}
                      menu={proprio && lista === "posts" ? (
                        <MenuDeAcoes semTexto rotulo="opções da publicação" acoes={[
                          { tipo: "botao", nome: a.id === fixada ? "Desafixar do topo" : "Fixar no topo", onClick: () => atualizar({ publicacaoFixada: a.id === fixada ? null : a.id }) },
                          { tipo: "botao", nome: "Apagar publicação", perigo: true, onClick: () => void apagar(a.id, "publicação") },
                        ]} />
                      ) : undefined}
                    />
                  </li>
                ))}
              </ul>
            )}
            {total > limite ? <button type="button" onClick={() => setLimite((n) => n + PORCAO)} className="mt-2 min-h-12 w-full text-[15px] font-bold text-bordo">ver mais</button> : null}
          </>
        )}
      </div>
    </div>
  );
}

function Nada({ lista, proprio }: { lista: Lista; proprio: boolean }) {
  if (!proprio) return <p className="text-[15px] text-cinza">{lista === "posts" ? "este leitor ainda não publicou na comunidade." : "este leitor ainda não respondeu ninguém."}</p>;
  const ir = <Link href={lista === "posts" ? "/comunidade?postar=" : "/comunidade"} className="inline-flex min-h-11 items-center rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">{lista === "posts" ? "publicar" : "ver a comunidade"}</Link>;
  if (lista === "posts") return <Vazio gato="espiando" titulo={<>sua primeira <em className="font-accent">publicação</em></>} texto="o que você escrever na comunidade fica guardado aqui.">{ir}</Vazio>;
  if (lista === "respostas") return <Vazio gato="passeio" titulo={<>nenhuma <em className="font-accent">resposta</em> ainda</>} texto="as conversas em que você entrar aparecem aqui.">{ir}</Vazio>;
  return <Vazio gato="passeio" titulo={<>nada <em className="font-accent">curtido</em> ainda</>} texto="só você vê esta lista.">{ir}</Vazio>;
}

/** a publicação original em cima, ligada por uma linha à resposta */
function Resposta({ resposta, em, pai, pessoas, curtidas: iniciais, aoAbrir, aoApagar }: { resposta: Comentario; em: Atividade; pai: Comentario | null; pessoas: Map<string, PessoaResumo>; curtidas: string[]; aoAbrir: () => void; aoApagar?: () => void }) {
  const eu = useMeuId();
  const router = useRouter();
  const [curtidas, setCurtidas] = useState(iniciais);
  const curtiu = !!eu && curtidas.includes(eu);
  const href = `/atividade/${em.id}#comentario-${resposta.id}`;
  const quem = (id: string) => (id === eu ? "você" : nomeDe(pessoas.get(id) ?? null));
  const perfil = (id: string) => { const u = pessoas.get(id)?.usuario; return u ? `/u/${u}` : "/pessoas"; };
  const alvo = pai?.autor ?? em.autor;
  const texto = em.tipo === "progresso" ? null : em.texto?.trim();

  async function curtir() {
    if (!eu) return;
    const antes = curtidas;
    setCurtidas(curtiu ? antes.filter((x) => x !== eu) : [...antes, eu]);
    try { await curtirComentario(resposta.id, !curtiu); } catch { setCurtidas(antes); }
  }
  function abrir(e: MouseEvent<HTMLElement>) {
    if ((e.target as Element).closest("a,button,[role=menu]") || window.getSelection()?.toString()) return;
    aoAbrir();
    router.push(href);
  }
  const topo = (id: string, quando: string) => (
    <p className="flex min-h-7 items-center gap-2">
      <Link href={perfil(id)} className="min-w-0 truncate text-[15px] font-semibold">{quem(id)}</Link>
      <span className="flex-none text-[12px] text-cinza">{tempoCurto(quando)}</span>
    </p>
  );

  return (
    <article onClick={abrir} className="cursor-pointer">
      <div className="flex gap-3">
        <div className="flex flex-none flex-col items-center">
          <Avatar pessoa={pessoas.get(em.autor) ?? null} tamanho={40} />
          <span aria-hidden className="mt-2 mb-2 w-px flex-1 bg-linha" />
        </div>
        <div className="min-w-0 flex-1 pb-4">
          {topo(em.autor, em.criado_em)}
          {texto ? <ResenhaProtegida autor={em.autor} livro={em.livro} marcada={em.livro.spoiler} texto={em.tipo === "trecho" || ehSolto(em.livro) ? null : texto}><p className={`line-clamp-3 break-words whitespace-pre-line ${em.tipo === "trecho" ? "font-accent text-[17px] leading-snug italic" : "text-[15px] leading-normal"}`}>{texto}</p></ResenhaProtegida> : null}
          {ehSolto(em.livro) ? null : <FaixaDoLivro a={em} />}
        </div>
      </div>
      <div className="flex gap-3">
        <span className="flex-none"><Avatar pessoa={pessoas.get(resposta.autor) ?? null} tamanho={40} /></span>
        <div className="min-w-0 flex-1">
          {topo(resposta.autor, resposta.criado_em)}
          <p className="text-[13px] text-cinza">respondendo a <Link href={perfil(alvo)} className="font-semibold text-bordo">{quem(alvo)}</Link></p>
          {pai ? <p className="mt-1 line-clamp-2 border-l-2 border-linha pl-2 text-[13px] text-cinza"><TextoComSpoiler texto={pai.texto} proprio={pai.autor === eu} /></p> : null}
          <p className="mt-1 text-[15px] leading-normal break-words whitespace-pre-line"><TextoComSpoiler texto={resposta.texto} proprio={resposta.autor === eu} /></p>
          <div className="flex items-center gap-4 text-cinza">
            <button type="button" onClick={() => void curtir()} aria-pressed={curtiu} aria-label={curtiu ? "tirar curtida" : "curtir"} className={`flex h-11 min-w-11 items-center gap-2 text-[13px] font-semibold ${curtiu ? "text-bordo" : ""}`}>
              <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill={curtiu ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.7 7.9 3.6 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.3 3.4 4.2 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" /></svg>
              {curtidas.length || null}
            </button>
            <Link href={href} onClick={aoAbrir} className="flex min-h-11 items-center text-[13px] font-semibold">ver conversa</Link>
            {aoApagar ? <span className="ml-auto"><MenuDeAcoes semTexto rotulo="opções da resposta" acoes={[{ tipo: "botao", nome: "Apagar resposta", perigo: true, onClick: aoApagar }]} /></span> : null}
          </div>
        </div>
      </div>
    </article>
  );
}
