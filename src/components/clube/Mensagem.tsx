"use client";

import { EMOJIS } from "@/lib/reacoes";
import { useEffect, useMemo, useState } from "react";
import { useClube } from "@/components/clube/Contexto";
import { Cadeado, ConversaBloqueada, OrdemConversa, useAtualizarConversa } from "@/components/leituras/ConversaLeitura";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import type { Progresso } from "@/lib/clubes";
import { comPagina, marcaDe, lerMarca, ordenarRespostas, marcosDeSpoiler, type MarcoSpoiler, type AlvoSpoiler } from "@/lib/conversa";
import { EscolhaDeSpoiler, TextoComSpoiler } from "@/components/Spoiler";
import { comentar, reacoesDe, reagir, useConsulta, curtidasComentarios, curtirComentario, type CurtidaComentario, type Atividade, type Comentario } from "@/lib/social";

import { CampoComMencoes, TextoComMencoes } from "@/components/comunidade/Mencoes";

const quando = (iso: string) => {
  const d = new Date(iso);
  const hoje = new Date();
  const mesmoDia = d.toDateString() === hoje.toDateString();
  return mesmoDia
    ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
};

/** até que página a pessoa chegou; null quando não dá para saber (ela marca por capítulo) */
export function ateOnde(p: Progresso | undefined): number | null {
  if (!p) return 0;
  if (p.status === "terminei") return Infinity;
  if (!p.numero) return 0;
  if (p.unidade === "pagina" || !p.unidade) return p.numero;
  return null;
}

export type Trancado = { id: string; autor: string; pagina: number };
type Reacoes = { gente: { autor: string; emoji?: string }[]; respostas: Comentario[]; curtidas: CurtidaComentario[]; comEmoji: boolean };

/** no banco o coração é guardado como "♥" (o padrão da coluna); na tela vai o emoji vermelho */
export const desenhoDaReacao = (e: string) => (e === "♥" ? "❤️" : e);

/** os recados que passam da página em que você está: ficam guardados até você chegar lá */
export function trancadosDe(mensagens: Atividade[], eu: string | null | undefined, meu: Progresso | undefined, abertas: string[] = []): Trancado[] {
  const cheguei = ateOnde(meu);
  return mensagens.flatMap((a) => {
    const { marca } = marcaDe(a);
    const pagina = marca?.tipo === "pagina" ? marca.pagina : null;
    const trancada = !!pagina && a.autor !== eu && !abertas.includes(a.id) && (cheguei === null || cheguei < pagina);
    return trancada ? [{ id: a.id, autor: a.autor, pagina }] : [];
  });
}

const chip = (on: boolean) =>
  `inline-flex min-h-8 items-center gap-1 rounded-pill border px-2.5 text-[12px] ${on ? "border-bordo bg-[color-mix(in_srgb,var(--color-bordo)_10%,var(--color-creme-quente))] text-bordo" : "border-linha text-cinza"}`;

