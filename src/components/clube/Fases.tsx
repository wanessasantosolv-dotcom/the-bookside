"use client";

import Link from "next/link";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { Roleta } from "@/components/clube/Roleta";
import { metasCom, useClube, nomeCurto } from "@/components/clube/Contexto";
import { Avatares } from "@/components/clube/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import {
  apagarLivroDoClube,
  comecarLeitura,
  desmarcarEncontro,
  editarClube,
  encerrarLeitura,
  escolherLivroDaVez,
  fichasDe,
  livroPessoalDoClube,
  marcarEncontro,
  marcarMarca,
  marcarProgresso,
  minhasSugestoesNoMes,
  mudarPrazo,
  presencasDe,
  responderPresenca,
  sugerir,
  votar,
  type Encontro,
  type Ficha,
  type RespostaPresenca,
  type LivroDoClube,
} from "@/lib/clubes";
import { FichaDoClube } from "@/components/clube/FichaDoClube";
import { usePerfil } from "@/lib/perfil-store";
import { marcaDe } from "@/lib/conversa";
import { atividadesDoClube, publicarAtividade, useConsulta } from "@/lib/social";

// ───────── peças pequenas ─────────

const botao = "inline-flex min-h-12 w-full items-center justify-center rounded-pill bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-50";
const botaoLeve = "inline-flex min-h-11 items-center justify-center rounded-pill border border-bordo/40 px-5 text-[14px] font-semibold text-bordo disabled:opacity-50";
const link = "min-h-11 text-[13px] font-semibold text-bordo underline-offset-4 hover:underline disabled:opacity-50";
const rotulo = "text-[12px] font-semibold text-cinza";

