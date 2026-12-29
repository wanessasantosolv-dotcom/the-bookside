"use client";

import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import { confirmar } from "@/components/ui/Confirmacao";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { CampoComMencoes } from "@/components/comunidade/Mencoes";
import { EscolhaDeSpoiler, TextoComSpoiler } from "@/components/Spoiler";
import { Avatar } from "@/components/social/Pessoas";
import { comPagina } from "@/lib/conversa";
import {
  apagarComentario,
  comentar,
  comentariosDe,
  curtidasComentarios,
  curtirComentario,
  nomeDe,
  pessoasPorId,
  quandoFoi,
  useMeuId,
  verbo,
  ehSolto,
  type Atividade,
  type Comentario,
  type PessoaResumo,
} from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { Vazio } from "@/components/ui/Vazio";

type Curtida = { comentario_id: string; autor: string };

const perfilDe = (p: PessoaResumo | null) => (p?.usuario ? `/u/${p.usuario}` : "/pessoas");

/**
 * Os comentários de uma publicação numa folha que sobe de baixo: a publicação no
 * topo, a conversa no meio e o campo de escrever sempre à mão, sem sair da tela.
 */
export function FolhaComentarios({ a, pessoa, aoFechar, aoMudar, respostaInicial = null, aoAtualizar }: {
  a: Atividade;
  pessoa: PessoaResumo | null;
  aoFechar: () => void;
  /** avisa quantos comentários a publicação tem agora */
  aoMudar?: (total: number) => void;
  respostaInicial?: string | null;
  aoAtualizar?: (dados: { comentarios: Comentario[]; pessoas: Map<string, PessoaResumo> }) => void;
}) {
  const eu = useMeuId();
  const [comentarios, setComentarios] = useState<Comentario[] | null>(null);
  const [pessoas, setPessoas] = useState<Map<string, PessoaResumo>>(new Map());
  const [curtidas, setCurtidas] = useState<Curtida[]>([]);
  const [texto, setTexto] = useState("");
  const [respostaA, setRespostaA] = useState<string | null>(respostaInicial);
  const [spoiler, setSpoiler] = useState(false);
  const [pagina, setPagina] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function carregar() {
    const lista = await comentariosDe(a.id);
    const [gente, likes] = await Promise.all([
      pessoasPorId([a.autor, ...lista.map((c) => c.autor), ...(eu ? [eu] : [])]).catch(() => new Map<string, PessoaResumo>()),
      curtidasComentarios(lista.map((c) => c.id)).catch(() => [] as Curtida[]),
    ]);
    setComentarios(lista);
    setPessoas(gente);
    setCurtidas(likes);
    aoMudar?.(lista.length);
    aoAtualizar?.({ comentarios: lista, pessoas: gente });
  }

  useEffect(() => {
    let vivo = true;
    carregar().catch(() => vivo && setErro("Não foi possível carregar os comentários."));
    return () => {
      vivo = false;
    };
  }, [a.id, eu]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!respostaInicial) return;
    const id = requestAnimationFrame(() => document.getElementById("folha-comentar")?.focus());
    return () => cancelAnimationFrame(id);
  }, [respostaInicial]);

  // a página de trás não rola enquanto a folha está aberta; Esc fecha
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    document.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = antes;
      document.removeEventListener("keydown", esc);
    };
  }, [aoFechar]);

  // quem responde a quem: as respostas ficam logo abaixo do comentário, com um recuo
  const ordem = useMemo(() => {
    const lista = comentarios ?? [];
    const ids = new Set(lista.map((c) => c.id));
    const raizDe = (c: Comentario): string | null => {
      let atual: Comentario | undefined = c;
      const visto = new Set<string>();
      while (atual?.resposta_a && ids.has(atual.resposta_a) && !visto.has(atual.id)) {
        visto.add(atual.id);
        atual = lista.find((x) => x.id === atual!.resposta_a);
      }
      return atual?.id ?? null;
    };
    const raizes = lista.filter((c) => !c.resposta_a || !ids.has(c.resposta_a));
    const filhas = lista.filter((c) => c.resposta_a && ids.has(c.resposta_a));
    return raizes.flatMap((r) => [{ c: r, resposta: false }, ...filhas.filter((f) => raizDe(f) === r.id).map((c) => ({ c, resposta: true }))]);
  }, [comentarios]);

  const alvo = respostaA ? comentarios?.find((c) => c.id === respostaA) ?? null : null;
  const minhaPessoa = eu ? pessoas.get(eu) ?? null : null;
  const livro = tituloLimpo(a.livro.titulo);
  const frase = ehSolto(a.livro) || (a.tipo === "clube" && a.texto) ? null : a.tipo === "progresso" ? `está lendo ${livro}` : `${verbo[a.tipo]} ${livro}`;
  const corpo = a.tipo === "progresso" ? null : a.texto;

  async function alternarCurtida(c: Comentario) {
    if (!eu) return;
    const tinha = curtidas.some((l) => l.comentario_id === c.id && l.autor === eu);
    setCurtidas((atual) => (tinha ? atual.filter((l) => !(l.comentario_id === c.id && l.autor === eu)) : [...atual, { comentario_id: c.id, autor: eu }]));
    try {
      await curtirComentario(c.id, !tinha);
    } catch {
      setErro("Não deu para curtir agora. Tente de novo.");
      carregar().catch(() => {});
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim() || enviando || (spoiler && !Number(pagina))) return;
    setEnviando(true);
    setErro("");
    try {
      const novo = await comentar(a.id, spoiler ? comPagina(texto, Number(pagina)) : texto, respostaA);
      setComentarios((atual) => [...(atual ?? []).filter((c) => c.id !== novo.id), novo]);
      aoMudar?.((comentarios?.length ?? 0) + 1);
      setTexto("");
      setRespostaA(null);
      setSpoiler(false);
      setPagina("");
      carregar().catch(() => {});
    } catch (e) {
      const motivo = e as { code?: string; message?: string };
      // o motivo curto ajuda a descobrir o que houve quando alguém manda print
      setErro(`Não deu para enviar. Tente de novo.${motivo?.code || motivo?.message ? ` (${(motivo.code || motivo.message || "").slice(0, 40)})` : ""}`);
    }
    setEnviando(false);
  }

  async function apagar(c: Comentario) {
    if (!(await confirmar("apagar este comentário? não dá para desfazer.", { sim: "apagar", perigo: true }))) return;
    const antes = comentarios;
    setComentarios((atual) => (atual ?? []).filter((x) => x.id !== c.id));
    try {
      await apagarComentario(c.id);
      aoMudar?.(Math.max(0, (antes?.length ?? 1) - 1));
      const atual = (antes ?? []).filter(x => x.id !== c.id).map(x => x.resposta_a === c.id ? { ...x, resposta_a: null } : x);
      setComentarios(atual);
      aoAtualizar?.({ comentarios: atual, pessoas });
      if (respostaA === c.id) setRespostaA(null);
    } catch {
      setComentarios(antes);
      setErro("Não deu para apagar. Tente de novo.");
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[90]">
      <button type="button" aria-label="Fechar os comentários" onClick={aoFechar} className="absolute inset-0 size-full bg-[#27272566]" />
      <section role="dialog" aria-modal aria-label="Comentários" className="absolute inset-x-0 bottom-0 mx-auto flex h-[82dvh] max-h-[760px] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[24px] bg-creme-quente text-tinta shadow-[0_-10px_40px_-12px_rgba(43,20,32,.4)]">
        <button type="button" aria-label="Fechar" onClick={aoFechar} className="mx-auto grid h-7 w-24 flex-none place-items-center pt-2">
          <span className="block h-1 w-10 rounded-full bg-linha" />
        </button>

        <div className="flex flex-none items-center justify-between px-5 pb-2"><h2 className="text-[15px] font-semibold text-bordo">Comentários {comentarios?.length ? `· ${comentarios.length}` : ""}</h2><button type="button" onClick={aoFechar} aria-label="Fechar comentários" className="grid size-9 place-items-center rounded-full text-cinza text-xl">×</button></div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3">
          {/* a publicação inteira rola junto com a conversa: nada fica cortado */}
        <div className="-mx-4 border-b border-linha px-5 pb-4">
          <div className="flex items-start gap-3">
            <Link href={perfilDe(pessoa)} onClick={aoFechar} className="flex-none"><Avatar pessoa={pessoa} tamanho={40} /></Link>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] leading-[21px] break-words">
                <Link href={perfilDe(pessoa)} onClick={aoFechar} className="font-semibold">{a.autor === eu ? "você" : nomeDe(pessoa)}</Link>
                {frase ? <span className="text-tinta-suave"> {frase}</span> : null}
              </p>
              {corpo ? <ResenhaProtegida avisar={a.tipo === "avaliou"} autor={a.autor} livro={a.livro} marcada={a.livro.spoiler} texto={["trecho", "clube"].includes(a.tipo) || ehSolto(a.livro) ? null : corpo}><p className="mt-1 text-[15px] leading-[22px] break-words whitespace-pre-line text-tinta-suave">{corpo}</p></ResenhaProtegida> : null}
              <p className="mt-2 text-[13px] text-cinza">{quandoFoi(a.criado_em)}</p>
            </div>
          </div>
        </div>
          {comentarios === null && !erro ? <p className="py-10 text-center text-[15px] text-cinza">abrindo a conversa…</p> : null}
          {comentarios && !comentarios.length ? (
            <Vazio gato="espiando" largura={130} titulo={<>ainda não tem <em className="font-accent">conversa</em></>} texto="comente primeiro." />
          ) : null}
          <ul>
            {ordem.map(({ c, resposta }) => {
              const p = pessoas.get(c.autor) ?? null;
              const likes = curtidas.filter((l) => l.comentario_id === c.id);
              const curtiu = likes.some((l) => l.autor === eu);
              const posso = c.autor === eu || a.autor === eu;
              return (
                <li key={c.id} className={`flex gap-3 pt-3 ${resposta ? "ml-8" : ""}`}>
                  <Link href={perfilDe(p)} onClick={aoFechar} className="flex-none"><Avatar pessoa={p} tamanho={resposta ? 26 : 32} /></Link>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                      <Link href={perfilDe(p)} onClick={aoFechar} className="font-semibold">{c.autor === eu ? "você" : p?.usuario ?? nomeDe(p)}</Link>
                      <span className="text-cinza">{quandoFoi(c.criado_em)}</span>
                    </p>
                    <p className="mt-1 text-[15px] leading-[21px] break-words whitespace-pre-line"><TextoComSpoiler texto={c.texto} proprio={c.autor === eu} /></p>
                    <p className="flex flex-wrap items-center gap-3 text-[12px] font-medium text-cinza">
                      <button type="button" onClick={() => { setRespostaA(c.id); document.getElementById("folha-comentar")?.focus(); }} className="min-h-8 hover:text-bordo">Responder</button>
                      {posso ? <button type="button" onClick={() => void apagar(c)} className="min-h-8 font-normal hover:text-bordo">apagar</button> : null}
                    </p>
                  </div>
                  <button type="button" aria-pressed={curtiu} aria-label={curtiu ? "descurtir" : "curtir"} onClick={() => void alternarCurtida(c)} className={`-mr-2 flex h-11 w-11 flex-none flex-col items-center justify-center gap-1 ${curtiu ? "text-bordo" : "text-cinza hover:text-bordo"}`}>
                    <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill={curtiu ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z" /></svg>
                    {likes.length ? <span className="text-[11px] leading-none tabular-nums">{likes.length}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex-none border-t border-linha bg-creme-quente px-4 pt-2 pb-[max(12px,env(safe-area-inset-bottom))]">
          {alvo ? (
            <div className="mb-2 flex items-center justify-between rounded-xl bg-creme-quente px-3 py-2 text-[13px] text-cinza">
              <span>respondendo a <b className="text-bordo">{alvo.autor === eu ? "você" : pessoas.get(alvo.autor)?.usuario ? "@" + pessoas.get(alvo.autor)!.usuario : nomeDe(pessoas.get(alvo.autor) ?? null)}</b></span>
              <button type="button" aria-label="cancelar a resposta" onClick={() => setRespostaA(null)} className="grid size-8 place-items-center text-[17px]">×</button>
            </div>
          ) : null}
          <EscolhaDeSpoiler compacto ativo={spoiler} aoAtivar={setSpoiler} pagina={pagina} aoMudarPagina={setPagina} />
          <form onSubmit={enviar} className="flex items-center gap-3">
            <span className="flex-none"><Avatar pessoa={minhaPessoa} tamanho={36} /></span>
            <div className="flex min-h-11 min-w-0 flex-1 items-center rounded-full border border-linha bg-creme-quente pr-2 pl-4 focus-within:border-bordo">
              <CampoComMencoes acima id="folha-comentar" value={texto} onChange={setTexto} maxLength={spoiler ? 990 : 1000} rows={1}
                placeholder={alvo ? "Escreva sua resposta…" : "Escreva um comentário…"}
                className="block max-h-24 min-h-9 resize-none bg-transparent py-2 text-[16px] leading-5 outline-none! placeholder:text-cinza" />
              <button type="submit" disabled={enviando || !texto.trim() || (spoiler && !Number(pagina))} aria-label="enviar comentário" className="grid size-9 flex-none place-items-center rounded-full bg-bordo text-creme disabled:opacity-35">
                <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
              </button>
            </div>
          </form>
          {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
        </div>
      </section>
    </div>,
    document.body,
  );
}
