"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { Animacao } from "@/components/Animacao";
import { CapaAuto } from "@/components/CapaAuto";
import vivo from "@/components/comunidade/Comunidade.module.css";
import { usePintura } from "@/components/comunidade/cores";
import { Estrelas, Publicacao } from "@/components/comunidade/Publicacao";
import { lembrarLivros } from "@/lib/catalogo";
import { EMOJIS } from "@/lib/reacoes";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { EscolhaDeSpoiler, TextoComSpoiler } from "@/components/Spoiler";
import { comPagina } from "@/lib/conversa";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CampoComMencoes } from "@/components/comunidade/Mencoes";
import { ErroOuFalta, Vazio } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import {
  apagarComentario,
  atividade,
  comentar,
  comentariosDe,
  curtidasComentarios,
  curtirComentario,
  type Atividade,
  type Comentario,
  ehSolto,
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
  const [abertas, setAbertas] = useState<Set<string>>(() => new Set());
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
    // um link para uma resposta (notificação) abre as respostas de cima para ela aparecer
    const alvoHash = typeof window !== "undefined" ? window.location.hash.replace(/^#comentario-/, "") : "";
    const lista = consulta.dados?.comentarios;
    if (!alvoHash || !lista) return;
    const mapa = new Map(lista.map(c => [c.id, c]));
    const pais: string[] = [];
    for (let c = mapa.get(alvoHash); c?.resposta_a && mapa.has(c.resposta_a) && pais.length < 20; c = mapa.get(c.resposta_a)) pais.push(c.resposta_a);
    if (pais.length) setAbertas(v => new Set([...v, ...pais]));
  }, [consulta.dados]);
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
    if (!(await confirmar("apagar este comentário? não dá para desfazer.", { sim: "apagar", perigo: true }))) return;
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
  if (!inline && !daComunidade && a.tipo === "clube" && a.clube_id) return <Carregamento painel texto="abrindo a conversa do clube…" forma="conversa"/>;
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

  const solta = ehSolto(a.livro) || a.livro.id.startsWith("encontro-");
  const focar = () => document.getElementById(campoId)?.focus();
  const conversa = (
    <>
      {/* o campo de comentar fica no lugar do + */}
      {!inline ? <span data-rodape-acao data-sem-mais hidden /> : null}
      {!inline ? <div className="px-5 pt-3 lg:px-0 lg:pt-0">
        <Publicacao a={a} pessoa={pessoas.get(a.autor) ?? null} reacoes={a.curtidas.map((c) => ({ autor: c.autor, emoji: EMOJIS[0] }))} respostas={comentarios} pessoas={pessoas} fora={!daComunidade} aoAbrir={() => {}} inteira={focar} />
      </div> : null}
      <h2 className={inline ? "pt-3 text-xs font-semibold text-cinza" : "mt-3 border-t border-linha px-5 pt-5 text-[17px] font-semibold lg:px-0"}>
        {n
          ? `${n} ${n === 1 ? "comentário" : "comentários"}`
          : "nenhum comentário ainda"}
      </h2>
      <ul className={inline ? "mt-1" : "mt-1 flex-1 px-5 pb-4 lg:px-0"}>
        {ordem.filter(({ c }) => { let pai = c.resposta_a ? porId.get(c.resposta_a) : null; while (pai) { if (!abertas.has(pai.id)) return false; pai = pai.resposta_a ? porId.get(pai.resposta_a) : null; } return true; }).map(({ c, nivel }) => {
          const p = pessoas.get(c.autor) ?? null;
          const posso = c.autor === eu || a.autor === eu;
          const curtidasDaResposta = curtidas.filter(l => l.comentario_id === c.id);
          const curtiu = curtidasDaResposta.some(l => l.autor === eu);
          const respostas = filhos.get(c.id) ?? [];
          return (
            <li
              key={c.id} id={comentarioId(c.id)}
              style={{ marginLeft: Math.min(nivel, 2) * 34 }}
              className={`flex scroll-mt-24 gap-3 ${inline ? "py-2" : "py-3"}`}
            >
              <Link href={p?.usuario ? `/u/${p.usuario}` : "#"} className="flex-none">
                <Avatar pessoa={p} tamanho={nivel ? 26 : 32} />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] leading-[1.45] break-words whitespace-pre-line text-ameixa">
                  <Link href={p?.usuario ? `/u/${p.usuario}` : "#"} className="mr-2 font-semibold">{c.autor === eu ? "você" : nomeDe(p)}</Link>
                  <TextoComSpoiler texto={c.texto} proprio={c.autor === eu} />
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-4 text-[12px] text-cinza">
                  <span>{quandoFoi(c.criado_em)}</span>
                  <button type="button" onClick={() => { setRespostaA(c.id); setAbertas(v => new Set(v).add(c.id)); requestAnimationFrame(() => document.getElementById(campoId)?.focus()); }} className="min-h-8 font-semibold hover:text-bordo">responder</button>
                  {posso ? <button type="button" onClick={() => apagar(c.id)} className="min-h-8 hover:text-bordo">apagar</button> : null}
                </p>
                {respostas.length ? <button type="button" onClick={() => setAbertas(v => { const n = new Set(v); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n; })} className="mb-1 flex min-h-8 items-center gap-2 text-[12px] font-semibold text-cinza hover:text-bordo"><span aria-hidden className="h-px w-6 bg-linha" />{abertas.has(c.id) ? "ocultar respostas" : `ver ${respostas.length === 1 ? "1 resposta" : respostas.length + " respostas"}`}</button> : null}
              </div>
              <button type="button" aria-label={curtiu ? "descurtir" : "curtir"} aria-pressed={curtiu} disabled={!!curtindo || consulta.carregando} onClick={() => void alternarCurtida(c)} className={`flex min-h-9 w-9 flex-none flex-col items-center justify-start gap-1 pt-1 text-[11px] ${curtiu ? "text-bordo" : "text-cinza hover:text-bordo"}`}>
                <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill={curtiu ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>
                {curtidasDaResposta.length || ""}
              </button>
            </li>
          );
        })}
      </ul>

      <div className={inline ? "pb-2" : "px-5 pb-2 empty:hidden lg:px-0"}>
        {alvo ? <div className="mb-2 flex items-center justify-between rounded-xl bg-creme-quente px-3 py-2 text-xs text-cinza"><span>respondendo a <b className="text-bordo">{pessoas.get(alvo.autor)?.usuario ? "@" + pessoas.get(alvo.autor)?.usuario : nomeDe(pessoas.get(alvo.autor))}</b></span><button type="button" aria-label="cancelar resposta" onClick={() => setRespostaA(null)} className="min-h-8 px-2 text-bordo">cancelar</button></div> : null}
      </div>
      <form
        onSubmit={enviar}
        className={inline ? "flex flex-wrap items-end gap-x-3 pb-3" : "sticky bottom-[var(--altura-menu)] flex flex-wrap items-end gap-x-3 border-t border-linha bg-creme px-5 pt-2 pb-4 lg:static lg:border-0 lg:bg-transparent lg:px-0"}
      >
        <div className="w-full pb-1"><EscolhaDeSpoiler compacto ativo={spoiler} aoAtivar={setSpoiler} pagina={pagina} aoMudarPagina={setPagina} /></div>
        <CampoComMencoes acima id={campoId} value={texto} onChange={setTexto} maxLength={spoiler ? 990 : 1000}
          rows={1} placeholder={alvo ? "escreva sua resposta…" : "escreva um comentário…"}
          className="block min-h-11 resize-none rounded-full border border-linha bg-creme-quente px-4 py-3 text-[16px] leading-5 outline-none focus:border-bordo" />
        <button
          type="submit"
          disabled={enviando || !texto.trim() || (spoiler && !Number(pagina))}
          aria-label="enviar comentário"
          className="flex size-11 flex-none items-center justify-center rounded-full bg-bordo text-creme disabled:opacity-35"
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
        <p role="alert" className={inline ? "pb-3 text-[13px] text-bordo" : "px-5 pb-3 text-[13px] text-bordo lg:px-0"}>
          {erro}
        </p>
      ) : null}
    </>
  );
  if (inline || solta) return <div className={inline ? "" : "flex flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-[640px]"}>{conversa}</div>;
  // no computador o livro fica ao lado, na cor da capa, e a conversa ocupa o resto
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-12">
      <LivroDaPublicacao a={a} />
      <div className="flex min-w-0 flex-1 flex-col">{conversa}</div>
    </div>
  );
}

function LivroDaPublicacao({ a }: { a: Atividade }) {
  const nota = a.tipo === "avaliou" || a.tipo === "terminou" ? Number(a.nota) || 0 : 0;
  return (
    <Link href={`/livro/${a.livro.id}`} onClick={() => lembrarLivros([a.livro])} style={usePintura(a.livro)} className={`${vivo.vivo} hidden flex-col items-center rounded-3xl p-8 text-center lg:sticky lg:top-6 lg:flex`}>
      <CapaAuto livro={a.livro} className="w-40 !shadow-[0_18px_30px_-14px_rgba(30,5,15,.6)] [&>span:last-child]:hidden" />
      <span className="mt-5 text-[20px] leading-tight font-semibold tracking-tight">{tituloLimpo(a.livro.titulo)}</span>
      {a.livro.autor ? <span className="mt-1 text-[13px]">{a.livro.autor}</span> : null}
      {nota ? <span className="mt-2"><Estrelas nota={nota} /></span> : null}
    </Link>
  );
}
