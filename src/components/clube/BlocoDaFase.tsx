"use client";

import { type ReactNode } from "react";
import { nomeCurto, useClube, type Fase } from "@/components/clube/Contexto";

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
      depois: livro ? `${quem === "você" ? "Você escolheu" : `${quem} escolheu`} ${livro.livro.titulo}` : `Quando ${quem} escolher, a leitura começa`,
    };
  }
  if (fase === "escolher") {
    const n = sugeridos.length;
    return {
      agora: n === 0 ? "Nenhum livro sugerido ainda" : n === 1 ? "1 livro sugerido até agora" : `${n} livros sugeridos até agora`,
      depois: jeito === "votacao" ? (votacao.aberta ? `Votação aberta${votacao.ate ? ` até ${new Date(`${votacao.ate}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "")}` : ""}: quando fechar, a leitura começa` : "Depois, quem organiza abre a votação") : jeito === "sorteio" ? "Depois, a roleta escolhe a leitura" : "Depois, quem organiza escolhe a leitura",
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

const curta = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "").replace(" de ", " ");
const DIA = 86400000;

/** A data que cada lombada mostra: quando aconteceu (para trás) ou quando deve acontecer (para frente). */
function useDatas(): Partial<Record<Fase, string>> {
  const { lendo, encontro, votacao } = useClube();
  const d: Partial<Record<Fase, string>> = {};
  if (lendo?.iniciado_em) d.escolher = curta(lendo.iniciado_em);
  else if (votacao.ate) d.escolher = `vota até ${curta(votacao.ate)}`;
  if (lendo?.prazo) d.lendo = `até ${curta(lendo.prazo)}`;
  if (encontro) d.encontro = curta(encontro.quando);
  if (lendo?.prazo) d.fechar = `notas ${curta(new Date(Date.parse(`${lendo.prazo.slice(0, 10)}T12:00:00`) + DIA).toISOString())}`;
  return d;
}

/** A barra do meio: quanto do tempo (ou das notas) já foi, com uma legenda curta. */
function useMedida(): { pct: number; legenda: string } | null {
  const { fase, lendo, encontro, membros, fichasDaVez } = useClube();
  if (fase === "lendo" && lendo?.prazo) {
    const ini = Date.parse(lendo.iniciado_em ?? lendo.criado_em);
    const fim = Date.parse(`${lendo.prazo.slice(0, 10)}T23:59:00`);
    const total = Math.max(1, Math.round((fim - ini) / DIA));
    const passou = Math.min(total, Math.max(0, Math.round((Date.now() - ini) / DIA)));
    const faltam = total - passou;
    return { pct: (passou / total) * 100, legenda: faltam <= 0 ? "último dia" : faltam === 1 ? "falta 1 dia" : `faltam ${faltam} dias` };
  }
  if (fase === "encontro" && encontro) {
    const dias = Math.ceil((Date.parse(encontro.quando) - Date.now()) / DIA);
    return { pct: Math.max(8, 100 - dias * 14), legenda: dias <= 0 ? "é hoje" : dias === 1 ? "é amanhã" : `em ${dias} dias` };
  }
  if (fase === "fechar" && membros.length) {
    const notas = fichasDaVez.filter((f) => f.nota && membros.some((m) => m.usuario_id === f.autor)).length;
    return { pct: (notas / membros.length) * 100, legenda: `${notas}/${membros.length} notas` };
  }
  return null;
}

/** O que falta você fazer agora; sem nada pendente, um "tudo certo". */
function useMinhaVez(): { texto: string; alvo: string } | { feito: string } | null {
  const { fase, eu, souMembro, sugeridos, progresso, fichasDaVez, jeito, votacao, encontro, rodizio } = useClube();
  if (!souMembro || !eu) return null;
  if (fase === "escolher") {
    if (jeito === "rodizio") return rodizio.escolhas.has(eu) ? { feito: "Seu livro está escolhido" } : { texto: "Escolher meu livro", alvo: "minha-acao" };
    if (jeito === "votacao" && votacao.aberta) return sugeridos.some((l) => l.votos.some((v) => v.usuario_id === eu)) ? { feito: "Você votou" } : { texto: "Votar", alvo: "minha-acao" };
    return sugeridos.some((l) => l.sugerido_por === eu) ? { feito: "Sua sugestão está lá" } : { texto: "Sugerir livro", alvo: "minha-acao" };
  }
  if (fase === "lendo") {
    const p = progresso.find((x) => x.usuario_id === eu);
    if (p?.status === "terminei") return { feito: "Você terminou" };
    return { texto: p && (p.numero ?? 0) > 0 ? "Marcar página" : "Comecei a ler", alvo: "minha-acao" };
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
 * As fases do clube em lombadas: a atual sempre aberta, com a ilustração, o que
 * está acontecendo, quanto falta e o botão do que é a sua vez de fazer. As outras
 * ficam fininhas, com a data de quando aconteceram ou vão acontecer.
 */
export function BlocoDaFase() {
  const { fase, fasesDoClube: fases } = useClube();
  const frases = useFrases();
  const datas = useDatas();
  const medida = useMedida();
  const vez = useMinhaVez();
  const atual = fases.findIndex((f) => f.id === fase);
  return (
    <ol aria-label="Fases do clube" className="flex h-[124px] gap-1.5 sm:h-[132px] sm:gap-2">
      {fases.map((f, i) => {
        const v = VISUAL[f.id];
        if (f.id !== fase)
          return (
            <li key={f.id} aria-label={`${v.nome}${datas[f.id] ? ` · ${datas[f.id]}` : ""}${i < atual ? " · já passou" : ""}`} className={`flex w-9 flex-none flex-col items-center justify-between overflow-hidden rounded-2xl py-2.5 sm:w-12 ${v.cor} ${i > atual ? "opacity-75" : ""}`}>
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="flex-none">
                <path d={i < atual ? "M5 12.5l4.5 4.5L19 7.5" : v.icone} />
              </svg>
              {datas[f.id] ? <span aria-hidden className="max-h-[78px] truncate text-[10.5px] font-semibold [writing-mode:vertical-rl] rotate-180 sm:text-[11px]">{datas[f.id]}</span> : null}
            </li>
          );
        return (
          <li key={f.id} aria-current="step" className={`inverso relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl px-3.5 py-3 sm:px-5 ${v.cor}`}>
            {/* a ilustração flutua no canto e o texto contorna ela */}
            <span className="block">
              <svg viewBox="0 0 148 96" preserveAspectRatio="xMaxYMin meet" aria-hidden className="float-right -mt-1 -mr-1 ml-2 h-[44px] w-[68px] sm:-mt-0.5 sm:h-[56px] sm:w-[88px]">
                {v.arte}
              </svg>
              <span className="block text-[20px] leading-tight font-medium sm:text-[24px]">{v.nome}</span>
              <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug">{frases.agora}</span>
            </span>
            <span className="mt-auto flex items-end gap-3">
              <span className="block min-w-0 flex-1">
                {medida ? (
                  <>
                    <span className="block h-[5px] overflow-hidden rounded-full bg-current/20">
                      <span className="block h-full rounded-full bg-current" style={{ width: `${Math.max(4, medida.pct)}%` }} />
                    </span>
                    <span className="mt-1 block truncate text-[11.5px] opacity-85">{medida.legenda}</span>
                  </>
                ) : (
                  <span className="line-clamp-2 block text-[11.5px] leading-snug opacity-85">{frases.depois}</span>
                )}
              </span>
              {vez ? (
                "feito" in vez ? (
                  <span className="flex-none pb-0.5 text-[12px] font-semibold opacity-90">{vez.feito} ✓</span>
                ) : (
                  <button type="button" onClick={() => irPara(vez.alvo)} className="h-8 flex-none rounded-pill bg-creme px-3.5 text-[12.5px] font-semibold text-bordo shadow-sm">
                    {vez.texto}
                  </button>
                )
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