function Mensagem({ a, reacoes, aoMudar, rompida, corrido, cheguei, alvo }: { a: Atividade; reacoes: Reacoes; aoMudar: () => void; rompida: boolean; corrido?: boolean; cheguei: number | null; alvo?: AlvoSpoiler | null }) {
  const { membros, eu } = useClube();
  const { marca, texto } = marcaDe(a);
  const quem = (id: string) => (id === eu ? "você" : (membros.find((m) => m.usuario_id === id)?.pessoa.nome || "alguém"));
  const pessoaDe = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa ?? null;
  const pagina = marca?.tipo === "pagina" ? marca.pagina : null;
  const [respondendo, setRespondendo] = useState(false);
  const [mostrarRespostas, setMostrarRespostas] = useState(false);
  const [limiteRespostas, setLimiteRespostas] = useState(10);
  const [respostaA, setRespostaA] = useState<Comentario | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [curtindo, setCurtindo] = useState(false);
  const participantes = useMemo(() => membros.map(m => m.pessoa).filter(p => !!p?.usuario), [membros]);
  const marcaPai = lerMarca(respostaA?.texto).marca;
  const minimo = Math.max(pagina ?? 0, marcaPai?.tipo === "pagina" ? marcaPai.pagina : 0);
  function abrirResposta(r: Comentario | null) {
    setRespostaA(r); setRespondendo(true); setMostrarRespostas(true);
    const m = lerMarca(r?.texto).marca;
    const p = Math.max(pagina ?? 0, m?.tipo === "pagina" ? m.pagina : 0);
    setSpoiler(p > 0); setPaginaDaResposta(p ? String(p) : "");
  }
  async function gostar(r: Comentario) {
    if (curtindo || !eu) return;
    setCurtindo(true);
    try { await curtirComentario(r.id, !reacoes.curtidas.some(c => c.comentario_id === r.id && c.autor === eu)); aoMudar(); }
    catch { setErro(true); } finally { setCurtindo(false); }
  }
  const [spoiler, setSpoiler] = useState(false);
  const [paginaDaResposta, setPaginaDaResposta] = useState("");
  const [texto_, setTexto] = useState("");
  const [escolha, setEscolha] = useState<string | null | undefined>(undefined);
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    const hash = window.location.hash;
    if (reacoes.respostas.some(r => hash === "#comentario-" + r.id)) { setMostrarRespostas(true); setLimiteRespostas(reacoes.respostas.length); }
  }, [reacoes.respostas.length]);

  useEffect(() => {
    if (alvo && !alvo.bloqueado && reacoes.respostas.length && (pagina === alvo.pagina || reacoes.respostas.some(r => {
      const m = lerMarca(r.texto).marca;
      return m?.tipo === "pagina" && m.pagina === alvo.pagina;
    }))) { setMostrarRespostas(true); setLimiteRespostas(reacoes.respostas.length); }
    // somente quando um marco é selecionado ou as respostas chegam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo, reacoes.respostas.length]);

  const doBanco = reacoes.gente.find((r) => r.autor === eu);
  const noBanco = doBanco ? doBanco.emoji ?? "♥" : null;
  const minha = escolha === undefined ? noBanco : escolha;
  // as reações das outras pessoas mais a minha, contadas por emoji
  const todas = [...reacoes.gente.filter((r) => r.autor !== eu).map((r) => ({ autor: r.autor, emoji: r.emoji ?? "♥" })), ...(minha && eu ? [{ autor: eu, emoji: minha }] : [])];
  const grupos = EMOJIS.map((e) => ({ e, de: todas.filter((r) => r.emoji === e) })).filter((g) => g.de.length);
  // sem a coluna de emoji no banco só existe o coração, então ele fica sempre à mão
  if (!reacoes.comEmoji && !grupos.length) grupos.push({ e: "♥", de: [] });

  async function reagirCom(emoji: string) {
    const nova = minha === emoji ? null : emoji;
    setErro(false);
    setAbrindo(false);
    setEscolha(nova);
    try {
      await reagir(a.id, nova);
      aoMudar();
    } catch {
      // emoji que o banco ainda não aceita: devolve a reação que estava
      if (noBanco) await reagir(a.id, noBanco).catch(() => {});
      setEscolha(undefined);
      setErro(true);
    }
  }

  async function responder() {
    if (!texto_.trim() || enviando || (spoiler && !Number(paginaDaResposta))) return;
    setEnviando(true);
    setErro(false);
    try {
      const p = Math.max(minimo, spoiler ? Number(paginaDaResposta) : 0);
      await comentar(a.id, p ? comPagina(texto_, p) : texto_, respostaA?.id);
      setTexto("");
      setSpoiler(false);
      setRespondendo(false);
      setRespostaA(null);
      aoMudar();
    } catch {
      setErro(true);
    } finally { setEnviando(false); }
  }

  const caixa = rompida
    ? "my-2 rounded-2xl border-[1.5px] border-bordo px-3 py-3 animate-subir"
    : corrido
      ? "border-t border-linha py-3"
      : "rounded-[20px] bg-creme-quente p-3.5";
  return (
    <li id={`atividade-${a.id}`} className={`flex scroll-mt-24 gap-2.5 ${caixa}`}>
      <Avatar pessoa={pessoaDe(a.autor)} tamanho={34} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-[13px]">
          <b className="font-semibold text-tinta">{quem(a.autor)}</b>
          <span className="text-[12px] text-cinza">{quando(a.criado_em)}</span>
          {pagina ? <span className="inline-flex items-center gap-1 rounded-lg bg-rosa-fundo/60 px-2 py-1 text-[11px] font-semibold text-bordo"><Cadeado className="size-3"/> spoiler · pág. {pagina}</span> : null}
          {rompida ? <span className="text-[12px] font-semibold text-bordo">acabou de abrir</span> : null}
        </p>
        <p className="mt-0.5 text-[14px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere] text-tinta"><TextoComMencoes texto={texto} /></p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {grupos.map((g) => (
            <button key={g.e} type="button" aria-pressed={minha === g.e} aria-label={`Reagir com ${desenhoDaReacao(g.e)}`} title={g.de.map((r) => quem(r.autor)).join(", ")} onClick={() => reagirCom(g.e)} className={chip(minha === g.e)}>
              <span>{desenhoDaReacao(g.e)}</span>
              {g.de.length ? <span className="tabular-nums">{g.de.length}</span> : null}
            </button>
          ))}
          {reacoes.comEmoji ? (
            <button type="button" aria-expanded={abrindo} aria-label="Reagir" onClick={() => setAbrindo((v) => !v)} className={chip(abrindo)}>
              {/* uma carinha com um "mais": reagir */}
              <svg aria-hidden viewBox="0 0 24 24" className="size-[17px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                <path d="M20.5 12.5a8.5 8.5 0 1 1-9-8.98M8.5 14.5q3.5 3 7 0M9 9.8v.4M14 9.8v.4M18.5 2.5v6M15.500 5.500h6" />
              </svg>
            </button>
          ) : null}
          <button type="button" onClick={() => respondendo && !respostaA ? setRespondendo(false) : abrirResposta(null)} aria-expanded={respondendo} className="min-h-8 px-1.5 text-[12px] font-semibold text-cinza">
            responder
          </button>
        </div>
        {abrindo ? (
          <div className="mt-1.5 grid w-full max-w-full grid-flow-col grid-rows-2 auto-cols-[44px] gap-1 overflow-x-auto rounded-[18px] border border-linha bg-creme p-1">
            {EMOJIS.map((e) => (
              <button key={e} type="button" onClick={() => reagirCom(e)} aria-label={`Reagir com ${desenhoDaReacao(e)}`} aria-pressed={minha === e} className={`grid size-11 place-items-center rounded-full text-[19px] ${minha === e ? "bg-rosa-fundo" : "hover:bg-creme-quente"}`}>{desenhoDaReacao(e)}</button>
            ))}
          </div>
        ) : null}
        {reacoes.respostas.length ? <button type="button" aria-expanded={mostrarRespostas} onClick={() => setMostrarRespostas(v => !v)} className="mt-1 min-h-9 text-xs font-semibold text-bordo">{mostrarRespostas ? "Ocultar" : "Ver"} {reacoes.respostas.length} {reacoes.respostas.length === 1 ? "resposta" : "respostas"}</button> : null}
        {mostrarRespostas && reacoes.respostas.length ? (
          <ul className="mt-2 space-y-2 border-l-2 border-linha pl-2.5">
            {ordenarRespostas(reacoes.respostas).slice(0, limiteRespostas).map(({ c: r, nivel }) => {
              const pai = reacoes.respostas.find(c => c.id === r.resposta_a);
              const curtidas = reacoes.curtidas.filter(c => c.comentario_id === r.id);
              const gostei = curtidas.some(c => c.autor === eu);
              const m = lerMarca(r.texto).marca;
              const bloqueada = m?.tipo === "pagina" && r.autor !== eu && (cheguei === null || cheguei < m.pagina);
              return <li key={r.id} id={`comentario-${r.id}`} style={{ marginLeft: Math.min(nivel, 1) * 8 }} className="flex scroll-mt-24 gap-2 text-[13px] leading-relaxed text-tinta">
                <span className="flex-none"><Avatar pessoa={pessoaDe(r.autor)} tamanho={22} /></span>
                <div className="min-w-0 flex-1">
                  <p><b>{quem(r.autor)}</b>{pai ? <span className="ml-2 text-[11px] text-cinza">respondendo a {quem(pai.autor)}</span> : null}</p>
                  <p className="whitespace-pre-line [overflow-wrap:anywhere]"><TextoComSpoiler texto={r.texto} proprio={r.autor === eu} cheguei={cheguei} /></p>
                  {!bloqueada ? <div className="flex items-center gap-3 text-[11px] text-cinza">
                    <button type="button" disabled={curtindo} aria-pressed={gostei} aria-label={gostei ? "descurtir resposta" : "curtir resposta"} onClick={() => void gostar(r)} className={`min-h-8 ${gostei ? "text-bordo" : ""}`}>{gostei ? "♥" : "♡"} {curtidas.length || ""}</button>
                    <button type="button" className="min-h-8 hover:text-bordo" onClick={() => abrirResposta(r)}>responder</button>
                  </div> : null}
                </div>
              </li>;
            })}
          </ul>
        ) : null}
        {mostrarRespostas && reacoes.respostas.length > limiteRespostas ? <button type="button" onClick={() => setLimiteRespostas(v => v + 10)} className="min-h-9 text-xs font-semibold text-bordo">Ver mais respostas</button> : null}
        {respondendo ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void responder();
            }}
            className="mt-2"
          >
            {respostaA ? <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-xs text-cinza">respondendo a {quem(respostaA.autor)} <button type="button" onClick={() => { setRespostaA(null); setRespondendo(false); }} className="text-bordo">cancelar</button></div> : null}
            <div className="flex gap-2">
            <CampoComMencoes participantes={participantes} value={texto_} maxLength={990} onChange={setTexto} rows={1} placeholder="responder…" className="min-h-10 min-w-0 flex-1 rounded-pill border border-linha bg-creme px-3 text-[16px] sm:text-[14px] outline-none focus:border-bordo" />
            <button type="submit" disabled={enviando || !texto_.trim() || (spoiler && !Number(paginaDaResposta))} className="min-h-10 flex-none rounded-pill bg-bordo px-4 text-[13px] font-semibold text-creme disabled:opacity-50">
              Enviar
            </button>
            </div>
            <EscolhaDeSpoiler ativo={spoiler || minimo > 0} aoAtivar={(v) => { if (minimo && !v) return; setSpoiler(v); if (v && !paginaDaResposta) setPaginaDaResposta(String(pagina ?? (typeof cheguei === "number" && Number.isFinite(cheguei) && cheguei > 0 ? cheguei : ""))); }} pagina={paginaDaResposta} aoMudarPagina={setPaginaDaResposta} />
          </form>
        ) : null}
        {erro ? <p role="alert" className="text-[12px] text-erro">Não deu certo. Tente de novo.</p> : null}
      </div>
    </li>
  );
}

