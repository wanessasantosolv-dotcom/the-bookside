"use client";

import Link from "next/link";
import { useState } from "react";
import { PainelContextual } from "@/components/PainelContextual";
import { CapaAuto } from "@/components/CapaAuto";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { DatasDaLeitura, daquiA, dia } from "@/components/clube/Fases";
import { metasCom, nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatares } from "@/components/clube/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import { comecarLeitura, editarClube, minhasSugestoesNoMes, sugerir, votar, type LivroDoClube } from "@/lib/clubes";
import { publicarAtividade, useConsulta } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/*
 * A escolha do livro por votação, em três telas com cores próprias:
 * sugerir (manteiga), votar (lavanda) e o resultado (rosa e bordô).
 * Os tons são fixos de propósito: cada etapa se reconhece de longe, em qualquer tema de clube.
 */
const FUNDO = {
  sugerir: "linear-gradient(150deg,#F6E7A8,#FCF4D2)",
  votar: "linear-gradient(150deg,#BFC8EE,#E6EAFA)",
  resultado: "linear-gradient(150deg,#F4B8C6,#FCE6EA)",
} as const;
const TINTA = { sugerir: "#5c4410", votar: "#26324f", resultado: "#5a1127" } as const;
const botao = "inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#75132C] px-6 text-[15px] font-semibold text-[#FBF2E6] disabled:opacity-50";
const botaoLeve = "inline-flex min-h-11 items-center justify-center rounded-full border border-current/40 px-5 text-[14px] font-semibold disabled:opacity-50";
const link = "min-h-11 text-[13px] font-semibold underline underline-offset-4 disabled:opacity-50";

type Etapa = "sugerir" | "votar" | "resultado";
const PASSOS: { id: Etapa; nome: string }[] = [{ id: "sugerir", nome: "sugerir" }, { id: "votar", nome: "votar" }, { id: "resultado", nome: "resultado" }];

function Passos({ atual }: { atual: Etapa }) {
  const i = PASSOS.findIndex((p) => p.id === atual);
  return (
    <ol aria-label="etapas da escolha" className="flex items-center gap-2 text-[11px] font-bold tracking-[.12em] uppercase">
      {PASSOS.map((p, n) => (
        <li key={p.id} aria-current={n === i ? "step" : undefined} className={`flex items-center gap-1.5 ${n === i ? "opacity-100" : n < i ? "opacity-70" : "opacity-40"}`}>
          <span aria-hidden>{n <= i ? "✦" : "✧"}</span>{p.nome}
          {n < PASSOS.length - 1 ? <span aria-hidden className="ml-1 h-px w-5 bg-current opacity-50" /> : null}
        </li>
      ))}
    </ol>
  );
}

function Moldura({ etapa, children }: { etapa: Etapa; children: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-[24px] p-5" style={{ background: FUNDO[etapa], color: TINTA[etapa] }}>
      <span aria-hidden className="pointer-events-none absolute -top-6 -right-6 size-28 rounded-full bg-white/30" />
      <span aria-hidden className="pointer-events-none absolute -bottom-10 -left-8 size-32 rounded-full bg-white/20" />
      <div className="relative">{children}</div>
    </section>
  );
}

/** a mesma moldura colorida, para outras formas de escolher (sorteio, rodízio) */
export function MolduraCor({ fundo, tinta, children }: { fundo: string; tinta: string; children: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-[24px] p-5" style={{ background: fundo, color: tinta }}>
      <span aria-hidden className="pointer-events-none absolute -top-6 -right-6 size-28 rounded-full bg-white/30" />
      <span aria-hidden className="pointer-events-none absolute -bottom-10 -left-8 size-32 rounded-full bg-white/20" />
      <div className="relative">{children}</div>
    </section>
  );
}
export function PassosDe({ passos, atual }: { passos: string[]; atual: number }) {
  return (
    <ol aria-label="etapas da escolha" className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-[.08em] uppercase">
      {passos.map((nome, n) => (
        <li key={nome} aria-current={n === atual ? "step" : undefined} className={`flex items-center gap-1.5 ${n === atual ? "opacity-100" : n < atual ? "opacity-70" : "opacity-40"}`}>
          <span aria-hidden>{n <= atual ? "✦" : "✧"}</span>{nome}
          {n < passos.length - 1 ? <span aria-hidden className="ml-0.5 h-px w-3 bg-current opacity-50" /> : null}
        </li>
      ))}
    </ol>
  );
}