const dia = (iso: string, extra: Intl.DateTimeFormatOptions = {}) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", ...extra }).replace(".", "");
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const daquiA = (dias: number) => {
  const d = new Date(Date.now() + dias * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const faltam = (iso: string) => {
  const hoje = new Date();
  return Math.round((Date.parse(`${iso.slice(0, 10)}T12:00:00`) - new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12).getTime()) / 86400000);
};

function Cartao({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-linha bg-creme-quente p-5 ${className}`}>{children}</section>;
}

function LivroGrande({ l, sobre }: { l: LivroDoClube; sobre?: string }) {
  return (
    <div className="flex items-center gap-4">
      <CapaAuto livro={l.livro} className="h-[108px] w-[72px] flex-none rounded-[4px] shadow-sm" />
      <div className="min-w-0">
        {sobre ? <p className={rotulo}>{sobre}</p> : null}
        <h2 className="mt-0.5 font-revista text-[24px] leading-tight text-ameixa">{l.livro.titulo}</h2>
        <p className="mt-0.5 text-[13px] text-cinza">{l.livro.autor}</p>
      </div>
    </div>
  );
}

/** Até quando ler: uma data, ou sem data para terminar (vazio). */
function AteQuando({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  return (
    <div>
      <label className="block">
        <span className={rotulo}>Ler até</span>
        <input
          type="date"
          value={valor}
          min={daquiA(0)}
          disabled={!valor}
          onChange={(e) => e.target.value && aoMudar(e.target.value)}
          className="mt-1 block w-full min-w-0 rounded-xl border border-linha bg-creme-quente px-3 py-3 text-[16px] outline-none focus:border-bordo disabled:opacity-50"
        />
      </label>
      <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-3 text-[14px] text-tinta">
        <input type="checkbox" checked={!valor} onChange={(e) => aoMudar(e.target.checked ? "" : daquiA(30))} className="size-5 accent-bordo" />
        Sem data para terminar
      </label>
    </div>
  );
}

/** Quem organiza muda o prazo com a leitura em andamento. */
function MudarPrazo({ l, aoFechar }: { l: LivroDoClube; aoFechar: () => void }) {
  const { recarregar } = useClube();
  const atual = l.prazo?.slice(0, 10) ?? "";
  const [prazo, setPrazo] = useState(atual && atual < daquiA(0) ? daquiA(14) : atual);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  return (
    <div className="mt-4 rounded-2xl border border-linha bg-creme p-4">
      <AteQuando valor={prazo} aoMudar={setPrazo} />
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            setErro(false);
            try {
              await mudarPrazo(l.id, prazo || null);
              recarregar();
              aoFechar();
            } catch {
              setErro(true);
              setOcupado(false);
            }
          }}
          className="min-h-12 flex-1 rounded-pill bg-bordo px-4 text-[14px] font-semibold text-creme disabled:opacity-50"
        >
          {ocupado ? "Salvando…" : prazo ? `Ler até ${dia(prazo)}` : "Deixar sem data"}
        </button>
        <button type="button" onClick={aoFechar} className={botaoLeve}>
          Cancelar
        </button>
      </div>
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

// ───────── rodízio: a ordem de quem escolhe ─────────

/**
 * A ordem do rodízio, com o livro que cada pessoa já escolheu. Quem organiza
 * muda a ordem com as setas; serve na fase de escolher e ao lado da leitura,
 * para o clube saber os próximos livros.
 */
export function OrdemDoRodizio({ titulo }: { titulo?: string }) {
  const { clube, rodizio, eu, organizo, recarregar } = useClube();
  const [ordem, setOrdem] = useState<string[] | null>(null);
  const [erro, setErro] = useState(false);
  const ids = ordem ?? rodizio.ordem.map((m) => m.usuario_id);
  const pessoa = (id: string) => rodizio.ordem.find((m) => m.usuario_id === id);

  async function mover(i: number, para: number) {
    if (para < 0 || para >= ids.length) return;
    const nova = [...ids];
    [nova[i], nova[para]] = [nova[para], nova[i]];
    setOrdem(nova);
    setErro(false);
    try {
      await editarClube(clube.id, { metas: metasCom(clube, "rodizio", nova) });
      recarregar();
    } catch {
      setOrdem(null);
      setErro(true);
    }
  }

  if (!ids.length) return null;
  return (
    <div>
      {titulo ? <p className={rotulo}>{titulo}</p> : null}
      <ol className="mt-2 divide-y divide-linha">
        {ids.map((id, i) => {
          const m = pessoa(id);
          if (!m) return null;
          const livro = rodizio.escolhas.get(id);
          const marca = rodizio.lendo?.usuario_id === id ? "lendo agora" : rodizio.vez?.usuario_id === id ? (rodizio.lendo ? "próxima" : "agora") : null;
          return (
            <li key={id} className="flex items-center gap-3 py-2.5">
              <span className={`grid size-6 flex-none place-items-center rounded-full text-[12px] font-semibold ${marca ? "bg-bordo text-creme" : "border border-linha text-cinza"}`}>{i + 1}</span>
              <Avatar pessoa={m.pessoa} tamanho={32} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-tinta">
                  {id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario}
                  {marca ? <span className="ml-2 text-[12px] font-semibold text-bordo">{marca}</span> : null}
                </p>
                <p className="truncate text-[12px] text-cinza">{livro ? livro.livro.titulo : rodizio.lendo?.usuario_id === id ? "está sendo lido" : "ainda não escolheu"}</p>
              </div>
              {livro ? <CapaAuto livro={livro.livro} className="h-12 w-8 flex-none rounded-[2px]" /> : null}
              {organizo && ids.length > 1 ? (
                <span className="flex flex-none flex-col">
                  <button type="button" aria-label={`Subir ${nomeCurto(m.pessoa.nome)}`} disabled={i === 0} onClick={() => mover(i, i - 1)} className="grid h-6 w-9 place-items-center text-bordo disabled:opacity-25">
                    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15 6-6 6 6" /></svg>
                  </button>
                  <button type="button" aria-label={`Descer ${nomeCurto(m.pessoa.nome)}`} disabled={i === ids.length - 1} onClick={() => mover(i, i + 1)} className="grid h-6 w-9 place-items-center text-bordo disabled:opacity-25">
                    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
      {erro ? <p role="alert" className="mt-1 text-[13px] text-erro">Só quem modera o clube muda a ordem.</p> : null}
    </div>
  );
}

/** ao lado da leitura: quem escolhe depois, para o clube já saber os próximos livros */
export function ProximasDoRodizio() {
  const { jeito, rodizio } = useClube();
  if (jeito !== "rodizio" || rodizio.ordem.length < 2) return null;
  return (
    <Cartao>
      <OrdemDoRodizio titulo="Próximas leituras" />
    </Cartao>
  );
}

// ───────── 1 · escolher ─────────

export function FaseEscolher() {
  const { clube, sugeridos, membros, jeito, organizo, eu, recarregar, votacao, rodizio } = useClube();
  const [buscando, setBuscando] = useState<"sugerir" | "escolher" | "meu" | null>(null);
  const [ate, setAte] = useState(daquiA(3));
  const hojeIso = daquiA(0);
  // na votação: primeiro sugestões, depois votação aberta (com data para acabar, se quiser)
  const etapa: "sugestoes" | "aberta" | "encerrada" | null =
    jeito !== "votacao" ? null : !votacao.aberta ? "sugestoes" : votacao.ate && votacao.ate < hojeIso ? "encerrada" : "aberta";
  const maisVotos = Math.max(0, ...sugeridos.map((l) => l.votos.length));
  const empatados = etapa && maisVotos > 0 ? sugeridos.filter((l) => l.votos.length === maisVotos) : [];
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [sorteado, setSorteado] = useState(false);
  const [prazo, setPrazo] = useState(daquiA(30));
  // "escolher outro livro direto": primeiro o livro, depois até quando ler
  const [direto, setDireto] = useState<LivroDoClube["livro"] | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const feitas = useConsulta(() => minhasSugestoesNoMes(clube.id), [clube.id, sugeridos.length]);
  const restam = clube.limite_sugestoes && feitas.dados !== undefined ? Math.max(0, clube.limite_sugestoes - feitas.dados) : null;
  const nome = (id: string | null) => nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "alguém";
  const alvo = sugeridos.find((l) => l.id === (escolhido ?? sugeridos[0]?.id)) ?? null;
  // rodízio: o livro da pessoa da vez é o que começa
  const daVez = jeito === "rodizio" && rodizio.vez ? rodizio.escolhas.get(rodizio.vez.usuario_id) ?? null : null;
  const minha = eu ? rodizio.escolhas.get(eu) : undefined;

  async function alternarVoto(l: LivroDoClube) {
    const votei = l.votos.some((v) => v.usuario_id === eu);
    await votar(l.id, !votei).catch(() => setErro("Não deu para votar agora."));
    recarregar();
  }

  async function abrirVotacao(abrir: boolean) {
    setOcupado(true);
    setErro(null);
    try {
      await editarClube(clube.id, { metas: metasCom(clube, "votacao", abrir ? { aberta: true, desde: new Date().toISOString(), ate: ate || null } : null) });
      if (abrir)
        await publicarAtividade({
          tipo: "clube",
          livro: { id: `clube-${clube.id}`, titulo: clube.nome, autor: "" },
          texto: `abriu a votação da próxima leitura${ate ? `, até ${dia(ate)}` : ""}`,
          clube_id: clube.id,
        }).catch(() => {});
      recarregar();
    } catch {
      setErro("Não deu para mudar a votação agora.");
    } finally {
      setOcupado(false);
    }
  }

  async function comecar(l = alvo) {
    if (!l) return;
    setOcupado(true);
    setErro(null);
    try {
      await comecarLeitura(clube.id, l.id, prazo || null);
      // a próxima rodada começa de novo pelas sugestões
      if ((clube.metas as { votacao?: unknown } | null)?.votacao) await editarClube(clube.id, { metas: metasCom(clube, "votacao", null) }).catch(() => {});
      if (jeito === "sorteio" && sorteado)
        await publicarAtividade({
          tipo: "clube",
          livro: l.livro,
          texto: `sorteou a próxima leitura: ${l.livro.titulo}`,
          clube_id: clube.id,
          sorteio: { ids: sugeridos.map((x) => x.id), escolhido: l.id },
        }).catch(() => {});
      recarregar();
    } catch {
      setErro("Não deu para começar a leitura. Tente de novo.");
      setOcupado(false);
    }
  }

  async function comecarDireto() {
    if (!direto) return;
    setOcupado(true);
    setErro(null);
    try {
      await escolherLivroDaVez(clube.id, direto, prazo || null);
      if ((clube.metas as { votacao?: unknown } | null)?.votacao) await editarClube(clube.id, { metas: metasCom(clube, "votacao", null) }).catch(() => {});
      recarregar();
    } catch {
      setErro("Não deu para começar a leitura. Tente de novo.");
      setOcupado(false);
    }
  }

  if (direto)
    return (
      <Cartao>
        <p className={rotulo}>Próxima leitura</p>
        <div className="mt-3 flex items-center gap-4">
          <CapaAuto livro={direto} className="h-[108px] w-[72px] flex-none rounded-[4px] shadow-sm" />
          <div className="min-w-0">
            <h2 className="font-revista text-[24px] leading-tight text-ameixa">{direto.titulo}</h2>
            <p className="mt-0.5 text-[13px] text-cinza">{direto.autor}</p>
          </div>
        </div>
        <div className="mt-5">
          <AteQuando valor={prazo} aoMudar={setPrazo} />
        </div>
        <button type="button" disabled={ocupado} onClick={comecarDireto} className={`${botao} mt-4`}>
          {ocupado ? "Começando…" : "Começar a leitura"}
        </button>
        <button type="button" disabled={ocupado} onClick={() => (setDireto(null), setErro(null), setBuscando("escolher"))} className={`${link} mt-1`}>
          Trocar livro
        </button>
        {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      </Cartao>
    );

  if (jeito === "rodizio") {
    const vez = rodizio.vez;
    const quem = !vez ? "" : vez.usuario_id === eu ? "você" : nomeCurto(vez.pessoa.nome) || "alguém";
    const naRoda = !!eu && rodizio.ordem.some((m) => m.usuario_id === eu);
    return (
      <Cartao>
        <p className={rotulo}>Próxima leitura</p>
        <h2 className="mt-1 font-revista text-[24px] leading-tight text-ameixa">{vez?.usuario_id === eu ? "Sua vez de escolher" : `Vez de ${quem}`}</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-cinza">
          {daVez ? `${quem === "você" ? "Você escolheu" : `${quem} escolheu`} ${daVez.livro.titulo}.` : `${quem === "você" ? "Escolha o livro" : `${quem} ainda não escolheu o livro`}.`} Cada um escolhe na sua vez e pode deixar o livro pronto antes.
        </p>
        {daVez ? (
          <div className="mt-4 flex items-center gap-4">
            <CapaAuto livro={daVez.livro} className="h-[108px] w-[72px] flex-none rounded-[4px] shadow-sm" />
            <div className="min-w-0">
              <p className="font-revista text-[20px] leading-tight text-ameixa">{daVez.livro.titulo}</p>
              <p className="mt-0.5 text-[13px] text-cinza">{daVez.livro.autor}</p>
            </div>
          </div>
        ) : null}

        <div className="mt-5 border-t border-linha pt-4">
          <OrdemDoRodizio titulo="A ordem" />
        </div>

        {buscando === "meu" ? (
          <div className="mt-4">
            <BuscarLivro
              rotulo={minha ? "Trocar o meu livro" : "Escolher o meu livro"}
              acao="Escolher"
              aoFechar={() => setBuscando(null)}
              aoEscolher={async (livro) => {
                try {
                  await sugerir(clube.id, livro, "");
                } catch {
                  throw new Error(clube.limite_sugestoes ? `O limite do clube é ${clube.limite_sugestoes} por mês.` : "Não deu para escolher agora.");
                }
                // fica só o livro novo
                const antigos = sugeridos.filter((l) => l.sugerido_por === eu);
                await Promise.all(antigos.map((l) => apagarLivroDoClube(l.id).catch(() => {})));
                setBuscando(null);
                recarregar();
              }}
            />
          </div>
        ) : naRoda ? (
          <button type="button" onClick={() => setBuscando("meu")} className={`${botaoLeve} mt-4 w-full`}>
            {minha ? `Trocar o meu livro · ${minha.livro.titulo}` : "Escolher o meu livro"}
          </button>
        ) : null}

        {organizo && daVez && !buscando ? (
          <div className="mt-5 border-t border-linha pt-4">
            <AteQuando valor={prazo} aoMudar={setPrazo} />
            <button type="button" disabled={ocupado} onClick={() => comecar(daVez)} className={`${botao} mt-3`}>
              {ocupado ? "Começando…" : `Começar ${daVez.livro.titulo}`}
            </button>
          </div>
        ) : null}
        {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      </Cartao>
    );
  }

  return (
    <Cartao>
      <p className={rotulo}>Próxima leitura</p>
      <h2 className="mt-1 font-revista text-[24px] leading-tight text-ameixa">
        {etapa === "sugestoes"
          ? "Hora de sugerir"
          : etapa === "aberta"
            ? `Votação aberta${votacao.ate ? ` até ${dia(votacao.ate)}` : ""}`
            : etapa === "encerrada"
              ? "Votação encerrada"
              : jeito === "sorteio"
                ? "Roleta da próxima leitura"
                : "Sugestões do clube"}
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed text-cinza">
        {etapa === "sugestoes"
          ? "Sugira livros. Quando a lista estiver boa, quem organiza abre a votação."
          : etapa === "aberta"
            ? "Vote em quantos quiser. As sugestões fecharam para a votação ser justa."
            : etapa === "encerrada"
              ? "Quem organiza vai começar a leitura com o mais votado."
              : jeito === "sorteio"
            ? "Sugira livros. Quem organiza gira a roleta e a sorte decide."
            : "Sugira livros. Quem organiza escolhe a próxima leitura."}
      </p>

      {sugeridos.length ? (
        <ul className="mt-4 divide-y divide-linha">
          {sugeridos.map((l) => {
            const votei = l.votos.some((v) => v.usuario_id === eu);
            const marcado = organizo && alvo?.id === l.id;
            return (
              <li key={l.id} className="flex items-center gap-3 py-3">
                <CapaAuto livro={l.livro} className="h-14 w-10 flex-none rounded-[3px]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-tinta">{l.livro.titulo}</p>
                  <p className="truncate text-[12px] text-cinza">
                    {l.livro.autor}
                    {l.sugerido_por ? ` · por ${l.sugerido_por === eu ? "você" : nome(l.sugerido_por)}` : ""}
                  </p>
                </div>
                {etapa === "encerrada" ? (
                  <span className={`min-w-[52px] rounded-pill px-3 py-2 text-center text-[13px] font-semibold ${l.votos.length === maisVotos && maisVotos ? "bg-bordo text-creme" : "bg-creme text-cinza"}`}>
                    {l.votos.length}
                  </span>
                ) : etapa === "aberta" ? (
                  <button
                    type="button"
                    aria-pressed={votei}
                    aria-label={`${votei ? "Tirar voto de" : "Votar em"} ${l.livro.titulo}`}
                    onClick={() => alternarVoto(l)}
                    className={`min-h-10 min-w-[64px] rounded-pill border px-3 text-[13px] font-semibold ${votei ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
                  >
                    {votei ? "✓ " : ""}
                    {l.votos.length}
                  </button>
                ) : etapa === "sugestoes" ? null : organizo && jeito === "moderacao" ? (
                  <button
                    type="button"
                    aria-pressed={marcado}
                    onClick={() => setEscolhido(l.id)}
                    className={`min-h-10 rounded-pill border px-3 text-[13px] font-semibold ${marcado ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
                  >
                    {marcado ? "Escolhido" : "Escolher"}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl bg-creme px-4 py-3 text-[13px] text-cinza">Ninguém sugeriu ainda. Que tal sugerir o primeiro?</p>
      )}

      {buscando === "sugerir" ? (
        <div className="mt-4">
          <BuscarLivro
            rotulo="Sugerir um livro"
            acao="Sugerir"
            aoFechar={() => setBuscando(null)}
            aoEscolher={async (livro) => {
              try {
                await sugerir(clube.id, livro, "");
              } catch {
                throw new Error(clube.limite_sugestoes ? `Cada pessoa pode sugerir ${clube.limite_sugestoes} por mês.` : "Não deu para sugerir agora.");
              }
              setBuscando(null);
              recarregar();
            }}
          />
        </div>
      ) : buscando === "escolher" ? (
        <div className="mt-4">
          <BuscarLivro
            rotulo="Escolher a leitura direto"
            acao="Escolher"
            aoFechar={() => setBuscando(null)}
            aoEscolher={(livro) => {
              setBuscando(null);
              setDireto(livro);
            }}
          />
        </div>
      ) : etapa === "aberta" || etapa === "encerrada" ? null : (
        <button type="button" disabled={restam === 0} onClick={() => setBuscando("sugerir")} className={`${botaoLeve} mt-4 w-full`}>
          + Sugerir livro{restam !== null ? (restam === 0 ? " · limite do mês" : ` · ${restam === 1 ? "resta 1" : `restam ${restam}`}`) : ""}
        </button>
      )}

      {organizo && etapa === "sugestoes" && !buscando ? (
        <div className="mt-5 border-t border-linha pt-4">
          {sugeridos.length >= 2 ? (
            <>
              <label className="block">
                <span className={rotulo}>Votação até (opcional)</span>
                <input type="date" value={ate} min={hojeIso} onChange={(e) => setAte(e.target.value)} className="mt-1 block w-full rounded-xl border border-linha bg-creme px-4 py-2.5 text-[15px]" />
              </label>
              <button type="button" disabled={ocupado} onClick={() => abrirVotacao(true)} className={`${botao} mt-3`}>
                {ocupado ? "Abrindo…" : `Abrir votação · ${sugeridos.length} livros`}
              </button>
              <p className="mt-2 text-[12px] text-cinza">Quando a votação abre, as sugestões fecham e todo mundo pode votar.</p>
            </>
          ) : (
            <p className="text-[13px] text-cinza">Com 2 sugestões ou mais, dá para abrir a votação.</p>
          )}
        </div>
      ) : null}
      {organizo && jeito === "sorteio" && sugeridos.length >= 2 && !buscando ? (
        <div className="mt-5 border-t border-linha pt-5">
          <Roleta
            livros={sugeridos}
            aoSortear={(l) => {
              setEscolhido(l.id);
              setSorteado(true);
            }}
          />
        </div>
      ) : null}
      {organizo && alvo && !buscando && etapa !== "sugestoes" && (jeito !== "sorteio" || sorteado || sugeridos.length === 1) ? (
        <div className="mt-5 border-t border-linha pt-4">
          {empatados.length > 1 ? (
            <div className="mb-3">
              <p className="text-[13px] text-tinta">Empate. Qual começa?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {empatados.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={alvo.id === l.id}
                    onClick={() => setEscolhido(l.id)}
                    className={`min-h-10 rounded-pill border px-3 text-[13px] font-semibold ${alvo.id === l.id ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
                  >
                    {l.livro.titulo}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <p className="text-[13px] text-tinta">
            {jeito === "votacao" ? "Mais votado: " : jeito === "sorteio" ? (sorteado ? "A roleta escolheu: " : "Única sugestão: ") : "Escolhido: "}
            <b className="font-semibold">{alvo.livro.titulo}</b>
          </p>
          <div className="mt-3">
            <AteQuando valor={prazo} aoMudar={setPrazo} />
          </div>
          <button type="button" disabled={ocupado} onClick={() => comecar()} className={`${botao} mt-3`}>
            {ocupado ? "Começando…" : jeito === "votacao" ? "Fechar votação e começar" : "Começar a leitura"}
          </button>
        </div>
      ) : null}
      {organizo && !buscando ? (
        <div className="mt-2 flex flex-wrap gap-x-5">
          {etapa === "aberta" || etapa === "encerrada" ? (
            <button type="button" disabled={ocupado} onClick={() => abrirVotacao(false)} className={link}>
              Voltar para as sugestões
            </button>
          ) : null}
          <button type="button" onClick={() => setBuscando("escolher")} className={link}>
            Escolher outro livro direto
          </button>
        </div>
      ) : null}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </Cartao>
  );
}

// ───────── progresso (lendo e encontro) ─────────

function MeuProgresso({ l }: { l: LivroDoClube }) {
  const { progresso, fichasDaVez, eu, recarregar } = useClube();
  const livros = usePerfil((s) => s.livros);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const meu = progresso.find((p) => p.usuario_id === eu);
  const pessoal = livroPessoalDoClube(livros, l.livro);
  const total = l.livro.paginas ?? pessoal?.paginas ?? 0;
  const atual = meu?.unidade === "pagina" ? meu.numero ?? 0 : pessoal?.paginaAtual ?? 0;
  const terminei = meu?.status === "terminei";
  const [pagina, setPagina] = useState(atual ? String(atual) : "");
  const [ocupado, setOcupado] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState(false);

  async function salvar(fim: boolean) {
    const n = fim ? total || Number(pagina) || 0 : Number(pagina);
    if (!fim && !(n > 0)) return;
    setOcupado(true);
    setErro(false);
    try {
      if (fim) await marcarProgresso(l.id, "terminei");
      else await marcarMarca(l.id, "pagina", n);
      // a estante pessoal anda junto
      const agora = new Date().toISOString();
      editarLivro(
        { id: pessoal?.id ?? l.livro.id, titulo: pessoal?.titulo ?? l.livro.titulo, autor: pessoal?.autor ?? l.livro.autor, capa: pessoal?.capa ?? l.livro.capa },
        fim
          ? { status: "lido", paginaAtual: n || undefined, paginas: total || undefined, lidoEm: agora, iniciadoEm: pessoal?.iniciadoEm ?? agora }
          : { status: "lendo", paginaAtual: n, paginas: total || undefined, iniciadoEm: pessoal?.iniciadoEm ?? agora },
      );
      setSalvo(true);
      setTimeout(() => setSalvo(false), 2500);
      recarregar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }

  // a ficha pode estar no clube, só na estante, ou ainda não existir
  const noClube = fichasDaVez.some((f) => f.autor === eu);
  const naEstante = !!(pessoal?.nota || pessoal?.resenha?.trim());
  if (terminei)
    return (
      <div className="rounded-xl bg-creme px-4 py-3 text-[14px] text-tinta">
        <b className="font-semibold">Você terminou.</b> <span className="text-cinza">Agora é esperar a conversa.</span>
        <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} className="mt-1 block text-[13px] font-semibold text-bordo">
          {noClube ? "Ver minha ficha" : naEstante ? "Levar minha ficha para o clube" : "Preencher minha ficha"}
        </Link>
      </div>
    );
  const pct = total && atual ? Math.min(100, Math.round((atual / total) * 100)) : null;
  return (
    <div className="rounded-xl bg-creme p-4">
      <div className="flex items-baseline justify-between">
        <p className="text-[13px] font-semibold text-tinta">Minha leitura</p>
        <p className="text-[12px] text-cinza">{pct !== null ? `${pct}%` : atual ? `pág. ${atual}` : "ainda não comecei"}</p>
      </div>
      {pct !== null ? (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-linha">
          <div className="h-full rounded-full bg-bordo" style={{ width: `${pct}%` }} />
        </div>
      ) : null}
      <div className="mt-3 flex items-center gap-2">
        <label className="flex flex-1 items-center gap-2 rounded-xl border border-linha bg-creme-quente px-3">
          <span className="text-[13px] text-cinza">Página</span>
          <input
            inputMode="numeric"
            value={pagina}
            onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))}
            placeholder="0"
            aria-label="Em que página você está"
            className="min-h-11 w-full bg-transparent text-[15px] font-semibold outline-none"
          />
          {total ? <span className="flex-none text-[13px] text-cinza">de {total}</span> : null}
        </label>
        <button type="button" disabled={ocupado || !(Number(pagina) > 0)} onClick={() => salvar(false)} className="min-h-11 rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
          {salvo ? "Salvo" : "Salvar"}
        </button>
      </div>
      <button type="button" disabled={ocupado} onClick={() => salvar(true)} className={`${link} mt-1`}>
        Terminei o livro
      </button>
      {erro ? <p role="alert" className="text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}


const isoDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ehLink = (t: string) => /^(https?:\/\/|meet\.|zoom\.|teams\.)/i.test(t.trim());

/** Marcar (ou mudar) o encontro: dia, hora e onde. Só isso. */
function MarcarEncontro({ aoFechar, editar }: { aoFechar: () => void; editar?: Encontro }) {
  const { clube, lendo, recarregar } = useClube();
  const inicio = editar ? new Date(editar.quando) : null;
  const sugestao = lendo?.prazo && lendo.prazo.slice(0, 10) >= isoDe(new Date()) ? lendo.prazo.slice(0, 10) : daquiA(14);
  const [data, setData] = useState(inicio ? isoDe(inicio) : sugestao);
  const [h, setH] = useState(inicio ? inicio.toTimeString().slice(0, 5) : "19:00");
  const [local, setLocal] = useState(editar?.local ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const campo = "mt-1 block w-full min-w-0 rounded-xl border border-linha bg-creme-quente px-3 py-3 text-[16px] outline-none focus:border-bordo";

  async function salvar() {
    setOcupado(true);
    setErro(false);
    try {
      if (editar) await desmarcarEncontro(editar.id);
      await marcarEncontro(clube.id, { titulo: lendo ? `Encontro: ${lendo.livro.titulo}` : "Encontro do clube", quando: new Date(`${data}T${h}:00`).toISOString(), local });
      recarregar();
      aoFechar();
    } catch {
      setErro(true);
      setOcupado(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-linha bg-creme p-4">
      <p className="font-revista text-[20px] text-ameixa">{editar ? "Mudar o encontro" : "Marcar encontro"}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[3fr_2fr] sm:gap-2">
        <label>
          <span className={rotulo}>Dia</span>
          <input type="date" value={data} min={daquiA(0)} onChange={(e) => setData(e.target.value)} className={campo} />
        </label>
        <label>
          <span className={rotulo}>Hora</span>
          <input type="time" value={h} onChange={(e) => setH(e.target.value)} className={campo} />
        </label>
      </div>
      <label className="mt-3 block">
        <span className={rotulo}>Onde {local.trim() && ehLink(local) ? "· online" : ""}</span>
        <input value={local} onChange={(e) => setLocal(e.target.value.slice(0, 120))} placeholder="Lugar ou link da chamada (opcional)" className={`${campo} placeholder:text-cinza/70`} />
      </label>
      {editar ? <p className="mt-2 text-[12px] text-cinza">As confirmações de presença recomeçam.</p> : null}
      <button type="button" disabled={ocupado || !data || !h} onClick={salvar} className="mt-4 min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50">
        {ocupado ? "Salvando…" : editar ? "Salvar mudança" : "Marcar encontro"}
      </button>
      <button type="button" onClick={aoFechar} className="mt-1 min-h-11 w-full text-[14px] font-semibold text-cinza">
        Cancelar
      </button>
      {erro ? <p role="alert" className="mt-1 text-center text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

function EncerrarLeitura({ texto = "Encerrar leitura" }: { texto?: string }) {
  const { lendo, recarregar } = useClube();
  const [certeza, setCerteza] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (!lendo) return null;
  if (!certeza)
    return (
      <button type="button" onClick={() => setCerteza(true)} className={link}>
        {texto}
      </button>
    );
  return (
    <div className="mt-2 rounded-xl bg-creme p-3 text-[13px] text-tinta">
      <p>{lendo.livro.titulo} vai para os lidos e o clube volta a escolher.</p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            await encerrarLeitura(lendo.id).catch(() => {});
            recarregar();
          }}
          className="min-h-10 rounded-pill bg-bordo px-4 font-semibold text-creme disabled:opacity-50"
        >
          {ocupado ? "Encerrando…" : "Encerrar"}
        </button>
        <button type="button" onClick={() => setCerteza(false)} className="min-h-10 px-3 font-semibold text-cinza">
          Voltar
        </button>
      </div>
    </div>
  );
}

// ───────── 2 · lendo ─────────

/**
 * Quem está lendo e por onde anda: uma linha por pessoa, com foto, barra e página.
 * No fechamento, a mesma lista mostra a nota que cada pessoa deu.
 */
function MembrosDaLeitura({ l, modo = "progresso" }: { l: LivroDoClube; modo?: "progresso" | "notas" }) {
  const { membros, progresso, fichasDaVez, eu } = useClube();
  const [todos, setTodos] = useState(false);
  const total = l.livro.paginas ?? 0;
  const linhas = membros
    .map((m) => {
      const p = progresso.find((x) => x.usuario_id === m.usuario_id);
      const terminou = p?.status === "terminei";
      const pagina = p?.unidade === "pagina" ? p.numero ?? 0 : 0;
      const pct = terminou ? 100 : total && pagina ? Math.min(99, Math.round((pagina / total) * 100)) : 0;
      const nota = fichasDaVez.find((f) => f.autor === m.usuario_id)?.nota ?? null;
      return { m, terminou, pagina, pct, nota, souEu: m.usuario_id === eu };
    })
    .sort((a, b) => (modo === "notas" ? Number(!!b.nota) - Number(!!a.nota) : 0) || b.pct - a.pct || Number(b.souEu) - Number(a.souEu));
  const visiveis = todos ? linhas : linhas.slice(0, 5);
  const terminaram = linhas.filter((x) => x.terminou).length;
  const comNota = linhas.filter((x) => x.nota).length;
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between">
        <p className={rotulo}>{modo === "notas" ? "As notas do clube" : "Quem está lendo"}</p>
        <p className="text-[12px] text-cinza">
          {modo === "notas" ? `${comNota} de ${linhas.length} deram nota` : `${terminaram} de ${linhas.length} terminaram`}
        </p>
      </div>
      <ul className="mt-2 space-y-2.5">
        {visiveis.map(({ m, terminou, pagina, pct, nota, souEu }) => (
          <li key={m.usuario_id} className="flex items-center gap-3">
            <Avatar pessoa={m.pessoa} tamanho={30} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className={`truncate text-[13px] ${souEu ? "font-semibold text-bordo" : "font-semibold text-tinta"}`}>{souEu ? "Você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "Alguém"}</span>
                <span className="flex-none text-[12px] text-cinza">
                  {modo === "notas"
                    ? nota
                      ? <span className="font-semibold text-bordo">{nota.toLocaleString("pt-BR")} ★</span>
                      : "sem nota ainda"
                    : terminou
                      ? "terminou ✓"
                      : pagina
                        ? `pág. ${pagina}${total ? ` · ${pct}%` : ""}`
                        : "não começou"}
                </span>
              </div>
              {modo === "progresso" ? (
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-linha">
                  <div className={`h-full rounded-full ${terminou ? "bg-oliva" : souEu ? "bg-bordo" : "bg-bordo/60"}`} style={{ width: `${Math.max(pct, pagina ? 3 : 0)}%` }} />
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {linhas.length > 5 ? (
        <button type="button" onClick={() => setTodos(!todos)} className={`${link} mt-1`}>
          {todos ? "Mostrar menos" : `Ver todas as ${linhas.length} pessoas`}
        </button>
      ) : null}
    </div>
  );
}

/**
 * A trilha da leitura: uma estrada da primeira página até o fim, com um pino
 * para cada pessoa na altura em que está. Quem está perto divide a altura em
 * faixas para não ficar um em cima do outro. O tracinho "ritmo" mostra onde
 * daria para estar hoje para terminar no prazo.
 */
function TrilhaDaLeitura({ l }: { l: LivroDoClube }) {
  const { membros, progresso, eu } = useClube();
  const total = l.livro.paginas ?? 0;
  const pessoas = membros
    .map((m) => {
      const p = progresso.find((x) => x.usuario_id === m.usuario_id);
      const terminou = p?.status === "terminei";
      const pagina = p?.unidade === "pagina" ? p.numero ?? 0 : 0;
      const pct = terminou ? 100 : total && pagina ? Math.min(97, (pagina / total) * 100) : 0;
      return { m, terminou, pagina, pct, souEu: m.usuario_id === eu, nome: m.usuario_id === eu ? "Você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "Alguém" };
    })
    .sort((a, b) => a.pct - b.pct || Number(a.souEu) - Number(b.souEu));
  // faixas: quem está a menos de 9% de outro pino sobe uma faixa
  const ultimaDaFaixa: number[] = [];
  const pinos = pessoas.map((x) => {
    let faixa = ultimaDaFaixa.findIndex((pos) => x.pct - pos >= 9);
    if (faixa === -1) faixa = ultimaDaFaixa.length;
    faixa = Math.min(faixa, 3);
    ultimaDaFaixa[faixa] = x.pct;
    return { ...x, faixa };
  });
  const faixas = Math.max(1, ...pinos.map((x) => x.faixa + 1));
  const eu_ = pinos.find((x) => x.souEu);
  const inicio = Date.parse(l.iniciado_em ?? l.criado_em);
  const fim = l.prazo ? Date.parse(`${l.prazo.slice(0, 10)}T23:59:00`) : NaN;
  const ritmo = Number.isFinite(fim) && fim > inicio ? Math.max(0, Math.min(100, ((Date.now() - inicio) / (fim - inicio)) * 100)) : null;
  const terminaram = pessoas.filter((x) => x.terminou).length;
  const PINO = 32;
  const altura = faixas * (PINO + 8) + 6;
  // o centro dos pinos de 0% e 100% fica dentro do cartão
  const pos = (pct: number) => `calc(${PINO / 2}px + (100% - ${PINO}px) * ${pct / 100})`;
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between">
        <p className={rotulo}>A trilha</p>
        <p className="text-[12px] text-cinza">{terminaram ? `${terminaram} de ${pessoas.length} chegaram ao fim` : `${pessoas.filter((x) => x.pct > 0).length} de ${pessoas.length} já saíram`}</p>
      </div>
      <div role="img" aria-label={pinos.map((x) => `${x.nome}: ${x.terminou ? "terminou" : x.pagina ? `página ${x.pagina}` : x.pct ? `${Math.round(x.pct)}%` : "não começou"}`).join("; ")} className="relative mt-3" style={{ height: altura + (ritmo !== null && ritmo > 2 && ritmo < 99 ? 50 : 34) }}>
        {/* a estrada: pontilhada, cheia até onde você está */}
        <span aria-hidden className="absolute border-t-[3px] border-dotted border-linha" style={{ left: PINO / 2, right: PINO / 2, top: altura + 4 }} />
        {eu_ && eu_.pct > 0 ? <span aria-hidden className="absolute h-[5px] rounded-full bg-bordo" style={{ left: PINO / 2, width: `calc((100% - ${PINO}px) * ${eu_.pct / 100})`, top: altura + 3 }} /> : null}
        {ritmo !== null && ritmo > 2 && ritmo < 99 ? (
          <span aria-hidden className="absolute flex -translate-x-1/2 flex-col items-center" style={{ left: pos(ritmo), top: altura - 4 }}>
            <span className="h-[18px] w-[2px] rounded bg-oliva" />
            <span className="mt-0.5 text-[10px] font-semibold whitespace-nowrap text-oliva">ritmo de hoje</span>
          </span>
        ) : null}
        {/* a bandeira do fim (quem já chegou fica no lugar dela) */}
        {terminaram ? null : <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="absolute text-bordo" style={{ right: PINO / 2 - 4, top: altura - 16 }}>
          <path d="M5 21V4m0 0h11l-2 4 2 4H5" />
        </svg>}
        {pinos.map((x) => {
          const topo = altura - (x.faixa + 1) * (PINO + 8) + 6;
          return (
            <span key={x.m.usuario_id} title={x.nome} className="absolute flex -translate-x-1/2 flex-col items-center" style={{ left: pos(x.pct), top: topo, zIndex: x.souEu ? 3 : 2 }}>
              <span className={`block rounded-full ${x.souEu ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme-quente" : x.terminou ? "ring-2 ring-oliva" : "ring-2 ring-creme-quente"} ${!x.pct ? "opacity-60 grayscale" : ""}`}>
                <Avatar pessoa={x.m.pessoa} tamanho={PINO} />
              </span>
              <span aria-hidden className="w-[2px] bg-linha" style={{ height: altura - topo - PINO + 2 }} />
            </span>
          );
        })}
        <span aria-hidden className="absolute bottom-0 left-0 text-[11px] text-cinza">pág. 1</span>
        <span aria-hidden className="absolute right-0 bottom-0 text-[11px] text-cinza">{l.prazo ? `fim · ${dia(l.prazo)}` : total ? `pág. ${total}` : "fim"}</span>
      </div>
      {/* quem é quem, em ordem de quem vai na frente */}
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {[...pinos].reverse().map((x) => (
          <li key={x.m.usuario_id} className={`rounded-pill px-2.5 py-1 text-[12px] ${x.souEu ? "bg-rosa-claro/70 font-semibold text-bordo" : "bg-creme text-tinta"}`}>
            {x.nome} · <span className={x.souEu ? "" : "text-cinza"}>{x.terminou ? "terminou ✓" : x.pagina ? `pág. ${x.pagina}` : x.pct ? `${Math.round(x.pct)}%` : "não começou"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** a conversa é o que liga quem lê sem se encontrar: uma prévia leva até ela */
function PreviaDaConversa() {
  const { clube, membros, eu, progresso } = useClube();
  const minha = progresso.find((p) => p.usuario_id === eu);
  const lista = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  const mensagens = (lista.dados ?? []).filter((a) => a.tipo === "clube" && !/^(começou a leitura|marcou um encontro|sorteou a próxima|abriu a votação)/i.test(marcaDe(a).texto));
  const ultima = mensagens[0];
  const quem = ultima ? (ultima.autor === eu ? "Você" : nomeCurto(membros.find((m) => m.usuario_id === ultima.autor)?.pessoa.nome) || "Alguém") : "";
  return (
    <Link href={`/clubes/${clube.id}/conversa`} className="mt-3 flex items-center gap-3 rounded-xl bg-creme px-4 py-3">
      <span className="min-w-0 flex-1 text-[13px]">
        {ultima ? (
          <>
            <b className="font-semibold text-tinta">{quem}:</b>{" "}
            <span className="text-cinza">
              {(() => {
                const { marca, texto } = marcaDe(ultima);
                const pag = marca?.tipo === "pagina" ? marca.pagina : null;
                const esconder = !!pag && ultima.autor !== eu && minha?.status !== "terminei" && (minha?.numero ?? 0) < pag;
                return esconder ? `fala da pág. ${pag}, que você ainda não leu` : `${texto.slice(0, 80)}${texto.length > 80 ? "…" : ""}`;
              })()}
            </span>
          </>
        ) : (
          <span className="text-cinza">Ninguém comentou ainda. Conte o que está achando.</span>
        )}
      </span>
      <span className="flex-none text-[12px] font-semibold text-bordo">{mensagens.length > 1 ? `ver ${mensagens.length}` : "conversa"} →</span>
    </Link>
  );
}

export function FaseLendo() {
  const { lendo, organizo } = useClube();
  const [abrindo, setAbrindo] = useState<"prazo" | null>(null);
  if (!lendo) return null;
  const restam = lendo.prazo ? faltam(lendo.prazo) : null;
  return (
    <Cartao>
      <div className="flex items-center gap-4">
        <CapaAuto livro={lendo.livro} className="h-[132px] w-[88px] flex-none rounded-[4px] shadow-md" />
        <div className="min-w-0">
          <p className={rotulo}>
            {lendo.prazo ? `${restam !== null && restam < 0 ? "O prazo era" : "Lendo até"} ${dia(lendo.prazo)}${restam !== null && restam >= 0 ? ` · ${restam === 0 ? "termina hoje" : restam === 1 ? "falta 1 dia" : `faltam ${restam} dias`}` : ""}` : "Lendo agora"}
          </p>
          <h2 className="mt-1 font-revista text-[28px] leading-[1.05] text-ameixa">{lendo.livro.titulo}</h2>
          <p className="mt-1 text-[13px] text-cinza">{lendo.livro.autor}</p>
        </div>
      </div>
      <TrilhaDaLeitura l={lendo} />
      <div id="minha-acao" className="mt-4 scroll-mt-24">
        <MeuProgresso l={lendo} />
      </div>
      <PreviaDaConversa />
      {organizo ? (
        abrindo === "prazo" ? (
          <MudarPrazo l={lendo} aoFechar={() => setAbrindo(null)} />
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-x-5 border-t border-linha pt-2">
            <button type="button" onClick={() => setAbrindo("prazo")} className={link}>
              {lendo.prazo ? "Mudar prazo" : "Colocar prazo"}
            </button>
            <EncerrarLeitura />
          </div>
        )
      ) : null}
    </Cartao>
  );
}

// ───────── 3 · encontro ─────────

function linkAgenda(e: Encontro) {
  const f = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const fim = new Date(Date.parse(e.quando) + 2 * 3600000).toISOString();
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//the bookside//clube//PT",
    "BEGIN:VEVENT",
    `UID:${e.id}@thebookside`,
    `DTSTART:${f(e.quando)}`,
    `DTEND:${f(fim)}`,
    `SUMMARY:${e.titulo.replace(/[,;]/g, " ")}`,
    e.local ? `LOCATION:${e.local.replace(/[,;]/g, " ")}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}


const respostas: { id: RespostaPresenca; nome: string }[] = [
  { id: "vou", nome: "Vou" },
  { id: "talvez", nome: "Talvez" },
  { id: "nao", nome: "Não vou" },
];

/** Você vai? Três botões e quem já respondeu. */
function Presencas({ e }: { e: Encontro }) {
  const { membros, eu } = useClube();
  const lista = useConsulta(() => presencasDe(e.id), [e.id]);
  const [enviando, setEnviando] = useState<RespostaPresenca | null>(null);
  const [erro, setErro] = useState(false);
  if (lista.dados === null) return null; // banco sem a tabela ainda
  const dados = lista.dados ?? [];
  const minha = dados.find((p) => p.usuario_id === eu)?.resposta;
  const pessoasDe = (r: RespostaPresenca) =>
    dados.filter((p) => p.resposta === r).map((p) => membros.find((m) => m.usuario_id === p.usuario_id)).filter((m): m is NonNullable<typeof m> => !!m);
  const vao = pessoasDe("vou");
  const talvez = pessoasDe("talvez");
  const semResposta = membros.filter((m) => !dados.some((p) => p.usuario_id === m.usuario_id)).length;
  async function responder(r: RespostaPresenca) {
    setEnviando(r);
    setErro(false);
    try {
      await responderPresenca(e.id, r);
      lista.recarregar();
    } catch {
      setErro(true);
    } finally {
      setEnviando(null);
    }
  }
  const nomes = (ms: typeof vao) => ms.map((m) => (m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || "alguém")).join(", ");
  return (
    <div className="mt-4">
      <p className="text-[13px] font-semibold text-tinta">Você vai?</p>
      <div role="radiogroup" aria-label="Você vai ao encontro?" className="mt-2 grid grid-cols-3 gap-2">
        {respostas.map((r) => (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={minha === r.id}
            disabled={!!enviando}
            onClick={() => responder(r.id)}
            className={`min-h-11 rounded-pill border text-[14px] font-semibold disabled:opacity-60 ${minha === r.id ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
          >
            {enviando === r.id ? "…" : r.nome}
          </button>
        ))}
      </div>
      {vao.length || talvez.length ? (
        <div className="mt-3 space-y-1.5 text-[13px] text-cinza">
          {vao.length ? (
            <p className="flex items-center gap-2">
              <Avatares pessoas={vao.map((m) => m.pessoa)} max={5} tamanho={22} />
              <span>
                <b className="font-semibold text-tinta">{vao.length === 1 ? "1 vai" : `${vao.length} vão`}</b>: {nomes(vao)}
              </span>
            </p>
          ) : null}
          {talvez.length ? (
            <p>
              <b className="font-semibold text-tinta">Talvez</b>: {nomes(talvez)}
            </p>
          ) : null}
          {semResposta ? <p>{semResposta === 1 ? "1 pessoa ainda não respondeu" : `${semResposta} pessoas ainda não responderam`}</p> : null}
        </div>
      ) : (
        <p className="mt-2 text-[13px] text-cinza">Ninguém respondeu ainda.</p>
      )}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para responder. Tente de novo.</p> : null}
    </div>
  );
}

/** O encontro, num cartão pequeno embaixo do livro: o livro continua sendo o principal. */
/** Sem encontro marcado: um cartão leve, separado do livro, para quem organiza marcar se quiser. */
function SemEncontro() {
  const { organizo, modoEncontro } = useClube();
  const [abrindo, setAbrindo] = useState(false);
  if (modoEncontro === "nunca") return null;
  if (!organizo)
    return modoEncontro === "sempre" ? (
      <section aria-label="Encontro" className="rounded-2xl border border-dashed border-linha p-4 text-[13px] text-cinza">
        O encontro ainda vai ser marcado por quem organiza.
      </section>
    ) : null;
  return (
    <section aria-label="Encontro" className={`rounded-2xl p-4 ${abrindo ? "bg-rosa-claro/60" : "border border-dashed border-linha"}`}>
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-10 flex-none place-items-center rounded-xl bg-rosa-claro/70 text-bordo">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-ameixa">{modoEncontro === "sempre" ? "Falta marcar o encontro" : "Vão se encontrar?"}</p>
          <p className="text-[12px] text-cinza">{modoEncontro === "sempre" ? "Escolha o dia e o lugar da conversa." : "Opcional: um dia para conversar sobre o livro."}</p>
        </div>
        {!abrindo ? (
          <button type="button" onClick={() => setAbrindo(true)} className="min-h-10 flex-none rounded-pill bg-bordo px-4 text-[13px] font-semibold text-creme">
            Marcar
          </button>
        ) : null}
      </div>
      {abrindo ? <MarcarEncontro aoFechar={() => setAbrindo(false)} /> : null}
    </section>
  );
}

export function CartaoEncontro() {
  const { encontro, organizo, recarregar } = useClube();
  const [mudando, setMudando] = useState(false);
  if (!encontro) return <SemEncontro />;
  const web = encontro.local && ehLink(encontro.local);
  return (
    <section id="encontro" aria-label="Encontro marcado" className="scroll-mt-24 rounded-2xl bg-rosa-claro/60 p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-10 flex-none place-items-center rounded-xl bg-creme text-bordo">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-ameixa/80">Encontro</p>
          <p className="text-[16px] font-semibold text-ameixa first-letter:uppercase">
            {dia(encontro.quando, { weekday: "short" })} · {hora(encontro.quando)}
          </p>
          {encontro.local ? (
            web ? (
              <a href={encontro.local.startsWith("http") ? encontro.local : `https://${encontro.local}`} target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-bordo underline">
                Entrar na chamada
              </a>
            ) : (
              <p className="truncate text-[13px] text-tinta">{encontro.local}</p>
            )
          ) : null}
        </div>
        <a href={linkAgenda(encontro)} download="encontro-do-clube.ics" aria-label="Adicionar à minha agenda" className="min-h-10 flex-none px-1 text-[12px] font-semibold text-bordo">
          + agenda
        </a>
      </div>
      <Presencas e={encontro} />
      {organizo ? (
        mudando ? (
          <MarcarEncontro editar={encontro} aoFechar={() => setMudando(false)} />
        ) : (
          <div className="mt-2 flex flex-wrap gap-x-5">
            <button type="button" onClick={() => setMudando(true)} className={link}>
              Mudar dia ou lugar
            </button>
            <button
              type="button"
              onClick={async () => {
                await desmarcarEncontro(encontro.id).catch(() => {});
                recarregar();
              }}
              className={link}
            >
              Desmarcar
            </button>
          </div>
        )
      ) : null}
    </section>
  );
}


// ───────── 4 · fechar ─────────

export function FaseFechar() {
  const { lendo, fichasDaVez, organizo, recarregar, encontro, progresso, membros, eu } = useClube();
  const [abrindo, setAbrindo] = useState<"prazo" | null>(null);
  if (!lendo) return null;
  const terminaram = membros.filter((m) => progresso.some((p) => p.usuario_id === m.usuario_id && p.status === "terminei")).length;
  const todos = terminaram >= membros.length;
  // fechou só porque a data chegou: quem ainda está lendo continua marcando a página
  const aindaLeio = !encontro && !fichasDaVez.some((x) => x.autor === eu) && !progresso.some((p) => p.usuario_id === eu && p.status === "terminei");
  return (
    <Cartao>
      <LivroGrande l={lendo} sobre={encontro ? "O encontro passou · como foi?" : todos ? "Todo mundo terminou · como foi?" : lendo.prazo ? `O prazo era ${dia(lendo.prazo)}` : "Hora de fechar · como foi?"} />
      <MembrosDaLeitura l={lendo} modo="notas" />
      <div id="minha-acao" className="mt-4 scroll-mt-24">
        {aindaLeio ? <MeuProgresso l={lendo} /> : <FichaDoClube l={lendo} fichas={fichasDaVez} aoSalvar={recarregar} />}
      </div>
      {fichasDaVez.length ? (
        <Link href={`/clubes/${lendo.clube_id}/livro/${lendo.id}`} className={`${link} mt-2 inline-flex items-center`}>
          Ver as fichas completas
        </Link>
      ) : null}
      {abrindo === "prazo" ? <MudarPrazo l={lendo} aoFechar={() => setAbrindo(null)} /> : null}
      <div className="mt-4 border-t border-linha pt-3">
        {organizo ? (
          <div className="flex flex-wrap items-center gap-x-5">
            <EncerrarLeitura texto="Encerrar e escolher a próxima" />
            {!encontro && !todos && !abrindo ? (
              <button type="button" onClick={() => setAbrindo("prazo")} className={link}>
                Dar mais tempo
              </button>
            ) : null}
          </div>
        ) : (
          <p className="text-[13px] text-cinza">Quando quem organiza encerrar a leitura, o clube volta a escolher.</p>
        )}
      </div>
    </Cartao>
  );
}

/** Depois de encerrar: quem ainda não deu nota no último livro vê um lembrete leve. */
export function NotaPendente() {
  const { lidos, eu } = useClube();
  const ultimo = lidos[0];
  const recente = ultimo && Date.now() - Date.parse(ultimo.encerrado_em ?? ultimo.criado_em) < 30 * 86400000;
  const fichas = useConsulta(() => (recente ? fichasDe(ultimo.id) : Promise.resolve([] as Ficha[])), [ultimo?.id, recente]);
  const [fechado, setFechado] = useState(false);
  // livro do histórico tem a própria pergunta ("você também leu?")
  if (!recente || ultimo.livro.historico || fechado || !fichas.dados || fichas.dados.some((f) => f.autor === eu)) return null;
  return (
    <Cartao className="bg-creme">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[14px] text-tinta">
          Como foi <b className="font-semibold">{ultimo.livro.titulo}</b>?
        </p>
        <button type="button" onClick={() => setFechado(true)} aria-label="Agora não" className="-mt-1 min-h-9 px-1 text-[13px] font-semibold text-cinza">
          Agora não
        </button>
      </div>
      <div className="mt-3">
        <FichaDoClube l={ultimo} fichas={fichas.dados} aoSalvar={() => fichas.recarregar()} />
      </div>
    </Cartao>
  );
}
