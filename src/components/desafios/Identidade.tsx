"use client";

import type { CSSProperties } from "react";
import { useModoEscuro } from "@/lib/modo-escuro";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import lavado from "@/components/ui/Lavado.module.css";
import type { ConfigDesafio, TipoDesafio } from "@/lib/desafios";

/*
 * Cada tipo de desafio tem uma cor e um desenho só seus, do cartão que se escolhe
 * até a página do desafio: ninguém precisa personalizar nada.
 */

export type IdTipo = "livros" | "paginas" | "dias" | "pilha" | "bingo" | "minutos" | "autor-novo" | "classico" | "genero" | "lista";
type DoDesafio = { tipo: TipoDesafio; filtro?: string; config?: ConfigDesafio | null };
export function idDoTipo(d: DoDesafio): IdTipo {
  if (d.config?.lista?.length) return "lista";
  if (d.config?.genero) return "genero";
  return (d.config?.filtro ?? d.filtro ?? d.tipo) as IdTipo;
}

type Cor = "laranja" | "azul" | "verde" | "amarelo" | "rosa";
const COR: Record<IdTipo, Cor> = { livros: "laranja", paginas: "azul", dias: "verde", pilha: "amarelo", bingo: "rosa", minutos: "laranja", "autor-novo": "azul", classico: "verde", genero: "amarelo", lista: "rosa" };
/** a letra e a cor do que está cheio, no claro; no escuro as duas são a letra clara */
const TINTAS: Record<Cor, [string, string, string]> = {
  laranja: ["#4a1d0c", "#b4491f", "#fff4e8"],
  azul: ["#1c2c48", "#2f5f9a", "#f3f6ff"],
  verde: ["#2c3a16", "#4b6b1e", "#f8ffe9"],
  amarelo: ["#4a0d1c", "#a8690c", "#fbdb91"],
  rosa: ["#4a0d1c", "#a32f62", "#fff1fb"],
};
export type Identidade = { classe: string; tinta: string; marca: string; estilo: CSSProperties };
export function useIdentidade(id: IdTipo): Identidade {
  const escuro = useModoEscuro();
  const cor = COR[id] ?? "laranja";
  const [tinta, marca, clara] = TINTAS[cor];
  const [t, m] = escuro ? [clara, clara] : [tinta, marca];
  return { classe: lavado[cor], tinta: t, marca: m, estilo: { color: t, "--marca": m, "--estrela": escuro ? "#2b1a10" : "#fbe9ae", "--vazio": `color-mix(in srgb, ${t} 11%, transparent)` } as CSSProperties };
}