export function FaseVotacao({ abrirSugestao = false }: { abrirSugestao?: boolean }) {
  const { clube, sugeridos, membros, organizo, eu, recarregar, votacao } = useClube();
  const hoje = daquiA(0);
  const fechada = votacao.aberta && (votacao.encerrada || (!!votacao.ate && votacao.ate < hoje));
  const etapa: Etapa = !votacao.aberta ? "sugerir" : fechada ? "resultado" : "votar";

  const [buscando, setBuscando] = useState(abrirSugestao);
  const [ate, setAte] = useState(daquiA(3));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [prazo, setPrazo] = useState(daquiA(30));
  const [inicio, setInicio] = useState(daquiA(0));
  const datasValidas = !!inicio && !!prazo && inicio >= hoje && prazo >= inicio;
  const mudarInicio = (v: string) => { setInicio(v); if (v > prazo) setPrazo(v); };

  const feitas = useConsulta(() => minhasSugestoesNoMes(clube.id), [clube.id, sugeridos.length]);
  const restam = clube.limite_sugestoes && feitas.dados !== undefined ? Math.max(0, clube.limite_sugestoes - feitas.dados) : null;
  const verificandoLimite = !!clube.limite_sugestoes && feitas.carregando;

  const quemSugeriu = (id: string | null) => (id === eu ? "você" : nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "alguém");
  const votaram = new Set(sugeridos.flatMap((l) => l.votos.map((v) => v.usuario_id)));
  const faltam = membros.filter((m) => !votaram.has(m.usuario_id));
  const jaVotei = !!eu && votaram.has(eu);
  const maisVotos = Math.max(0, ...sugeridos.map((l) => l.votos.length));
  const empatados = maisVotos > 0 ? sugeridos.filter((l) => l.votos.length === maisVotos) : sugeridos;
  const vencedor = sugeridos.find((l) => l.id === escolhido) ?? (empatados.length === 1 ? empatados[0] : null);
  const ranking = [...sugeridos].sort((a, b) => b.votos.length - a.votos.length);

  async function alternarVoto(l: LivroDoClube) {
    const votei = l.votos.some((v) => v.usuario_id === eu);
    await votar(l.id, !votei).catch(() => setErro("Não deu para votar agora."));
    recarregar();
  }

  async function mudarVotacao(valor: Record<string, unknown> | null, texto?: string) {
    setOcupado(true); setErro(null);
    try {
      await editarClube(clube.id, { metas: metasCom(clube, "votacao", valor) });
      if (texto) await publicarAtividade({ tipo: "clube", livro: { id: `clube-${clube.id}`, titulo: clube.nome, autor: "" }, texto, clube_id: clube.id }).catch(() => {});
      setConfirmando(false);
      recarregar();
    } catch { setErro("Não deu para mudar a votação agora."); }
    finally { setOcupado(false); }
  }
  const abrir = () => mudarVotacao({ aberta: true, desde: new Date().toISOString(), ate: ate || null }, `abriu a votação da próxima leitura${ate ? `, até ${dia(ate)}` : ""}`);
  const fecharVotacao = () => mudarVotacao({ aberta: true, desde: votacao.desde, ate: votacao.ate, encerrada: true, encerradaEm: new Date().toISOString() }, empatados.length === 1 && maisVotos ? `fechou a votação: ${tituloLimpo(empatados[0].livro.titulo)} venceu` : "fechou a votação");

  async function comecar() {
    if (!vencedor || !datasValidas || ocupado) return;
    setOcupado(true); setErro(null);
    try {
      await comecarLeitura(clube.id, vencedor.id, prazo, inicio);
      await editarClube(clube.id, { metas: { ...metasCom(clube, "votacao", null), sorteioAtual: null } }).catch(() => {});
      recarregar();
    } catch { setErro("Não deu para começar a leitura. Tente de novo."); setOcupado(false); }
  }

  // ───────── 1 · sugerir ─────────
  if (etapa === "sugerir")
    return (
      <Moldura etapa="sugerir">
        <Passos atual="sugerir" />
        <h2 className="mt-3 font-revista text-[28px] leading-tight italic">hora de sugerir</h2>
        <p className="mt-1 text-[14px] leading-snug opacity-80">Cada pessoa põe os livros que quer ler. Quando a lista estiver boa, quem organiza abre a votação.</p>

        <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4">
          {sugeridos.map((l) => (
            <li key={l.id} className="min-w-0">
              <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[4px] shadow-[0_6px_14px_#0003]" />
              <p className="mt-1.5 line-clamp-2 text-[12px] leading-tight font-semibold">{tituloLimpo(l.livro.titulo)}</p>
              <p className="truncate text-[11px] opacity-70">por {quemSugeriu(l.sugerido_por)}</p>
            </li>
          ))}
          <li className="min-w-0">
            <button type="button" disabled={restam === 0 || verificandoLimite} onClick={() => setBuscando(true)} aria-label="Sugerir livro" className="grid aspect-[2/3] w-full place-items-center rounded-[4px] border-2 border-dashed border-current/40 text-[34px] leading-none disabled:opacity-40">+</button>
            <p className="mt-1.5 text-[12px] font-semibold">sugerir livro</p>
          </li>
        </ul>
        {!sugeridos.length ? <p className="mt-3 text-[13px] opacity-75">Ninguém sugeriu ainda. Que tal ser a primeira pessoa?</p> : null}
        {verificandoLimite ? <p role="status" className="mt-3 text-[12px] opacity-75">Verificando seu limite de sugestões…</p> : restam !== null ? <p className="mt-3 text-[12px] opacity-75">{restam === 0 ? "Você atingiu o limite de sugestões deste mês." : restam === 1 ? "Resta 1 sugestão para você este mês." : `Restam ${restam} sugestões para você este mês.`}</p> : null}
        {restam === 0 && organizo ? <Link href={`/clubes/${clube.id}/ajustes#sugestoes-mensais`} className="mt-1 inline-flex min-h-10 items-center text-[12px] font-semibold underline">Alterar limite nas configurações</Link> : null}

        {organizo ? (
          <div className="mt-5 border-t border-current/20 pt-4">
            {sugeridos.length >= 2 ? (
              <>
                <label className="block">
                  <span className="text-[12px] font-semibold">Votação até (opcional)</span>
                  <input type="date" value={ate} min={hoje} onChange={(e) => setAte(e.target.value)} className="mt-1 block w-full rounded-xl border border-current/25 bg-white/60 px-4 py-2.5 text-[15px] text-[#26324f]" />
                </label>
                <button type="button" disabled={ocupado} onClick={abrir} className={`${botao} mt-3`}>{ocupado ? "Abrindo…" : `Abrir votação · ${sugeridos.length} livros`}</button>
                <p className="mt-2 text-[12px] opacity-75">Ao abrir, as sugestões fecham e todo mundo pode votar.</p>
              </>
            ) : <p className="text-[13px] opacity-80">Com 2 sugestões ou mais, dá para abrir a votação.</p>}
          </div>
        ) : null}
        {erro ? <p role="alert" className="mt-2 text-[13px] font-semibold text-[#9b1c1c]">{erro}</p> : null}

        {buscando ? (
          <PainelContextual titulo="Sugerir um livro" aoFechar={() => setBuscando(false)}>
            {restam === 0 ? (
              <div className="mt-4 rounded-2xl bg-creme p-4 text-[14px] text-ameixa">
                <p className="font-semibold">Você atingiu seu limite do mês.</p>
                <p className="mt-2 text-cinza">Cada pessoa pode sugerir {clube.limite_sugestoes === 1 ? "1 livro" : `${clube.limite_sugestoes} livros`} por mês.</p>
              </div>
            ) : (
              <>
                <p className="mt-2 text-[14px] leading-relaxed text-cinza">Procure um livro e toque em Sugerir para incluí-lo na lista do clube.</p>
                <BuscarLivro
                  emPainel
                  rotulo="Buscar por título ou autor"
                  acao="Sugerir"
                  aoFechar={() => setBuscando(false)}
                  aoEscolher={async (livro) => {
                    try { await sugerir(clube.id, livro, ""); }
                    catch { throw new Error(clube.limite_sugestoes ? `Cada pessoa pode sugerir ${clube.limite_sugestoes} por mês.` : "Não deu para sugerir agora."); }
                    setBuscando(false);
                    feitas.recarregar();
                    recarregar();
                  }}
                />
              </>
            )}
          </PainelContextual>
        ) : null}
      </Moldura>
    );

  // ───────── 2 · votar (os votos ficam em segredo até fechar) ─────────
  if (etapa === "votar")
    return (
      <Moldura etapa="votar">
        <Passos atual="votar" />
        <h2 className="mt-3 font-revista text-[28px] leading-tight italic">votação aberta</h2>
        <p className="mt-1 text-[14px] leading-snug opacity-80">{votacao.ate ? `Vale até ${dia(votacao.ate)}. ` : ""}Vote em quantos quiser. O resultado só aparece quando a votação fechar.</p>

        <div className="mt-4 rounded-2xl bg-white/55 p-3.5">
          <div className="flex items-baseline justify-between">
            <p className="text-[13px] font-bold">{votaram.size} de {membros.length} já votaram</p>
            <p className="text-[12px] opacity-70">{jaVotei ? "você já votou ✓" : "falta o seu voto"}</p>
          </div>
          <div aria-hidden className="mt-2 flex gap-1">
            {membros.map((m) => <span key={m.usuario_id} className={`h-1.5 flex-1 rounded-full ${votaram.has(m.usuario_id) ? "bg-[#75132C]" : "bg-[#26324f]/20"}`} />)}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2" aria-label="quem já votou e quem falta">
            {membros.map((m) => {
              const votou = votaram.has(m.usuario_id);
              return (
                <li key={m.usuario_id} className={`flex items-center gap-1.5 text-[12px] ${votou ? "font-semibold" : "opacity-60"}`}>
                  <span className="relative">
                    <Avatar pessoa={m.pessoa} tamanho={26} className={votou ? "" : "grayscale"} />
                    {votou ? <span aria-hidden className="absolute -right-1 -bottom-1 grid size-3.5 place-items-center rounded-full bg-[#75132C] text-[8px] text-[#FBF2E6]">✓</span> : null}
                  </span>
                  {m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || "alguém"}{votou ? "" : " · falta"}
                </li>
              );
            })}
          </ul>
        </div>

        <ul className="mt-4 space-y-2.5">
          {sugeridos.map((l) => {
            const votei = l.votos.some((v) => v.usuario_id === eu);
            return (
              <li key={l.id}>
                <button type="button" aria-pressed={votei} aria-label={`${votei ? "Tirar voto de" : "Votar em"} ${tituloLimpo(l.livro.titulo)}`} onClick={() => alternarVoto(l)}
                  className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors ${votei ? "bg-[#75132C] text-[#FBF2E6] shadow-lg" : "bg-white/60"}`}>
                  <CapaAuto livro={l.livro} className="h-[84px] w-[56px] flex-none rounded-[3px] shadow-md" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-revista text-[19px] leading-tight">{tituloLimpo(l.livro.titulo)}</span>
                    <span className="mt-0.5 block text-[12px] leading-snug opacity-75">{l.livro.autor}{l.sugerido_por ? ` · sugestão de ${quemSugeriu(l.sugerido_por)}` : ""}</span>
                  </span>
                  <span aria-hidden className={`grid size-10 flex-none place-items-center rounded-full border-2 text-[18px] ${votei ? "border-[#FBF2E6] bg-[#FBF2E6] text-[#75132C]" : "border-current/40"}`}>{votei ? "✓" : "✦"}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {organizo ? (
          <div className="mt-5 border-t border-current/20 pt-4">
            {confirmando ? (
              <div role="alertdialog" aria-label="Fechar a votação" className="rounded-2xl bg-white/70 p-4">
                <p className="text-[14px] font-semibold">{faltam.length ? `Ainda ${faltam.length === 1 ? "falta" : "faltam"} ${faltam.map((m) => (m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || "alguém")).join(", ")}. Fechar assim mesmo?` : "Todo mundo votou. Fechar e revelar o livro?"}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" disabled={ocupado} onClick={fecharVotacao} className={`${botao} flex-1`}>{ocupado ? "Fechando…" : "Fechar e revelar"}</button>
                  <button type="button" disabled={ocupado} onClick={() => setConfirmando(false)} className={`${botaoLeve} flex-none`}>Esperar</button>
                </div>
              </div>
            ) : (
              <button type="button" disabled={ocupado} onClick={() => setConfirmando(true)} className={botao}>Fechar a votação</button>
            )}
            <button type="button" disabled={ocupado} onClick={() => mudarVotacao(null)} className={`${link} mt-1`}>Voltar para as sugestões</button>
          </div>
        ) : <p className="mt-4 text-center text-[13px] opacity-75">Quem organiza fecha a votação e revela o livro.</p>}
        {erro ? <p role="alert" className="mt-2 text-[13px] font-semibold text-[#9b1c1c]">{erro}</p> : null}
      </Moldura>
    );

  // ───────── 3 · resultado ─────────
  const total = membros.length;
  return (
    <Moldura etapa="resultado">
      <Passos atual="resultado" />
      {vencedor ? (
        <div className="mt-4 text-center">
          <p className="text-[12px] font-bold tracking-[.14em] uppercase opacity-70">o livro do clube é</p>
          <div className="relative mx-auto mt-4 w-[132px]">
            <span aria-hidden className="absolute -left-10 top-3 text-[34px] text-[#75132C] opacity-70">✦</span>
            <span aria-hidden className="absolute -top-4 right-[-26px] text-[20px] text-[#75132C] opacity-60">✧</span>
            <span aria-hidden className="absolute -right-11 bottom-6 text-[28px] text-[#75132C] opacity-70">✦</span>
            <CapaAuto livro={vencedor.livro} className="w-full rotate-[-2deg] rounded-[5px] shadow-[0_16px_30px_#75132c55]" />
          </div>
          <h2 className="mx-auto mt-5 max-w-[320px] font-revista text-[30px] leading-[1.05] italic">{tituloLimpo(vencedor.livro.titulo)}</h2>
          <p className="mt-1 text-[13px] opacity-75">{vencedor.livro.autor}</p>
          <p className="mt-3 inline-flex rounded-full bg-[#75132C] px-4 py-1.5 text-[13px] font-semibold text-[#FBF2E6]">{vencedor.votos.length} {vencedor.votos.length === 1 ? "voto" : "votos"} · {votaram.size} de {total} votaram</p>
        </div>
      ) : (
        <div className="mt-4">
          <h2 className="font-revista text-[28px] leading-tight italic">{maisVotos ? "empate!" : "ninguém votou"}</h2>
          <p className="mt-1 text-[14px] leading-snug opacity-80">{organizo ? "Escolha qual livro começa a leitura." : "Quem organiza escolhe qual livro começa."}</p>
          {organizo ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {empatados.map((l) => <button key={l.id} type="button" aria-pressed={escolhido === l.id} onClick={() => setEscolhido(l.id)} className={`min-h-10 rounded-full border px-3 text-[13px] font-semibold ${escolhido === l.id ? "border-[#75132C] bg-[#75132C] text-[#FBF2E6]" : "border-[#75132C]/50"}`}>{tituloLimpo(l.livro.titulo)}</button>)}
            </div>
          ) : null}
        </div>
      )}

      <div className="mt-6">
        <p className="text-[12px] font-bold tracking-[.12em] uppercase opacity-70">como foi a votação</p>
        <ul className="mt-2 space-y-2">
          {ranking.map((l) => {
            const votantes = l.votos.map((v) => membros.find((m) => m.usuario_id === v.usuario_id)?.pessoa).filter((p): p is NonNullable<typeof p> => !!p);
            const venceu = vencedor?.id === l.id;
            return (
              <li key={l.id} className={`rounded-2xl p-3 ${venceu ? "bg-white/80 ring-2 ring-[#75132C]" : "bg-white/50"}`}>
                <div className="flex items-center gap-3">
                  <CapaAuto livro={l.livro} className="h-[54px] w-[36px] flex-none rounded-[3px] shadow" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{tituloLimpo(l.livro.titulo)}{venceu ? " ✦" : ""}</p>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#75132C]/12"><span className="block h-full rounded-full bg-[#75132C]" style={{ width: `${maisVotos ? (l.votos.length / maisVotos) * 100 : 0}%` }} /></div>
                  </div>
                  <span className="min-w-6 text-right font-revista text-[24px] leading-none">{l.votos.length}</span>
                </div>
                {votantes.length ? <div className="mt-2 flex items-center gap-2 text-[12px] opacity-80"><Avatares pessoas={votantes} max={8} tamanho={22} /><span className="truncate">{votantes.map((p) => (p.id === eu ? "você" : nomeCurto(p.nome))).join(", ")}</span></div> : null}
              </li>
            );
          })}
        </ul>
        {membros.length - votaram.size > 0 ? <p className="mt-3 text-[12px] opacity-75">Não votaram: {faltam.map((m) => (m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || "alguém")).join(", ")}.</p> : <p className="mt-3 text-[12px] opacity-75">Todo mundo votou ✦</p>}
      </div>

      {organizo ? (
        <div className="mt-5 border-t border-current/20 pt-4">
          {vencedor ? (
            <>
              <DatasDaLeitura inicio={inicio} prazo={prazo} aoInicio={mudarInicio} aoPrazo={setPrazo} />
              <button type="button" disabled={ocupado || !datasValidas} onClick={comecar} className={`${botao} mt-3`}>{ocupado ? "Começando…" : "Começar a leitura"}</button>
            </>
          ) : null}
          <button type="button" disabled={ocupado} onClick={() => mudarVotacao({ aberta: true, desde: votacao.desde, ate: null })} className={`${link} mt-1`}>Reabrir a votação</button>
        </div>
      ) : <p className="mt-4 text-center text-[13px] opacity-75">Aguardando quem organiza marcar as datas da leitura.</p>}
      {erro ? <p role="alert" className="mt-2 text-[13px] font-semibold text-[#9b1c1c]">{erro}</p> : null}
    </Moldura>
  );
}
