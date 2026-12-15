"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Animacao } from "@/components/Animacao";
import { EscolhaDeSpoiler, TextoComSpoiler } from "@/components/Spoiler";
import { comPagina } from "@/lib/conversa";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CampoComMencoes } from "@/components/comunidade/Mencoes";
import { ErroOuFalta, Vazio } from "@/components/social/Estados";
import { Avatar, CartaoAtividade } from "@/components/social/Pessoas";
import {
  apagarComentario,
  atividade,
  comentar,
  comentariosDe,
  curtidasComentarios,
  curtirComentario,
  type Comentario,
  type PessoaResumo,
  nomeDe,
  pessoasPorId,
  quandoFoi,
  useConsulta,
  useMeuId,
} from "@/lib/social";

export type RespostasAtualizadas = { comentarios: Comentario[]; pessoas: Map<string, PessoaResumo> };

export function ConversaPublicacao({ id, inline = false, daComunidade = false, respostaInicial = null, aoAtualizar }: {
  id: string;
  inline?: boolean;
  daComunidade?: boolean;
  respostaInicial?: string | null;
  aoAtualizar?: (dados: RespostasAtualizadas) => void;
}) {
  const eu = useMeuId();
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [respostaA, setRespostaA] = useState<string | null>(respostaInicial);
  const [curtindo, setCurtindo] = useState<string | null>(null);
  const [spoiler, setSpoiler] = useState(false);
  const [pagina, setPagina] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const campoId = inline ? `escrever-resposta-${id}` : "escrever-resposta";
  const comentarioId = (cid: string) => inline ? `comentario-${id}-${cid}` : `comentario-${cid}`;

  const consulta = useConsulta(async () => {
    const [a, comentarios] = await Promise.all([
      atividade(id),
      comentariosDe(id),
    ]);
    if (!a) return null;
    const pessoas = await pessoasPorId([
      a.autor,
      ...comentarios.map((c) => c.autor),
      ...(eu ? [eu] : []),
    ]).catch(() => new Map());
    const curtidas = await curtidasComentarios(comentarios.map(c => c.id));
    return { a, comentarios, pessoas, curtidas };
  }, [id, eu]);

  useEffect(() => {
    const a = consulta.dados?.a;
    if (!inline && !daComunidade && a?.tipo === "clube" && a.clube_id) router.replace(`/clubes/${a.clube_id}${window.location.hash || "#atividade-" + a.id}`);
  }, [consulta.dados, router, inline, daComunidade]);
  const rolou = useRef(false);
  useEffect(() => {
    if (inline || rolou.current || !consulta.dados || !(window.location.hash.startsWith("#comentario-") || window.location.hash === "#escrever-resposta")) return;
    requestAnimationFrame(() => { const item = document.getElementById(window.location.hash.slice(1)); if (item) { item.scrollIntoView({ block: "center" }); rolou.current = true; } });
  }, [consulta.dados, inline]);

  useEffect(() => {
    if (consulta.dados && aoAtualizar) aoAtualizar({ comentarios: consulta.dados.comentarios, pessoas: consulta.dados.pessoas });
  }, [consulta.dados, aoAtualizar]);

  const focouResposta = useRef(false);
  useEffect(() => {
    if (!inline || !respostaInicial || focouResposta.current || !consulta.dados) return;
    focouResposta.current = true;
    if (!consulta.dados.comentarios.some(c => c.id === respostaInicial)) {
      setRespostaA(null);
      return;
    }
    const frame = requestAnimationFrame(() => document.getElementById(campoId)?.focus());
    return () => cancelAnimationFrame(frame);
  }, [inline, respostaInicial, consulta.dados, campoId]);

  async function alternarCurtida(c: Comentario) {
    if (!eu || curtindo || consulta.carregando || !consulta.dados) return;
    const tinha = consulta.dados.curtidas.some(l => l.comentario_id === c.id && l.autor === eu);
    setCurtindo(c.id);
    setErro(null);
    try {
      await curtirComentario(c.id, !tinha);
      consulta.recarregar();
    } catch { setErro("não deu para curtir agora. tente de novo."); }
    finally { setCurtindo(null); }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim() || enviando || (spoiler && !Number(pagina))) return;
    setEnviando(true);
    setErro(null);
    try {
      const novo = await comentar(id, spoiler ? comPagina(texto, Number(pagina)) : texto, respostaA);
      if (consulta.dados) consulta.definir({ ...consulta.dados, comentarios: [...consulta.dados.comentarios.filter((c) => c.id !== novo.id), novo] });
      setTexto("");
      setRespostaA(null);
      setSpoiler(false);
    } catch {
      setErro("não deu para enviar. tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  async function apagar(cid: string) {
    if (!window.confirm("Apagar este comentário? Essa ação não pode ser desfeita.")) return;
    if (!consulta.dados) return;
    const antes = consulta.dados;
    consulta.definir({
      ...antes,
      comentarios: antes.comentarios.filter((c) => c.id !== cid).map(c => c.resposta_a === cid ? { ...c, resposta_a: null } : c),
      curtidas: antes.curtidas.filter(c => c.comentario_id !== cid),
    });
    try {
      await apagarComentario(cid);
      if (respostaA === cid) setRespostaA(null);
    } catch {
      consulta.definir(antes);
      setErro("não deu para apagar. tente de novo.");
    }
  }

  if (consulta.carregando && !consulta.dados)
    return inline ? <Carregamento texto="abrindo comentários…"/> : (
      <Animacao
        tipo="escrevendo"
        titulo="abrindo a conversa"
        frase="eu também amei esse…"
        sub="só um instante"
      />
    );
  if (consulta.erro)
    return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  if (!consulta.dados)
    return (
      <Vazio
        className="mx-6 mt-6 lg:mx-0"
        titulo="essa publicação não existe mais"
        acao={inline ? undefined : { href: daComunidade ? "/comunidade" : "/inicio", rotulo: daComunidade ? "voltar à comunidade" : "voltar ao início" }}
      />
    );
  const { a, comentarios, pessoas, curtidas } = consulta.dados;
  if (!inline && !daComunidade && a.tipo === "clube" && a.clube_id) return <Carregamento painel texto="abrindo a conversa do clube…"/>;
  const porId = new Map(comentarios.map(c => [c.id, c]));
  const filhos = new Map<string | null, Comentario[]>();
  for (const c of comentarios) {
    const pai = c.resposta_a && porId.has(c.resposta_a) ? c.resposta_a : null;
    filhos.set(pai, [...(filhos.get(pai) ?? []), c]);
  }
  const vistos = new Set<string>();
  const ordem: { c: Comentario; nivel: number }[] = [];
  function grupo(raiz: Comentario[], nivel: number) {
    const pilha = raiz.slice().reverse().map(c => ({ c, nivel }));
    while (pilha.length) {
      const item = pilha.pop()!;
      if (vistos.has(item.c.id)) continue;
      vistos.add(item.c.id); ordem.push(item);
      for (const f of (filhos.get(item.c.id) ?? []).slice().reverse()) pilha.push({ c: f, nivel: item.nivel + 1 });
    }
  }
  grupo(filhos.get(null) ?? [], 0);
  grupo(comentarios.filter(c => !vistos.has(c.id)), 0);
  const alvo = respostaA ? porId.get(respostaA) : null;
  const n = comentarios.length;

  return (
    <>
      {!inline ? <div className="px-6 pt-3 lg:px-0">
        <CartaoAtividade
          a={a}
          pessoa={pessoas.get(a.autor) ?? null}
          linkComentarios={false}
        />
      </div> : null}
      <h2 className={inline ? "pt-3 text-xs font-semibold text-cinza" : "mt-6 px-6 text-[10px] font-semibold tracking-[.16em] text-cinza uppercase lg:px-0"}>
        {n
          ? `${n} ${n === 1 ? "comentário" : "comentários"}`
          : "nenhum comentário ainda"}
      </h2>
      <ul className={inline ? "mt-1" : "mt-1 flex-1 px-6 pb-4 lg:px-0"}>
        {ordem.map(({ c, nivel }) => {
          const p = pessoas.get(c.autor) ?? null;
          const posso = c.autor === eu || a.autor === eu;
          const pai = c.resposta_a ? porId.get(c.resposta_a) : null;
          const curtidasDaResposta = curtidas.filter(l => l.comentario_id === c.id);
          const curtiu = curtidasDaResposta.some(l => l.autor === eu);
          return (
            <li
              key={c.id} id={comentarioId(c.id)}
              style={{ marginLeft: Math.min(nivel, 2) * 18 }}
              className={`flex scroll-mt-24 gap-3 border-t border-linha ${inline ? "py-2.5" : "py-3.5 lg:border-fio"} ${nivel ? "border-l pl-2" : ""}`}
            >
              <Link href={p?.usuario ? `/u/${p.usuario}` : "#"}>
                <Avatar pessoa={p} tamanho={30} />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-xs font-semibold">{c.autor === eu ? "você" : nomeDe(p)}{p?.usuario ? <Link href={`/u/${p.usuario}`} className="font-normal text-cinza">@{p.usuario}</Link> : null}</p>
                {pai ? <a className="mt-1 block text-[11px] text-cinza hover:text-bordo" href={`#${comentarioId(pai.id)}`}>respondendo a {pessoas.get(pai.autor)?.usuario ? "@" + pessoas.get(pai.autor)?.usuario : nomeDe(pessoas.get(pai.autor))}</a> : null}
                <p className="mt-0.5 text-[14px] leading-[1.5] break-words whitespace-pre-line text-ameixa">
                  <TextoComSpoiler texto={c.texto} proprio={c.autor === eu} />
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[10px] font-semibold tracking-[.1em] text-cinza uppercase">
                  {quandoFoi(c.criado_em)}
                  <button type="button" aria-label={curtiu ? "descurtir resposta" : "curtir resposta"} aria-pressed={curtiu} disabled={!!curtindo || consulta.carregando} onClick={() => void alternarCurtida(c)} className={`flex min-h-9 items-center gap-1 rounded-full px-1 ${curtiu ? "text-bordo" : "hover:text-bordo"}`}>
                    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill={curtiu ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>{curtidasDaResposta.length || ""}
                  </button>
                  <button type="button" onClick={() => { setRespostaA(c.id); requestAnimationFrame(() => document.getElementById(campoId)?.focus()); }} className="flex min-h-9 items-center gap-1 tracking-normal normal-case hover:text-bordo">
                    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z"/></svg>
                    responder{filhos.get(c.id)?.length ? ` · ${filhos.get(c.id)!.length}` : ""}
                  </button>
                  {posso ? (
                    <button
                      type="button"
                      onClick={() => apagar(c.id)}
                      className="min-h-6 tracking-normal normal-case underline underline-offset-2 hover:text-bordo"
                    >
                      apagar
                    </button>
                  ) : null}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <div className={inline ? "pb-2" : "px-6 pb-2 lg:px-0"}>
        {alvo ? <div className="mb-2 flex items-center justify-between rounded-xl bg-creme-quente px-3 py-2 text-xs text-cinza"><span>respondendo a <b className="text-bordo">{pessoas.get(alvo.autor)?.usuario ? "@" + pessoas.get(alvo.autor)?.usuario : nomeDe(pessoas.get(alvo.autor))}</b></span><button type="button" aria-label="cancelar resposta" onClick={() => setRespostaA(null)} className="min-h-8 px-2 text-bordo">cancelar</button></div> : null}
        <EscolhaDeSpoiler ativo={spoiler} aoAtivar={setSpoiler} pagina={pagina} aoMudarPagina={setPagina} />
      </div>
      <form
        onSubmit={enviar}
        className={inline ? "flex items-end gap-2.5 pb-3" : "sticky bottom-[var(--altura-menu)] flex items-end gap-2.5 border-t border-linha bg-creme px-6 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] lg:static lg:border-0 lg:bg-transparent lg:px-0"}
      >
        <CampoComMencoes acima id={campoId} value={texto} onChange={setTexto} maxLength={spoiler ? 990 : 1000}
          rows={2} placeholder={alvo ? "escreva sua resposta…" : "escreva um comentário…"}
          className="min-h-12 resize-none rounded-2xl border border-linha bg-creme-quente px-4 py-2 text-[16px] outline-none focus:border-bordo" />
        <button
          type="submit"
          disabled={enviando || !texto.trim() || (spoiler && !Number(pagina))}
          aria-label="enviar comentário"
          className="flex size-12 flex-none items-center justify-center rounded-full bg-bordo text-creme disabled:opacity-50"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </button>
      </form>
      {erro ? (
        <p role="alert" className={inline ? "pb-3 text-[13px] text-bordo" : "px-6 pb-3 text-[13px] text-bordo lg:px-0"}>
          {erro}
        </p>
      ) : null}
    </>
  );
}
