"use client";

import { EMOJIS } from "@/lib/reacoes";
import { useEffect, useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Lacre } from "@/components/clube/Lacre";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import type { Progresso } from "@/lib/clubes";
import { comPagina, marcaDe } from "@/lib/conversa";
import { EscolhaDeSpoiler, TextoComSpoiler } from "@/components/Spoiler";
import { comentar, reacoesDe, reagir, useConsulta, type Atividade, type Comentario } from "@/lib/social";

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
type Reacoes = { gente: { autor: string; emoji?: string }[]; respostas: Comentario[]; comEmoji: boolean };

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

function Mensagem({ a, reacoes, aoMudar, rompida, corrido, cheguei }: { a: Atividade; reacoes: Reacoes; aoMudar: () => void; rompida: boolean; corrido?: boolean; cheguei: number | null }) {
  const { membros, eu } = useClube();
  const { marca, texto } = marcaDe(a);
  const quem = (id: string) => (id === eu ? "você" : (nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "alguém").toLowerCase());
  const pessoaDe = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa ?? null;
  const pagina = marca?.tipo === "pagina" ? marca.pagina : null;
  const [respondendo, setRespondendo] = useState(false);
  const [spoiler, setSpoiler] = useState(false);
  const [paginaDaResposta, setPaginaDaResposta] = useState("");
  const [texto_, setTexto] = useState("");
  const [escolha, setEscolha] = useState<string | null | undefined>(undefined);
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState(false);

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
    if (!texto_.trim() || (spoiler && !Number(paginaDaResposta))) return;
    setErro(false);
    try {
      await comentar(a.id, spoiler ? comPagina(texto_, Number(paginaDaResposta)) : texto_);
      setTexto("");
      setSpoiler(false);
      setRespondendo(false);
      aoMudar();
    } catch {
      setErro(true);
    }
  }

  const caixa = rompida
    ? "my-2 rounded-2xl border-[1.5px] border-bordo px-3 py-3 animate-subir"
    : corrido
      ? "border-t border-linha py-3"
      : "rounded-[20px] bg-creme-quente p-3.5";
  return (
    <li className={`flex gap-2.5 ${caixa}`}>
      <Avatar pessoa={pessoaDe(a.autor)} tamanho={34} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-[13px]">
          <b className="font-semibold text-tinta">{quem(a.autor)}</b>
          <span className="text-[12px] text-cinza">{[pagina ? `pág. ${pagina}` : null, quando(a.criado_em)].filter(Boolean).join(" · ")}</span>
          {rompida ? <span className="text-[12px] font-semibold text-bordo">acabou de abrir</span> : null}
        </p>
        <p className="mt-0.5 text-[14px] leading-relaxed whitespace-pre-line text-tinta">{texto}</p>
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
          <button type="button" onClick={() => setRespondendo(!respondendo)} aria-expanded={respondendo} className="min-h-8 px-1.5 text-[12px] font-semibold text-cinza">
            responder
          </button>
        </div>
        {abrindo ? (
          <div className="mt-1.5 grid w-fit grid-cols-6 gap-0.5 rounded-[18px] border border-linha bg-creme p-1">
            {EMOJIS.map((e) => (
              <button key={e} type="button" onClick={() => reagirCom(e)} aria-label={`Reagir com ${desenhoDaReacao(e)}`} aria-pressed={minha === e} className={`grid size-9 place-items-center rounded-full text-[19px] ${minha === e ? "bg-rosa-fundo" : "hover:bg-creme-quente"}`}>{desenhoDaReacao(e)}</button>
            ))}
          </div>
        ) : null}
        {reacoes.respostas.length ? (
          <ul className="mt-2 space-y-2 border-l-2 border-linha pl-2.5">
            {reacoes.respostas.map((r) => (
              <li key={r.id} className="flex gap-2 text-[13px] leading-relaxed text-tinta">
                <span className="flex-none"><Avatar pessoa={pessoaDe(r.autor)} tamanho={22} /></span>
                <p className="min-w-0"><b className="font-semibold">{quem(r.autor)}</b> <span className="whitespace-pre-line"><TextoComSpoiler texto={r.texto} proprio={r.autor === eu} cheguei={cheguei} /></span></p>
              </li>
            ))}
          </ul>
        ) : null}
        {respondendo ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void responder();
            }}
            className="mt-2"
          >
            <div className="flex gap-2">
            <input autoFocus value={texto_} maxLength={990} onChange={(e) => setTexto(e.target.value)} aria-label="Sua resposta" placeholder="responder…" className="min-h-10 min-w-0 flex-1 rounded-pill border border-linha bg-creme px-4 text-[14px] outline-none focus:border-bordo" />
            <button type="submit" disabled={!texto_.trim() || (spoiler && !Number(paginaDaResposta))} className="min-h-10 flex-none rounded-pill bg-bordo px-4 text-[13px] font-semibold text-creme disabled:opacity-50">
              Enviar
            </button>
            </div>
            <EscolhaDeSpoiler ativo={spoiler} aoAtivar={(v) => { setSpoiler(v); if (v && !paginaDaResposta) setPaginaDaResposta(String(pagina ?? (typeof cheguei === "number" && Number.isFinite(cheguei) && cheguei > 0 ? cheguei : ""))); }} pagina={paginaDaResposta} aoMudarPagina={setPaginaDaResposta} />
          </form>
        ) : null}
        {erro ? <p role="alert" className="text-[12px] text-erro">Não deu certo. Tente de novo.</p> : null}
      </div>
    </li>
  );
}

