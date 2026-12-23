"use client";

import { Titulo } from "@/components/ui/Titulo";
import { useState } from "react";
import { createPortal } from "react-dom";
import { CapaAuto } from "@/components/CapaAuto";
import { PrateleirasDoClube } from "@/components/clube/PrateleirasDoClube";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { useClube } from "@/components/clube/Contexto";
import { PeriodoDoClube, useAnosDoClube } from "@/components/clube/Periodo";
import { anoDe } from "@/components/clube/Conquistas";
import { adicionarLidoAoClube, fichasDoClube, modoDe, progressoDoClube, quemTrouxe, type Ficha, type LivroDoClube, type Membro, type Progresso } from "@/lib/clubes";
import { ehAviso } from "@/lib/conversa";
import { atividadesDoClube, useConsulta } from "@/lib/social";
import { Avatar } from "@/components/social/Pessoas";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** Quem organiza monta o histórico: um livro que o clube leu antes de usar o app. */
export function AdicionarLido({ rotulo = "+ Adicionar livro já lido", className = "min-h-11 text-[13px] font-semibold text-bordo", aoAdicionar }: { rotulo?: string; className?: string; aoAdicionar?: (l: LivroDoClube["livro"]) => void }) {
  const { clube, recarregar } = useClube();
  const hoje = new Date();
  const [aberto, setAberto] = useState(false);
  const [livro, setLivro] = useState<LivroDoClube["livro"] | null>(null);
  const [mes, setMes] = useState(`${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const fechar = () => {
    setAberto(false);
    setLivro(null);
    setErro(false);
  };
  async function salvar() {
    if (!livro) return;
    setOcupado(true);
    setErro(false);
    try {
      await adicionarLidoAoClube(clube.id, livro, new Date(Math.min(Date.parse(`${mes}-15T12:00:00`), Date.now())).toISOString());
      aoAdicionar?.(livro);
      fechar();
      recarregar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }
  if (!aberto)
    return (
      <button type="button" onClick={() => setAberto(true)} className={className}>
        {rotulo}
      </button>
    );
  if (!livro)
    return (
      <div className="mt-3">
        <BuscarLivro rotulo="Qual livro o clube leu?" acao="Escolher" aoFechar={fechar} aoEscolher={(l) => setLivro(l)} />
      </div>
    );
  return (
    <div className="mt-3 rounded-2xl border border-linha bg-creme-quente p-4">
      <p className="text-[14px] text-tinta">
        <b className="font-semibold">{tituloLimpo(livro.titulo)}</b> <span className="text-cinza">· {livro.autor}</span>
      </p>
      <label className="mt-3 block">
        <span className="text-[12px] font-semibold text-cinza">Quando o clube terminou</span>
        <input
          type="month"
          value={mes}
          max={`${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`}
          onChange={(e) => setMes(e.target.value)}
          className="mt-1 block w-full rounded-xl border border-linha bg-creme px-4 py-2.5 text-[15px]"
        />
      </label>
      <p className="mt-2 text-[12px] text-cinza">Depois, cada pessoa pode abrir o livro e deixar a nota dela.</p>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={ocupado || !mes} onClick={salvar} className="min-h-11 flex-1 rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
          {ocupado ? "Adicionando…" : "Adicionar aos lidos"}
        </button>
        <button type="button" onClick={() => setLivro(null)} className="min-h-11 rounded-pill border border-bordo/40 px-4 text-[14px] font-semibold text-bordo">
          Trocar livro
        </button>
      </div>
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para adicionar. Tente de novo.</p> : null}
    </div>
  );
}

export function Lidos() {
  const { clube, lidos, livros, organizo, membros, eu } = useClube();
  const anos = useAnosDoClube(livros);
  const [ano, setAno] = useState<number | null>(null);
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const doPeriodo = ano === null ? lidos : lidos.filter((l) => anoDe(l) === ano);
  const fichas = useConsulta(() => fichasDoClube(lidos.map((l) => l.id)), [lidos.map((l) => l.id).join()]);
  const progresso = useConsulta(() => progressoDoClube(lidos.map((l) => l.id)), [lidos.map((l) => l.id).join()]);
  const recados = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  if (!lidos.length)
    return organizo ? (
      <section aria-label="Livros já lidos" className="mt-2">
        <Titulo>já lemos</Titulo>
        <p className="mt-1 text-[13px] text-cinza">O clube já existia antes do app? Adicione os livros que vocês leram.</p>
        <AdicionarLido />
      </section>
    ) : <section><Titulo>já lemos</Titulo><p className="mt-3 text-sm text-cinza">Quando o clube terminar a primeira leitura, ela aparece aqui.</p></section>;
  const nRecados = (livroId: string) => (recados.dados ?? []).filter((a) => !ehAviso(a) && a.livro.id === livroId).length;
  const mediaDe = (id: string) => {
    const ns = (fichas.dados ?? []).filter((f: Ficha) => f.clube_livro_id === id && f.nota).map((f) => f.nota as number);
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null;
  };
  // leu = tem ficha do livro, ou marcou progresso como "terminei" (nem todo clube lê tudo junto)
  const leuDe = (livroId: string, usuarioId: string) =>
    (fichas.dados ?? []).some((f) => f.clube_livro_id === livroId && f.autor === usuarioId) ||
    (progresso.dados ?? []).some((p) => p.clube_livro_id === livroId && p.usuario_id === usuarioId && p.status === "terminei");
  const abertoLivro = abertoId ? lidos.find((l) => l.id === abertoId) ?? null : null;
  return (
    <section aria-labelledby="lidos" className="mt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <Titulo id="lidos">
          já lemos <span className="text-[15px] text-cinza">· {doPeriodo.length}</span>
        </Titulo>
        <PeriodoDoClube anos={anos} ano={ano} onMudar={setAno} />
      </div>
      {organizo ? <AdicionarLido /> : null}
      <p className="mt-1 text-[12px] text-cinza">toque no livro para ver a conversa, ou nos rostinhos para ver quem já leu</p>
      {!doPeriodo.length ? <p className="mt-3 text-[13px] text-cinza">Nenhum livro terminado em {ano}.</p> : null}
      <PrateleirasDoClube livros={doPeriodo} legenda={l => {
          const m = mediaDe(l.id);
          const n = nRecados(l.livro.id);
          const quem = quemTrouxe(l, membros, eu, modoDe(clube));
          const leram = membros.filter((mb) => leuDe(l.id, mb.usuario_id));
          return <>
              <p className="line-clamp-2 text-[12px] font-semibold leading-snug text-tinta">{tituloLimpo(l.livro.titulo)}</p>
              <p className="text-[11px] text-cinza">
                {m !== null ? `★ ${m.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}` : "sem notas"}
                {l.encerrado_em ? ` · ${new Date(l.encerrado_em).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", "")}` : ""}
              </p>
              {quem ? <p className="line-clamp-1 text-[10px] italic text-cinza">{quem}</p> : null}
              {n ? <p className="text-[11px] text-bordo">{n} {n === 1 ? "recado" : "recados"}</p> : null}
              {membros.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setAbertoId(l.id)}
                  className="mt-1.5 flex items-center"
                  aria-label={`Ver quem já leu ${tituloLimpo(l.livro.titulo)}`}
                >
                  {leram.slice(0, 4).map((mb, i) => (
                    <Avatar key={mb.usuario_id} pessoa={mb.pessoa} tamanho={16} className={`border-2 border-creme ${i ? "-ml-1.5" : ""}`} />
                  ))}
                  {membros.length - leram.length > 0 ? (
                    <span className="-ml-1.5 flex size-4 flex-none items-center justify-center rounded-full border-2 border-creme bg-bege text-[7px] font-bold text-cinza">
                      +{membros.length - leram.length}
                    </span>
                  ) : null}
                  <span className="ml-1 text-[9.5px] font-semibold text-bordo">
                    {leram.length}/{membros.length}
                  </span>
                </button>
              ) : null}
          </>;
      }} />
      {abertoLivro ? (
        <QuemLeuFolha
          l={abertoLivro}
          membros={membros}
          eu={eu}
          fichas={fichas.dados ?? []}
          progresso={progresso.dados ?? []}
          aoFechar={() => setAbertoId(null)}
        />
      ) : null}
    </section>
  );
}

