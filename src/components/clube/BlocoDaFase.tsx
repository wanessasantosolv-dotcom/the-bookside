"use client";

import { useState, type ReactNode } from "react";
import { useClube, type Fase } from "@/components/clube/Contexto";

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
    cor: "bg-manteiga text-ameixa",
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
    cor: "bg-rosa-claro text-ameixa",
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
    cor: "bg-citrico text-ameixa",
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
  const { fase, lendo, encontro, sugeridos, membros, progresso, fichasDaVez, jeito, modoEncontro, votacao } = useClube();
  const total = membros.length;
  const doClube = (id: string) => membros.some((m) => m.usuario_id === id);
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

/**
 * As quatro fases do clube em blocos: a atual aberta, com ilustração, o que está
 * acontecendo e o próximo passo. Tocar em outra só espia, não muda a fase.
 */
export function BlocoDaFase() {
  const { fase, fasesDoClube: fases } = useClube();
  const frases = useFrases();
  const atual = fases.findIndex((f) => f.id === fase);
  const [espiando, setEspiando] = useState<Fase | null>(null);
  const aberta = espiando ?? fase;
  return (
    <ol aria-label="Fases do clube" className="flex h-[150px] gap-1.5 sm:h-[176px] sm:gap-2">
      {fases.map((f, i) => {
        const v = VISUAL[f.id];
        const abre = f.id === aberta;
        return (
          <li
            key={f.id}
            aria-current={i === atual ? "step" : undefined}
            className={`min-w-0 transition-[flex-grow] duration-200 motion-reduce:transition-none ${abre ? "flex-[1_1_0]" : "flex-[0_0_40px] sm:flex-[0_0_64px]"}`}
          >
            <button
              type="button"
              aria-expanded={abre}
              aria-label={abre ? undefined : v.nome}
              onClick={() => setEspiando(f.id === fase ? null : f.id)}
              className={`inverso flex size-full overflow-hidden rounded-2xl text-left ${v.cor} ${abre ? "flex-row-reverse items-start gap-2 p-3.5 sm:items-center sm:gap-6 sm:p-4 sm:px-6" : "items-center justify-center"}`}
            >
              {abre ? (
                <>
                  <svg viewBox="0 0 148 96" preserveAspectRatio="xMinYMid meet" aria-hidden className="hidden flex-none sm:block sm:h-[120px] sm:w-[185px]">
                    {v.arte}
                  </svg>
                  <span className="block min-w-0 flex-1">
                    {/* no celular a ilustração fica pequena, ao lado do nome, para o texto ter a largura toda */}
                    <span className="flex items-start justify-between gap-2">
                      <span className="block text-[19px] leading-tight font-medium min-[380px]:text-[21px] sm:text-[28px]">{v.nome}</span>
                      <svg viewBox="0 0 148 96" preserveAspectRatio="xMaxYMin meet" aria-hidden className="-mt-1 -mr-1 h-[46px] w-[72px] flex-none sm:hidden">
                        {v.arte}
                      </svg>
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug sm:mt-1 sm:text-[14px]">{i === atual ? frases.agora : v.espiar}</span>
                    <span className="mt-1 line-clamp-2 block text-[12px] leading-snug opacity-85 sm:mt-2 sm:text-[13px]">{i === atual ? frases.depois : i < atual ? "O clube já passou por aqui" : "Ainda vem por aí"}</span>
                  </span>
                </>
              ) : (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={i < atual ? "M5 12.5l4.5 4.5L19 7.5" : v.icone} />
                </svg>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