const GUARDADOS = "bookside-lacres";

/** a conversa: o que passa da sua página fica numa gaveta, em ordem de página; quando abre, vem para o topo */
export function ListaDeMensagens({ mensagens, meu, className = "", corrido = false }: { mensagens: Atividade[]; meu: Progresso | undefined; className?: string; corrido?: boolean }) {
  const { membros, eu } = useClube();
  const ids = mensagens.map((m) => m.id);
  const reacoes = useConsulta(() => reacoesDe(ids), [ids.join()]);
  const [abertas, setAbertas] = useState<string[]>([]);
  const [rompidas, setRompidas] = useState<string[]>([]);
  const [gaveta, setGaveta] = useState<boolean | null>(null);
  const [porPagina, setPorPagina] = useState(false);

  const cheguei = ateOnde(meu);
  const trancados = trancadosDe(mensagens, eu, meu, abertas);
  const fechados = trancados.map((r) => r.id).join();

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

  const nome = (id: string) => (nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "alguém").toLowerCase();
  const pessoaDe = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa ?? null;
  // uma linha por pessoa e página, da mais perto para a mais longe
  const linhas = new Map<string, Trancado[]>();
  for (const r of [...trancados].sort((a, b) => a.pagina - b.pagina)) linhas.set(`${r.pagina}-${r.autor}`, [...(linhas.get(`${r.pagina}-${r.autor}`) ?? []), r]);
  const aberta = gaveta ?? linhas.size <= 3;

  const paginaDe = (a: Atividade) => {
    const { marca } = marcaDe(a);
    return marca?.tipo === "pagina" ? marca.pagina : null;
  };
  const livres = mensagens.filter((a) => !trancados.some((t) => t.id === a.id));
  const ordenadas = porPagina
    ? [...livres].sort((a, b) => (paginaDe(a) ?? Infinity) - (paginaDe(b) ?? Infinity))
    : [...livres].sort((a, b) => Number(rompidas.includes(b.id)) - Number(rompidas.includes(a.id)));
  const abriram = livres.filter((a) => rompidas.includes(a.id)).length;
  const comOrdem = livres.filter((a) => paginaDe(a)).length > 1;

  return (
    <div className={className}>
      {abriram ? (
        <p role="status" className="mt-3 flex items-center gap-2 rounded-2xl bg-bordo px-3.5 py-2.5 text-[13px] font-semibold text-creme">
          <Estrela className="size-3.5 flex-none" /> {abriram === 1 ? "abriu 1 recado pra você" : `abriram ${abriram} recados pra você`}
        </p>
      ) : null}
      {linhas.size ? (
        <div className="mt-3 rounded-2xl bg-[color-mix(in_srgb,var(--color-bordo)_9%,var(--color-creme-quente))] px-3.5">
          <button type="button" aria-expanded={aberta} onClick={() => setGaveta(!aberta)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-[13px] font-semibold text-bordo">
            <span className="flex items-center gap-2">
              <Lacre className="size-7" />
              <span>
              {trancados.length === 1 ? "1 recado esperando você" : `${trancados.length} recados esperando você`}
              {aberta ? "" : ` · próximo na pág. ${Math.min(...trancados.map((t) => t.pagina))}`}
              </span>
            </span>
            <span aria-hidden>{aberta ? "⌃" : "⌄"}</span>
          </button>
          {aberta ? (
            <ul className="pb-1">
              {[...linhas.values()].map((dele) => (
                <li key={dele[0].id} className="flex min-h-11 flex-wrap items-center gap-x-2 border-t border-linha py-1.5 text-[13px]">
                  <b className="w-16 flex-none font-semibold text-bordo">pág. {dele[0].pagina}</b>
                  <span className="flex-none"><Avatar pessoa={pessoaDe(dele[0].autor)} tamanho={22} /></span>
                  <span className="min-w-0 flex-1 text-cinza">
                    <b className="font-semibold text-tinta">{nome(dele[0].autor)}</b> deixou {dele.length === 1 ? "um recado" : `${dele.length} recados`}
                  </span>
                  {cheguei === null ? (
                    <button
                      type="button"
                      onClick={() => {
                        const ids = dele.map((r) => r.id);
                        setAbertas((a) => [...a, ...ids]);
                        setRompidas((r) => [...r, ...ids]);
                      }}
                      className="min-h-9 text-[12px] font-semibold text-bordo underline underline-offset-4"
                    >
                      já passei
                    </button>
                  ) : (
                    <Lacre />
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {comOrdem ? (
        <div className="mt-3 flex gap-1.5">
          <button type="button" aria-pressed={!porPagina} onClick={() => setPorPagina(false)} className={chip(!porPagina)}>mais recentes</button>
          <button type="button" aria-pressed={porPagina} onClick={() => setPorPagina(true)} className={chip(porPagina)}>por página</button>
        </div>
      ) : null}
      <ul className={corrido ? "mt-2" : "mt-2 space-y-2.5"}>
        {ordenadas.map((a) => (
          <Mensagem
            key={a.id}
            a={a}
            corrido={corrido}
            cheguei={cheguei}
            rompida={rompidas.includes(a.id)}
            aoMudar={() => reacoes.recarregar()}
            reacoes={{
              gente: reacoes.dados?.curtidas.filter((c) => c.atividade_id === a.id) ?? [],
              respostas: reacoes.dados?.respostas.filter((c) => c.atividade_id === a.id) ?? [],
              comEmoji: !!reacoes.dados?.comEmoji,
            }}
          />
        ))}
      </ul>
    </div>
  );
}