const GUARDADOS = "bookside-lacres";

/** a conversa: o que passa da sua página fica numa gaveta, em ordem de página; quando abre, vem para o topo */
export function ListaDeMensagens({ mensagens, meu, className = "", corrido = false, livroAtual, aoMarcos, alvo, limparAlvo }: { mensagens: Atividade[]; meu: Progresso | undefined; className?: string; corrido?: boolean; livroAtual?: string; aoMarcos?: (m: MarcoSpoiler[]) => void; alvo?: AlvoSpoiler | null; limparAlvo?: () => void }) {
  const { eu } = useClube();
  const ids = mensagens.map((m) => m.id);
  const reacoes = useConsulta(async () => { const r = await reacoesDe(ids); return { ...r, curtidasComentarios: await curtidasComentarios(r.respostas.map(c => c.id)) }; }, [ids.join()]);
  const [abertas, setAbertas] = useState<string[]>([]);
  const [rompidas, setRompidas] = useState<string[]>([]);
  const [limite, setLimite] = useState(20);
  const [porPagina, setPorPagina] = useState(false);

  useAtualizarConversa(reacoes.recarregar, ids.length > 0);
  useEffect(() => { if (!reacoes.dados) return; const h = window.location.hash; if (h.startsWith("#comentario-") || h.startsWith("#atividade-")) { setLimite(mensagens.length); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(h.slice(1))?.scrollIntoView({ block: "center" }))); } }, [!!reacoes.dados]);
  const cheguei = ateOnde(meu);
  const trancados = trancadosDe(mensagens, eu, meu, abertas);
  const fechados = trancados.map((r) => r.id).join();
  const respostasBloqueadas = (reacoes.dados?.respostas ?? []).flatMap(r => {
    const marca = lerMarca(r.texto).marca;
    return marca?.tipo === "pagina" && r.autor !== eu && (cheguei === null || cheguei < marca.pagina) ? [{pagina: marca.pagina, quantas: 1}] : [];
  });

  const marcos = useMemo(() => {
    const doLivro = mensagens.filter(a => a.livro.id === livroAtual);
    const porId = new Map(doLivro.map(a => [a.id, a]));
    const bloqueados: { pagina: number; quantas: number }[] = [];
    const liberados: { pagina: number; quantas: number }[] = [];
    const adicionar = (pagina: number, bloqueado: boolean) => (bloqueado ? bloqueados : liberados).push({ pagina, quantas: 1 });
    for (const a of doLivro) {
      const m = marcaDe(a).marca;
      if (a.autor !== eu && m?.tipo === "pagina") adicionar(m.pagina, !abertas.includes(a.id) && (cheguei === null || cheguei < m.pagina));
    }
    for (const r of reacoes.dados?.respostas ?? []) {
      const a = porId.get(r.atividade_id);
      const m = lerMarca(r.texto).marca;
      if (!a || r.autor === eu || m?.tipo !== "pagina") continue;
      const raiz = marcaDe(a).marca;
      const pagina = raiz?.tipo === "pagina" && a.autor !== eu && !abertas.includes(a.id) ? Math.max(m.pagina, raiz.pagina) : m.pagina;
      adicionar(pagina, cheguei === null || cheguei < pagina);
    }
    return marcosDeSpoiler(bloqueados, liberados);
  }, [mensagens, livroAtual, reacoes.dados, eu, abertas, cheguei]);
  useEffect(() => { aoMarcos?.(marcos); }, [marcos, aoMarcos]);
  useEffect(() => { if (alvo) setLimite(20); }, [alvo]);

  // lembra o que estava lacrado, para marcar o que abriu desde a última visita
  useEffect(() => {
    if (!meu) return;
    try {
      const antes: string[] = JSON.parse(localStorage.getItem(GUARDADOS) ?? "[]");
      const lacrados = fechados ? fechados.split(",") : [];
      const daqui = ids.filter((id) => !lacrados.includes(id));
      const abriu = daqui.filter((id) => antes.includes(id));
      if (abriu.length) setRompidas((r) => [...new Set([...r, ...abriu])]);
      localStorage.setItem(GUARDADOS, JSON.stringify([...new Set([...antes.filter((id) => !daqui.includes(id)), ...lacrados])].slice(-300)));
    } catch {
      /* sem armazenamento, só não marca */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fechados, ids.join(), !!meu]);

  const paginaDe = (a: Atividade) => {
    const { marca } = marcaDe(a);
    return marca?.tipo === "pagina" ? marca.pagina : null;
  };
  const livres = mensagens.filter((a) => !trancados.some((t) => t.id === a.id));
  const filtradas = alvo && !alvo.bloqueado ? livres.filter(a => a.livro.id === livroAtual && (paginaDe(a) === alvo.pagina || (reacoes.dados?.respostas ?? []).some(r => r.atividade_id === a.id && (() => { const m = lerMarca(r.texto).marca; return m?.tipo === "pagina" && m.pagina === alvo.pagina; })()))) : livres;
  const ordenadas = porPagina
    ? [...filtradas].sort((a, b) => (paginaDe(a) ?? Infinity) - (paginaDe(b) ?? Infinity))
    : [...filtradas].sort((a, b) => Number(rompidas.includes(b.id)) - Number(rompidas.includes(a.id)));
  const abriram = livres.filter((a) => rompidas.includes(a.id)).length;
  const comOrdem = livres.length > 1;

  return (
    <div className={className}>
      {abriram ? (
        <p role="status" className="mt-3 flex items-center gap-2 rounded-2xl bg-bordo px-3.5 py-2.5 text-[13px] font-semibold text-creme">
          <Estrela className="size-3.5 flex-none" /> {abriram === 1 ? "abriu 1 recado pra você" : `abriram ${abriram} recados pra você`}
        </p>
      ) : null}
      <ConversaBloqueada itens={[...trancados.map(t => ({ pagina: t.pagina, quantas: 1 })), ...respostasBloqueadas]} paginaAtual={cheguei} selecionada={alvo?.bloqueado ? alvo.pagina : undefined}/>
      {cheguei === null && trancados.length ? <div className="mb-3 text-xs text-cinza">Seu progresso está em capítulos. Registre a página equivalente para liberar mensagens ou confirme que já passou pelo trecho:
        {[...new Set(trancados.map(t => t.pagina))].sort((a,b)=>a-b).map(p => <button key={p} type="button" className="block min-h-9 font-semibold text-bordo" onClick={() => { const ids = trancados.filter(t=>t.pagina<=p).map(t=>t.id); setAbertas(v=>[...new Set([...v,...ids])]); setRompidas(v=>[...new Set([...v,...ids])]); }}>Já passei da pág. {p}</button>)}
      </div> : null}
      {alvo ? <div className="my-2 flex items-center justify-between gap-2 rounded-xl border border-linha px-3 py-2 text-xs"><b className="text-bordo">pág. {alvo.pagina} · {alvo.bloqueado ? "recados guardados" : "mensagens liberadas"}</b><button type="button" onClick={limparAlvo} className="min-h-8 text-bordo underline">ver toda conversa</button></div> : null}
      {alvo && !alvo.bloqueado && !ordenadas.length ? <p className="py-3 text-xs text-cinza">Não há recados visíveis nessa página.</p> : null}
      {comOrdem ? <OrdemConversa porPagina={porPagina} mudar={v => { setPorPagina(v); setLimite(20); }} /> : null}
      <ul className={corrido ? "mt-2" : "mt-2 space-y-2.5"}>
        {ordenadas.slice(0, limite).map((a) => (
          <Mensagem
            key={a.id}
            a={a}
            corrido={corrido}
            cheguei={cheguei}
            alvo={alvo}
            rompida={rompidas.includes(a.id)}
            aoMudar={() => reacoes.recarregar()}
            reacoes={{
              gente: reacoes.dados?.curtidas.filter((c) => c.atividade_id === a.id) ?? [],
              respostas: reacoes.dados?.respostas.filter((c) => c.atividade_id === a.id) ?? [],
              curtidas: reacoes.dados?.curtidasComentarios ?? [],
              comEmoji: !!reacoes.dados?.comEmoji,
            }}
          />
        ))}
      </ul>
      {ordenadas.length > limite ? <button type="button" className="mt-2 min-h-10 w-full text-sm font-semibold text-bordo" onClick={() => setLimite(v => v+20)}>Ver mais conversas</button> : null}
    </div>
  );
}