/** a lista de quem já leu, quem está lendo e quem ainda não começou aquele livro do clube, numa folha que sobe de baixo */
function QuemLeuFolha({ l, membros, eu, fichas, progresso, aoFechar }: {
  l: LivroDoClube;
  membros: Membro[];
  eu: string | null;
  fichas: Ficha[];
  progresso: Progresso[];
  aoFechar: () => void;
}) {
  const statusDe = (usuarioId: string): { estado: "terminou" | "lendo" | "nao"; nota?: number | null } => {
    const ficha = fichas.find((f) => f.clube_livro_id === l.id && f.autor === usuarioId);
    if (ficha) return { estado: "terminou", nota: ficha.nota };
    const marca = progresso.find((p) => p.clube_livro_id === l.id && p.usuario_id === usuarioId);
    if (marca?.status === "terminei") return { estado: "terminou" };
    if (marca?.status === "lendo") return { estado: "lendo" };
    return { estado: "nao" };
  };
  const ordem = { terminou: 0, lendo: 1, nao: 2 } as const;
  const ordenados = [...membros].sort((a, b) => ordem[statusDe(a.usuario_id).estado] - ordem[statusDe(b.usuario_id).estado]);
  const leram = ordenados.filter((mb) => statusDe(mb.usuario_id).estado === "terminou").length;
  return createPortal(
    <div className="fixed inset-0 z-[90]">
      <button type="button" aria-label="Fechar" onClick={aoFechar} className="absolute inset-0 size-full bg-[#27272566]" />
      <section
        role="dialog"
        aria-modal
        aria-label={`Quem já leu ${tituloLimpo(l.livro.titulo)}`}
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[80dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[28px] bg-creme-quente text-tinta shadow-[0_-10px_40px_-12px_rgba(43,20,32,.4)]"
      >
        <button type="button" aria-label="Fechar" onClick={aoFechar} className="mx-auto grid h-7 w-24 flex-none place-items-center pt-2">
          <span className="block h-1 w-10 rounded-full bg-linha" />
        </button>
        <div className="flex-none px-5 pb-3">
          <div className="flex items-center gap-3">
            <CapaAuto livro={l.livro} className="h-[72px] w-12 flex-none rounded-[4px]" />
            <div className="min-w-0">
              <p className="font-display text-[16px] font-medium text-bordo">{tituloLimpo(l.livro.titulo)}</p>
              <p className="mt-0.5 text-[12px] text-cinza">{l.livro.autor}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-none items-baseline justify-between border-t border-linha px-5 pt-3 pb-1">
          <h2 className="text-[15px] font-semibold text-bordo">quem já leu</h2>
          <p className="text-[12px] font-semibold text-cinza">
            {leram} de {membros.length}
          </p>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
          {ordenados.map((mb) => {
            const s = statusDe(mb.usuario_id);
            return (
              <li key={mb.usuario_id} className="flex items-center gap-3 border-b border-linha py-2.5 last:border-0">
                <Avatar pessoa={mb.pessoa} tamanho={34} className={s.estado === "nao" ? "opacity-50" : ""} />
                <div className="min-w-0 flex-1">
                  <p className={`text-[13px] font-semibold ${s.estado === "nao" ? "text-cinza" : "text-tinta"}`}>
                    {mb.usuario_id === eu ? "você" : mb.pessoa.nome || mb.pessoa.usuario || "alguém"}
                  </p>
                  <p className="text-[11px] text-cinza">
                    {s.estado === "terminou"
                      ? s.nota
                        ? `★ ${s.nota.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}`
                        : "sem nota"
                      : s.estado === "lendo"
                        ? "lendo agora"
                        : "ainda não começou"}
                  </p>
                </div>
                {s.estado === "terminou" ? (
                  <svg aria-hidden width="20" height="20" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="46" fill="var(--color-bordo)" />
                    <path d="M32 52l13 13 23-27" stroke="var(--color-creme)" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>,
    document.body,
  );
}
