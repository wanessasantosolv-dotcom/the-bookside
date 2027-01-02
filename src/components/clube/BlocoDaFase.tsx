"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar } from "@/components/social/Pessoas";
import { escolherMarco, useMarcos } from "@/components/clube/marcos";
import css from "./Topo.module.css";
import { CapaAuto } from "@/components/CapaAuto";
import { AjustesDaLeitura, FaseFechar, MeuProgresso } from "@/components/clube/Fases";
import { ateOnde } from "@/components/clube/Mensagem";
import { ResumoSpoiler } from "@/components/leituras/SpoilersNaPista";
import { Pista } from "@/components/clube/Pista";
import { Estrela as Estrela7 } from "@/components/numeros/jornada/Pecas";
import { nomeCurto, useClube, type Fase } from "@/components/clube/Contexto";
import { avisar } from "@/lib/aviso";
import { livroPessoalDoClube, responderInicio } from "@/lib/clubes";
import { useParaComecar } from "@/lib/comecar-no-clube";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** a estrela de sete pontas do i da marca */
function Estrela({ x, y, r, cor }: { x: number; y: number; r: number; cor: string }) {
  const pontos = Array.from({ length: 14 }, (_, i) => {
    const raio = i % 2 ? r * 0.55 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 7;
    return `${(x + raio * Math.cos(a)).toFixed(1)},${(y + raio * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return <polygon points={pontos} fill={cor} />;
}

const BORDO = "#75132c";
const ROSA = "#ecaabb";
const AZUL = "#8297d1";
const CREME = "#f6f0e5";
const MANTEIGA = "#f1dfa0";

/** cada fase tem cor, ilustração e ícone; "espiar" é o texto de quem abre uma fase que não é a atual */
export const VISUAL: Record<Fase, { nome: string; cor: string; espiar: string; icone: string; arte: ReactNode }> = {
  escolher: {
    nome: "escolhendo",
    cor: "bg-[#f1dfa0] text-[#272725]",
    espiar: "O clube sugere livros e define a próxima leitura",
    icone: "M5 4h4v16H5zM9 4h4v16H9zM14 5l3.8-1 3.2 15-3.8 1z",
    arte: (
      <>
        <rect x="22" y="74" width="104" height="16" rx="3" fill={BORDO} />
        <rect x="34" y="56" width="84" height="18" rx="3" fill={AZUL} />
        <rect x="26" y="41" width="92" height="15" rx="3" fill={ROSA} />
        <rect x="36" y="74" width="5" height="16" fill={MANTEIGA} />
        <rect x="104" y="56" width="5" height="18" fill={MANTEIGA} />
        <rect x="40" y="41" width="5" height="15" fill={BORDO} />
        <Estrela x={74} y={22} r={15} cor={BORDO} />
      </>
    ),
  },
  lendo: {
    nome: "lendo",
    cor: "bg-bordo text-creme",
    espiar: "Cada pessoa lê no seu ritmo e marca a página",
    icone: "M12 6.5C9.5 5 6.5 4.5 3 5v13c3.5-.5 6.5 0 9 1.5 2.5-1.5 5.5-2 9-1.5V5c-3.5-.5-6.5 0-9 1.5zM12 6.5v13",
    arte: (
      <>
        <path d="M74 36C60 25 38 24 18 29v54c20-5 42-4 56 7z" fill={CREME} />
        <path d="M74 36c14-11 36-12 56-7v54c-20-5-42-4-56 7z" fill={ROSA} />
        <path d="M30 43c12-2 23-1 32 3M30 55c12-2 23-1 32 3M30 67c12-2 23-1 32 3" stroke={BORDO} strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <Estrela x={102} y={54} r={15} cor={BORDO} />
      </>
    ),
  },
  encontro: {
    nome: "encontro",
    cor: "bg-[#ecaabb] text-[#272725]",
    espiar: "Dia, hora e lugar para conversar sobre o livro",
    icone: "M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8",
    arte: (
      <>
        <rect x="14" y="80" width="120" height="8" rx="4" fill={BORDO} />
        <path d="M26 48h32v18a14 14 0 0 1-14 14h-4a14 14 0 0 1-14-14z" fill={CREME} />
        <path d="M58 53h4a7 7 0 0 1 0 15h-5" stroke={CREME} strokeWidth="5" fill="none" />
        <path d="M90 48h32v18a14 14 0 0 1-14 14h-4a14 14 0 0 1-14-14z" fill={AZUL} />
        <path d="M90 53h-4a7 7 0 0 0 0 15h5" stroke={AZUL} strokeWidth="5" fill="none" />
        <Estrela x={74} y={26} r={15} cor={BORDO} />
      </>
    ),
  },
  fechar: {
    nome: "fechando",
    cor: "bg-[#d5dd76] text-[#272725]",
    espiar: "Cada pessoa dá uma nota e conta o que achou",
    icone: "M6 21V4M6 5c4-2.5 8 2.5 12 0v9c-4 2.5-8-2.5-12 0",
    arte: (
      <>
        <rect x="46" y="16" width="56" height="74" rx="5" fill="#59634f" />
        <rect x="46" y="16" width="9" height="74" rx="4" fill="#38252c" />
        <path d="M84 16h10v30l-5-5-5 5z" fill={ROSA} />
        <Estrela x={76} y={64} r={14} cor={MANTEIGA} />
        <Estrela x={24} y={52} r={11} cor={BORDO} />
        <Estrela x={124} y={52} r={11} cor={BORDO} />
      </>
    ),
  },
};

/** O que está acontecendo agora e o que vem depois, com os dados do clube. */
function useFrases(): { agora: string; depois: string } {
  const { fase, lendo, encontro, sugeridos, membros, progresso, fichasDaVez, jeito, modoEncontro, votacao, rodizio, eu } = useClube();
  const total = membros.length;
  const doClube = (id: string) => membros.some((m) => m.usuario_id === id);
  if (fase === "escolher" && jeito === "rodizio") {
    const vez = rodizio.vez;
    const livro = vez ? rodizio.escolhas.get(vez.usuario_id) : undefined;
    const quem = !vez ? "alguém" : vez.usuario_id === eu ? "você" : nomeCurto(vez.pessoa.nome) || "alguém";
    return {
      agora: vez?.usuario_id === eu ? "É a sua vez de escolher" : `É a vez de ${quem}`,
      depois: livro ? `${quem === "você" ? "Você escolheu" : `${quem} escolheu`} ${tituloLimpo(livro.livro.titulo)}` : `Quando ${quem} escolher, a leitura começa`,
    };
  }
  if (fase === "escolher") {
    const n = sugeridos.length;
    return {
      agora: n === 0 ? "Nenhum livro sugerido ainda" : n === 1 ? "1 livro sugerido até agora" : `${n} livros sugeridos até agora`,
      depois: jeito === "votacao" ? (votacao.aberta ? votacao.encerrada ? "Votação fechada: o resultado está logo abaixo" : `Votação aberta${votacao.ate ? ` até ${new Date(`${votacao.ate}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "")}` : ""}: quando fechar, a leitura começa` : "Depois, quem organiza abre a votação") : jeito === "sorteio" ? "Depois, a roleta escolhe a leitura" : "Depois, quem organiza escolhe a leitura",
    };
  }
  if (fase === "lendo") {
    const meus = progresso.filter((p) => doClube(p.usuario_id));
    const terminaram = meus.filter((p) => p.status === "terminei").length;
    const comecaram = meus.filter((p) => p.status !== "nao_comecei" || (p.numero ?? 0) > 0).length;
    return {
      agora:
        comecaram === 0
          ? "Ninguém começou ainda"
          : terminaram === total
            ? total === 1 ? "Você terminou o livro" : "Todo mundo terminou o livro"
            : comecaram === terminaram
              ? `${terminaram} de ${total} já ${terminaram === 1 ? "terminou" : "terminaram"}`
              : `${comecaram} de ${total} já ${comecaram === 1 ? "começou" : "começaram"}${terminaram ? ` e ${terminaram} ${terminaram === 1 ? "terminou" : "terminaram"}` : ""}`,
      depois: encontro
        ? `Encontro marcado para ${new Date(encontro.quando).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`
        : modoEncontro === "sempre"
          ? terminaram === total ? "Já dá para marcar o encontro" : "Quando der, marquem o encontro para conversar"
          : lendo?.prazo ? "Quando o prazo acabar ou todo mundo terminar, cada pessoa dá a sua nota" : "Quando todo mundo terminar, cada pessoa dá a sua nota",
    };
  }
  if (fase === "encontro") {
    const d = encontro ? new Date(encontro.quando) : null;
    const dia = d?.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) ?? "";
    return {
      agora: d ? `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "Encontro marcado",
      depois: "Depois da conversa, cada pessoa dá a sua nota",
    };
  }
  const notas = fichasDaVez.filter((f) => f.nota && doClube(f.autor)).length;
  return {
    agora: notas === 0 ? "Ninguém deu nota ainda" : notas === total ? "Todas as notas chegaram" : `${notas} de ${total} já ${notas === 1 ? "deu" : "deram"} a nota do livro`,
    depois: "Depois, o clube escolhe a próxima leitura",
  };
}

const DIA = 86400000;

/** A barra do meio: quanto do tempo (ou das notas) já foi, com uma legenda curta. */
function useMedida(): { pct: number; legenda: string } | null {
  const { fase, lendo, encontro } = useClube();
  if (fase === "lendo" && lendo?.prazo) {
    const ini = Date.parse(lendo.iniciado_em ?? lendo.criado_em);
    const fim = Date.parse(`${lendo.prazo.slice(0, 10)}T23:59:00`);
    const total = Math.max(1, Math.round((fim - ini) / DIA));
    const passou = Math.min(total, Math.max(0, Math.round((Date.now() - ini) / DIA)));
    const faltam = total - passou;
    return { pct: (passou / total) * 100, legenda: Date.now() > fim ? "o prazo passou" : faltam <= 0 ? "último dia" : faltam === 1 ? "falta 1 dia" : `faltam ${faltam} dias` };
  }
  if (fase === "encontro" && encontro) {
    const dias = Math.ceil((Date.parse(encontro.quando) - Date.now()) / DIA);
    return { pct: Math.max(8, 100 - dias * 14), legenda: dias <= 0 ? "é hoje" : dias === 1 ? "é amanhã" : `em ${dias} dias` };
  }
  return null;
}

/** O que falta você fazer agora; sem nada pendente, um "tudo certo". */
function useMinhaVez(): { texto: string; alvo: string; /** o toque já começa a leitura */ comecar?: boolean } | { feito: string } | null {
  const { fase, lendo, eu, souMembro, sugeridos, progresso, fichasDaVez, jeito, votacao, encontro, rodizio } = useClube();
  const livros = usePerfil((s) => s.livros);
  if (!souMembro || !eu) return null;
  if (fase === "escolher") {
    if (jeito === "rodizio") return rodizio.escolhas.has(eu) ? { feito: "Seu livro está escolhido" } : { texto: "Escolher meu livro", alvo: "minha-acao" };
    if (jeito === "votacao" && votacao.aberta && !votacao.encerrada) return sugeridos.some((l) => l.votos.some((v) => v.usuario_id === eu)) ? { feito: "Você votou" } : { texto: "Votar", alvo: "minha-acao" };
    return sugeridos.some((l) => l.sugerido_por === eu) ? { feito: "Sua sugestão foi enviada" } : { texto: "Sugerir livro", alvo: "minha-acao" };
  }
  if (fase === "lendo") {
    const p = progresso.find((x) => x.usuario_id === eu);
    if (p?.status === "terminei") return { feito: "Você terminou" };
    const naEstante = lendo ? livroPessoalDoClube(livros, lendo.livro)?.status : undefined;
    return p?.status === "lendo" || (p?.numero ?? 0) > 0 || naEstante === "lendo" || naEstante === "lido" ? { texto: "Marcar página", alvo: "minha-acao" } : { texto: "Começar a ler", alvo: "minha-acao", comecar: true };
  }
  if (fase === "encontro") return encontro ? { texto: "Vou ou não vou", alvo: "encontro" } : null;
  return fichasDaVez.some((f) => f.autor === eu) ? { feito: "Sua nota foi" } : { texto: "Dar minha nota", alvo: "minha-acao" };
}

function irPara(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  el.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
}

/**
 * O alto da leitura: o livro no centro, onde cada pessoa está e o botão do que é a sua vez.
 * O que ele abre (marcar página, dar a nota…) aparece logo abaixo.
 */
export function BlocoDaFase() {
  const { clube, fase, lendo, membros, progresso, fichasDaVez, eu, organizo, recarregar } = useClube();
  const frases = useFrases();
  const medida = useMedida();
  const vez = useMinhaVez();
  const guardados = useMarcos();
  const [aberto, setAberto] = useState(false);
  const [ajustando, setAjustando] = useState(false);
  // links de fora (novidades, bem-vinda) chegam já com o painel aberto
  useEffect(() => {
    if (window.location.hash === "#minha-acao") setAberto(true);
  }, []);
  const marcos = lendo && guardados.livro === lendo.livro.id ? guardados.itens : [];
  const livro = lendo;
  const total = livro?.livro.paginas ?? 0;
  const nomeDe = (id: string) => { const m = membros.find((x) => x.usuario_id === id); return id === eu ? "você" : (nomeCurto(m?.pessoa.nome) || m?.pessoa.usuario || "alguém"); };
  const pessoas = membros
    .map((m) => {
      const p = progresso.find((x) => x.usuario_id === m.usuario_id);
      const pagina = p?.unidade === "pagina" ? p.numero ?? 0 : 0;
      const pct = p?.status === "terminei" ? 100 : total && pagina ? Math.min(99, Math.round((pagina / total) * 100)) : 0;
      return { id: m.usuario_id, pessoa: m.pessoa, nome: nomeDe(m.usuario_id), pct, pagina, souEu: m.usuario_id === eu };
    })
    .sort((a, b) => Number(b.id === eu) - Number(a.id === eu) || b.pct - a.pct);
  const dia = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replaceAll(".", "").replace(" de ", " ");
  const escolheu = livro?.sugerido_por && !livro.livro.historico && membros.some((m) => m.usuario_id === livro.sugerido_por) ? nomeDe(livro.sugerido_por) : "";
  const agendado = !!livro?.iniciado_em && livro.iniciado_em.slice(0, 10) > new Date().toLocaleDateString("sv-SE");
  const notaDe = (id: string) => fichasDaVez.find((f) => f.autor === id)?.nota ?? null;
  const semNota = membros.filter((m) => !notaDe(m.usuario_id));
  const fechando = fase === "fechar";
  const escolhendo = fase === "escolher";

  const titulo = escolhendo ? frases.agora.charAt(0).toLowerCase() + frases.agora.slice(1)
    : fechando ? (!semNota.length ? "todas as notas chegaram" : semNota.length === membros.length ? "que nota esse livro merece?" : semNota.length === 1 ? (semNota[0].usuario_id === eu ? "falta só a sua nota" : `falta só a nota de ${nomeDe(semNota[0].usuario_id)}`) : `faltam ${semNota.length} notas`)
      : livro ? tituloLimpo(livro.livro.titulo) : frases.agora;
  const linha = escolhendo ? frases.depois
    : fechando ? "depois vocês escolhem o próximo livro"
      : [agendado && livro?.iniciado_em ? `começa ${dia(livro.iniciado_em)}` : fase === "encontro" ? `encontro ${medida?.legenda ?? "marcado"}` : medida?.legenda ?? (livro ? `desde ${dia(livro.iniciado_em ?? livro.criado_em)}` : ""), escolheu ? `${escolheu} escolheu` : ""].filter(Boolean).join(" · ");
  const texto = vez && !("feito" in vez) ? vez.texto.toLowerCase() : fechando ? "ver as notas" : "ver detalhes";
  const [comecando, setComecando] = useState(false);
  async function abrirAcao() {
    if (livro && vez && "comecar" in vez && vez.comecar) {
      setComecando(true);
      try { await responderInicio(livro, true); useParaComecar.getState().tirar(livro.id); recarregar(); }
      catch { avisar("não deu para salvar. tente de novo."); }
      finally { setComecando(false); }
      return;
    }
    if (fase === "encontro") return irPara("encontro");
    setAberto(!aberto);
    // o que abre fica embaixo da corridinha, fora da tela do celular: leva a pessoa até lá
    if (!aberto) setTimeout(() => irPara("minha-acao"), 60);
  }
  const classeBotao = "inline-flex min-h-12 items-center gap-2 rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme";
  const painel = aberto && fase !== "encontro" && !escolhendo;
  return (
    <>
      <section aria-label={escolhendo ? "a próxima leitura" : "lendo agora"} className="flex flex-col items-center pt-3 text-center lg:pb-3">
        {livro && !escolhendo ? (
          <Link href={`/clubes/${livro.clube_id}/livro/${livro.id}`} aria-label={tituloLimpo(livro.livro.titulo)} className={fechando ? "w-24" : "w-28"}>
            <CapaAuto livro={livro.livro} className="w-full !shadow-[0_18px_30px_-14px_rgba(30,5,15,.7)] [&>span:last-child]:hidden" />
          </Link>
        ) : null}
        <p style={{ fontStyle: "normal" }} className="mt-4 line-clamp-3 max-w-[340px] text-[22px] leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">{titulo}</p>
        {linha ? <p className="mt-1 max-w-[340px] text-[13px]">{linha}</p> : null}
        {fechando || escolhendo ? (
          <ul className="mt-5 flex max-w-full flex-wrap justify-center gap-x-4 gap-y-3">
            {pessoas.slice(0, 8).map((p) => {
              const nota = notaDe(p.id);
              return (
                <li key={p.id} className="flex w-20 flex-col items-center">
                  <span className={fechando && !nota ? "opacity-55" : ""}><Avatar pessoa={p.pessoa} tamanho={52} /></span>
                  <span className="mt-2 w-full truncate text-[13px] font-semibold">{p.nome}</span>
                  {fechando ? <span className="mt-1 flex items-center gap-1 text-[12px]">{nota ? <><Estrela7 className="size-3" /><b className="font-semibold">{nota.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}</b></> : "sem nota"}</span> : null}
                </li>
              );
            })}
          </ul>
        ) : (
          // a corridinha: cada pessoa no ponto em que está, a estrela na chegada
          <div className="mt-6 w-full max-w-[560px] text-left">
            <Pista corredores={pessoas} marcas={marcos} total={total} aoMarco={escolherMarco} />
            {livro ? <ResumoSpoiler marcos={marcos} paginaAtual={ateOnde(progresso.find((p) => p.usuario_id === eu))} chave={livro.id + ":" + eu} aoEscolher={escolherMarco} /> : null}
          </div>
        )}
        <div className="relative z-20 mt-4 flex items-center gap-2">
          {escolhendo ? <Link id="minha-acao" href={`/clubes/${clube.id}/estante`} className={classeBotao}><Estrela7 className="size-4" />ver as ideias</Link> : (
            <button type="button" aria-expanded={fase === "encontro" ? undefined : aberto} aria-controls={painel ? "minha-acao" : undefined} disabled={comecando} onClick={() => void abrirAcao()} className={classeBotao}><Estrela7 className="size-4" />{comecando ? "salvando…" : texto}</button>
          )}
          {organizo && livro && !escolhendo && !fechando ? (
            <div className="relative">
              <button type="button" aria-expanded={ajustando} aria-label="Ajustes da leitura" onClick={() => setAjustando((v) => !v)} className={`${css.vidro} grid size-12 place-items-center rounded-full`}>
                <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4" /></svg>
              </button>
              {ajustando ? <AjustesDaLeitura aoFechar={() => setAjustando(false)} /> : null}
            </div>
          ) : null}
        </div>
        {vez && "feito" in vez && !fechando ? <p className="mt-2 text-[12px] font-semibold">{vez.feito.toLowerCase()} ✓</p> : null}
      </section>
      {painel ? (
        <div id="minha-acao" className="mt-4 scroll-mt-24 space-y-3 text-ameixa lg:mx-auto lg:max-w-[720px]">
          {fase === "lendo" && lendo ? <div className="rounded-3xl bg-creme-quente px-4 pt-1 pb-3"><MeuProgresso l={lendo} /></div> : null}
          {fechando ? <FaseFechar /> : null}
        </div>
      ) : null}
    </>
  );
}
