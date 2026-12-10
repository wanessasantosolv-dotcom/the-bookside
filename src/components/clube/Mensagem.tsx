"use client";

import { useEffect, useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatar } from "@/components/social/Pessoas";
import type { Progresso } from "@/lib/clubes";
import { marcaDe } from "@/lib/conversa";
import { comentar, curtir, reacoesDe, useConsulta, type Atividade, type Comentario } from "@/lib/social";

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

type Recado = { id: string; autor: string; pagina: number };
type Reacoes = { coracoes: string[]; respostas: Comentario[] };

function Mensagem({ a, reacoes, aoMudar, rompida, corrido }: { a: Atividade; reacoes: Reacoes; aoMudar: () => void; rompida: boolean; corrido?: boolean }) {
  const { membros, eu } = useClube();
  const { marca, texto } = marcaDe(a);
  const quem = (id: string) => (id === eu ? "Você" : nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "Alguém");
  const pessoaDe = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa ?? null;
  const pagina = marca?.tipo === "pagina" ? marca.pagina : null;
  const [respondendo, setRespondendo] = useState(false);
  const [texto_, setTexto] = useState("");
  const [meuCoracao, setMeuCoracao] = useState<boolean | null>(null);
  const [erro, setErro] = useState(false);

  const jaCurti = !!eu && reacoes.coracoes.includes(eu);
  const curti = meuCoracao ?? jaCurti;
  const quantos = reacoes.coracoes.length + (curti === jaCurti ? 0 : curti ? 1 : -1);

  async function coracao() {
    setErro(false);
    setMeuCoracao(!curti);
    try {
      await curtir(a.id, !curti);
      aoMudar();
    } catch {
      setMeuCoracao(null);
      setErro(true);
    }
  }

  async function responder() {
    if (!texto_.trim()) return;
    setErro(false);
    try {
      await comentar(a.id, texto_);
      setTexto("");
      setRespondendo(false);
      aoMudar();
    } catch {
      setErro(true);
    }
  }

  return (
    <li className={`flex gap-3 ${corrido ? "border-t border-linha py-3" : "rounded-[20px] bg-creme-quente p-3.5"} ${rompida ? "animate-subir" : ""}`}>
      <Avatar pessoa={pessoaDe(a.autor)} tamanho={36} />
      <div className="min-w-0 flex-1">
        <p className="flex min-h-9 flex-wrap items-center gap-x-2 text-[14px] lg:text-[15px]" title={quando(a.criado_em)}>
          <b className="font-semibold text-tinta">{quem(a.autor).toLowerCase()}</b>
          {pagina ? <span className="rounded-pill bg-[color-mix(in_srgb,var(--club-estrela,#ecaabb)_45%,transparent)] px-2.5 py-0.5 text-[12px] font-semibold text-bordo">pág. {pagina}</span> : null}
          {rompida ? <span className="rounded-pill bg-bordo px-2 py-0.5 text-[11px] font-semibold text-creme">lacre aberto</span> : null}
        </p>
        <p className="mt-0.5 whitespace-pre-line text-[15px] leading-relaxed text-tinta lg:text-[16px]">{texto}</p>
        <div className="flex items-center gap-4 text-[13px] font-semibold lg:text-[14px]">
          <button type="button" onClick={coracao} aria-pressed={curti} aria-label={curti ? "Tirar o coração" : "Dar um coração"} title={reacoes.coracoes.map(quem).join(", ")} className={`min-h-9 ${curti ? "text-bordo" : "text-cinza"}`}>
            <span className="text-[17px]">{curti ? "♥" : "♡"}</span>
            {quantos > 0 ? <span className="ml-1 tabular-nums">{quantos}</span> : null}
          </button>
          <button type="button" onClick={() => setRespondendo(!respondendo)} aria-expanded={respondendo} className="min-h-9 text-cinza">
            responder
          </button>
        </div>
        {reacoes.respostas.length ? (
          <ul className="space-y-2 border-l-2 border-linha pl-3">
            {reacoes.respostas.map((r) => (
              <li key={r.id} className="text-[14px] leading-relaxed text-tinta lg:text-[15px]">
                <b className="font-semibold">{quem(r.autor)}</b> <span className="whitespace-pre-line">{r.texto}</span>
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
            className="mt-2 flex gap-2"
          >
            <input autoFocus value={texto_} maxLength={1000} onChange={(e) => setTexto(e.target.value)} aria-label="Sua resposta" placeholder="responder…" className="min-h-10 min-w-0 flex-1 rounded-pill border border-linha bg-creme-quente px-4 text-[14px] outline-none focus:border-bordo" />
            <button type="submit" disabled={!texto_.trim()} className="min-h-10 flex-none rounded-pill bg-bordo px-4 text-[13px] font-semibold text-creme disabled:opacity-50">
              Enviar
            </button>
          </form>
        ) : null}
        {erro ? <p role="alert" className="text-[12px] text-erro">Não deu certo. Tente de novo.</p> : null}
      </div>
    </li>
  );
}

const GUARDADOS = "bookside-lacres";

/** a conversa: o que passa da sua página fica lacrado no topo; o resto tem coração e respostas */
export function ListaDeMensagens({ mensagens, meu, className = "", corrido = false }: { mensagens: Atividade[]; meu: Progresso | undefined; className?: string; corrido?: boolean }) {
  const { membros, eu } = useClube();
  const ids = mensagens.map((m) => m.id);
  const reacoes = useConsulta(() => reacoesDe(ids), [ids.join()]);
  const [abertas, setAbertas] = useState<string[]>([]);
  const [rompidas, setRompidas] = useState<string[]>([]);

  const cheguei = ateOnde(meu);
  const trancados: Recado[] = mensagens.flatMap((a) => {
    const { marca } = marcaDe(a);
    const pagina = marca?.tipo === "pagina" ? marca.pagina : null;
    const trancada = !!pagina && a.autor !== eu && !abertas.includes(a.id) && (cheguei === null || cheguei < pagina);
    return trancada ? [{ id: a.id, autor: a.autor, pagina }] : [];
  });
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

  const nome = (id: string) => nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "alguém";
  // um cartão por pessoa: o recado mais perto de abrir e quantos vêm depois
  const lacrados = new Map<string, typeof trancados>();
  for (const r of [...trancados].sort((a, b) => a.pagina - b.pagina)) lacrados.set(r.autor, [...(lacrados.get(r.autor) ?? []), r]);

  return (
    <div className={className}>
      <ul className={corrido ? "" : "space-y-2.5"}>
        {[...lacrados].map(([autor, dele]) => {
          const pagina = dele[0].pagina;
          return (
            <li key={`lacre-${autor}`} className={`text-[13px] text-cinza lg:text-[14px] ${corrido ? "border-t border-linha py-3.5" : "rounded-[20px] border-[1.5px] border-dashed border-bordo/35 p-4"}`}>
              <b className="font-semibold text-bordo">{nome(autor).toLowerCase()}</b> deixou {dele.length === 1 ? "um recado" : `${dele.length} recados`} · abre quando você chegar na pág. {pagina}
              {cheguei === null ? (
                <button
                  type="button"
                  onClick={() => {
                    const ids = dele.filter((r) => r.pagina === pagina).map((r) => r.id);
                    setAbertas((a) => [...a, ...ids]);
                    setRompidas((r) => [...r, ...ids]);
                  }}
                  className="mt-1 block min-h-9 font-semibold text-bordo underline underline-offset-4"
                >
                  já passei da pág. {pagina}
                </button>
              ) : null}
            </li>
          );
        })}
        {mensagens
          .filter((a) => !trancados.some((t) => t.id === a.id))
          .map((a) => (
            <Mensagem
              key={a.id}
              corrido={corrido}
              a={a}
              rompida={rompidas.includes(a.id)}
              aoMudar={() => reacoes.recarregar()}
              reacoes={{ coracoes: reacoes.dados?.curtidas.filter((c) => c.atividade_id === a.id).map((c) => c.autor) ?? [], respostas: reacoes.dados?.respostas.filter((c) => c.atividade_id === a.id) ?? [] }}
            />
          ))}
      </ul>
    </div>
  );
}
