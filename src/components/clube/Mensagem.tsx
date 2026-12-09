"use client";

import { useState } from "react";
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
function ateOnde(p: Progresso | undefined): number | null {
  if (!p) return 0;
  if (p.status === "terminei") return Infinity;
  if (!p.numero) return 0;
  if (p.unidade === "pagina" || !p.unidade) return p.numero;
  return null;
}

function Cadeado() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
      <path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
    </svg>
  );
}

type Reacoes = { coracoes: string[]; respostas: Comentario[] };

function Mensagem({ a, meu, reacoes, aoMudar }: { a: Atividade; meu: Progresso | undefined; reacoes: Reacoes; aoMudar: () => void }) {
  const { membros, eu } = useClube();
  const { marca, texto } = marcaDe(a);
  const quem = (id: string) => (id === eu ? "Você" : nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "Alguém");
  const pessoaDe = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa ?? null;
  const pagina = marca?.tipo === "pagina" ? marca.pagina : null;
  const cheguei = ateOnde(meu);
  const trancada = !!pagina && a.autor !== eu && (cheguei === null || cheguei < pagina);
  const [ver, setVer] = useState(false);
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
    <li className="flex gap-3 py-3">
      <Avatar pessoa={pessoaDe(a.autor)} tamanho={36} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px]">
          <b className="font-semibold text-tinta">{quem(a.autor)}</b>{" "}
          <span className="text-cinza">
            · {quando(a.criado_em)}
            {pagina ? ` · pág. ${pagina}` : ""}
          </span>
        </p>
        {trancada && !ver ? (
          <div className="mt-1 flex items-center gap-2 rounded-xl border border-dashed border-linha bg-creme-quente px-3 py-2.5 text-[13px] text-cinza">
            <Cadeado />
            <span className="min-w-0 flex-1">abre quando você chegar na pág. {pagina}</span>
            {/* quem marca por capítulo não tem como destrancar pela página */}
            {cheguei === null ? (
              <button type="button" onClick={() => setVer(true)} className="min-h-9 flex-none font-semibold text-bordo">
                já passei
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <p className="mt-0.5 whitespace-pre-line text-[15px] leading-relaxed text-tinta">{texto}</p>
            <div className="flex items-center gap-4 text-[13px] font-semibold">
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
                  <li key={r.id} className="text-[14px] leading-relaxed text-tinta">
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
          </>
        )}
        {erro ? <p role="alert" className="text-[12px] text-erro">Não deu certo. Tente de novo.</p> : null}
      </div>
    </li>
  );
}

/** a conversa: cada mensagem com coração e respostas; o que passa da sua página fica trancado */
export function ListaDeMensagens({ mensagens, meu, className = "" }: { mensagens: Atividade[]; meu: Progresso | undefined; className?: string }) {
  const ids = mensagens.map((m) => m.id);
  const reacoes = useConsulta(() => reacoesDe(ids), [ids.join()]);
  return (
    <ul className={`divide-y divide-linha ${className}`}>
      {mensagens.map((a) => (
        <Mensagem
          key={a.id}
          a={a}
          meu={meu}
          aoMudar={() => reacoes.recarregar()}
          reacoes={{ coracoes: reacoes.dados?.curtidas.filter((c) => c.atividade_id === a.id).map((c) => c.autor) ?? [], respostas: reacoes.dados?.respostas.filter((c) => c.atividade_id === a.id) ?? [] }}
        />
      ))}
    </ul>
  );
}