/* ───── o desenho de cada tipo ───── */
const V = "#75132c", L = "#f47861", A = "#99bfe4", O = "#d89a2b", B = "#fffdf8", G = "#4b6b1e";
const Lombadas = ({ cores }: { cores: [string, number][] }) => <g>{cores.map(([c, h], i) => <rect key={i} x={4 + i * 18} y={72 - h} width={15} height={h} rx={3.5} fill={c} />)}</g>;
const DESENHOS: Record<IdTipo, React.ReactNode> = {
  livros: <Lombadas cores={[[V, 60], [L, 68], [A, 54], [B, 64]]} />,
  paginas: <g><rect x="22" y="14" width="44" height="56" rx="6" fill={B} opacity=".55" /><rect x="14" y="9" width="44" height="56" rx="6" fill={B} opacity=".8" /><rect x="6" y="4" width="44" height="56" rx="6" fill={B} /><path d="M14 16h28M14 26h28M14 36h18" stroke={A} strokeWidth="4" strokeLinecap="round" /></g>,
  dias: <g>{Array.from({ length: 16 }, (_, i) => <rect key={i} x={2 + (i % 4) * 19} y={2 + Math.floor(i / 4) * 18} width="15" height="15" rx="5" fill={i < 9 ? G : B} opacity={i < 9 ? 1 : 0.7} />)}</g>,
  pilha: <g>{([[44, B], [62, A], [50, V], [68, O]] as const).map(([w, c], i) => <rect key={i} x={38 - w / 2} y={8 + i * 16} width={w} height="13" rx="4" fill={c} />)}</g>,
  bingo: <g>{Array.from({ length: 9 }, (_, i) => <g key={i}><rect x={3 + (i % 3) * 24} y={2 + Math.floor(i / 3) * 24} width="21" height="21" rx="6" fill={i % 4 ? B : V} />{i % 4 ? null : <circle cx={13.5 + (i % 3) * 24} cy={12.5 + Math.floor(i / 3) * 24} r="4" fill="#fbdb91" />}</g>)}</g>,
  minutos: <g><circle cx="38" cy="38" r="33" fill={B} opacity=".85" /><path d="M38 38V5a33 33 0 0 1 28.6 49.5z" fill={L} /><circle cx="38" cy="38" r="5" fill={V} /></g>,
  "autor-novo": <g><circle cx="26" cy="38" r="22" fill={B} opacity=".75" /><circle cx="50" cy="38" r="22" fill={V} /><path d="M50 27v22M39 38h22" stroke="#fbdb91" strokeWidth="4.5" strokeLinecap="round" /></g>,
  classico: <g fill={B}><path d="M38 4 70 22H6z" fill={O} />{[11, 26, 41, 56].map((x) => <rect key={x} x={x} y="26" width="9" height="34" rx="3" />)}<rect x="5" y="63" width="66" height="9" rx="3.5" fill={G} /></g>,
  genero: <g><path d="M12 8h30l24 27-28 31L12 38z" fill={B} opacity=".55" transform="rotate(12 38 38)" /><path d="M8 10h30l26 27-28 30L8 40z" fill={V} /><circle cx="21" cy="23" r="5" fill="#fbdb91" /></g>,
  lista: <g><rect x="8" y="3" width="58" height="69" rx="8" fill={B} />{[18, 37, 56].map((y, i) => <g key={y}><circle cx="21" cy={y} r="5.5" fill={i < 2 ? V : "#e3d6da"} /><path d={`M33 ${y}h22`} stroke={A} strokeWidth="4.5" strokeLinecap="round" /></g>)}</g>,
};
export function DesenhoDoTipo({ id, className = "" }: { id: IdTipo; className?: string }) {
  return <svg aria-hidden viewBox="0 0 76 76" className={className}>{DESENHOS[id]}</svg>;
}

/* ───── a cartela que enche ───── */
const ALTURAS = [88, 100, 78, 94, 84, 98];
/** o tanto do desafio em casinhas (ou lombadas, quando são livros) */
export function Cartela({ id, meta, valor, className = "" }: { id: IdTipo; meta: number; valor: number; className?: string }) {
  const m = Math.max(1, Math.round(meta) || 1);
  const livros = !["dias", "paginas", "minutos", "bingo"].includes(id);
  const pct = Math.min(100, Math.round((100 * valor) / m));
  const rotulo = { role: "progressbar", "aria-label": "progresso", "aria-valuenow": pct } as const;
  if (livros && m <= 12)
    return (
      <div {...rotulo} className={`flex h-24 items-end gap-1.5 ${className}`}>
        {Array.from({ length: m }, (_, i) => <span key={i} className="max-w-9 flex-1 rounded-[6px] transition-colors duration-300" style={{ height: `${ALTURAS[i % 6]}%`, background: i < valor ? "var(--marca)" : "var(--vazio)" }} />)}
      </div>
    );
  // metas grandes viram 21 casas: cada uma vale um pedaço igual
  const n = id === "bingo" ? 9 : m <= 35 ? m : 21;
  const cheias = m <= 35 ? valor : Math.floor((valor / m) * n + 1e-6);
  const colunas = id === "bingo" ? 3 : n < 7 ? n : 7;
  return (
    <div {...rotulo} className={`grid gap-2 ${className}`} style={{ gridTemplateColumns: `repeat(${colunas},minmax(0,1fr))`, maxWidth: n < 7 ? n * 56 : undefined }}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="grid aspect-square place-items-center rounded-[30%] transition-colors duration-300" style={{ background: i < cheias ? "var(--marca)" : "var(--vazio)", color: "var(--estrela)" }}>{i < cheias ? <Estrela className="w-1/2" cor="currentColor" /> : null}</span>
      ))}
    </div>
  );
}
