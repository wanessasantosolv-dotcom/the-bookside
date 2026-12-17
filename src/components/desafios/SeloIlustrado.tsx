"use client";

import { useId, type ReactNode } from "react";
import { temaApp } from "@/lib/temas";
import { casasPara, type ConfigDesafio, type TipoDesafio } from "@/lib/desafios";

/*
 * Os selos ilustrados dos desafios. Cada tipo tem um desenho que se completa
 * com o progresso (a coluna que falta, as luas do hábito, as casas do bingo).
 * Sem `progresso`, o desenho aparece inteiro; cumprido, leva o carimbo do mês.
 */

const BORDO = "#75132c", VINHO = "#4d0c1c", ROSA = "#ecaabb", AZUL = "#8fa3d8", MANTEIGA = "#f1dfa0", SAGE = "#a9b593", CITRICO = "#d5dd76", COGNAC = "#d9b98c", PAPEL = "#f9f6ee";

type Arte = "ano" | "classicos" | "autores" | TipoDesafio;
export type DoSelo = { tipo: TipoDesafio | "ano"; meta: number; config?: ConfigDesafio | null; filtro?: string };

const arteDe = (d: DoSelo): Arte => {
  const filtro = d.filtro ?? d.config?.filtro;
  return filtro === "classico" ? "classicos" : filtro === "autor-novo" ? "autores" : d.tipo;
};
const FUNDO: Record<Arte, string> = { ano: MANTEIGA, classicos: BORDO, autores: CITRICO, livros: MANTEIGA, paginas: COGNAC, minutos: VINHO, pilha: SAGE, bingo: ROSA, dias: AZUL };

const estrela = (cx: number, cy: number, r: number) =>
  Array.from({ length: 14 }, (_, i) => {
    const raio = i % 2 ? r * 0.56 : r;
    return `${(cx + raio * Math.sin((i * Math.PI) / 7)).toFixed(1)},${(cy - raio * Math.cos((i * Math.PI) / 7)).toFixed(1)}`;
  }).join(" ");

/** uma peça do desenho: cheia quando feita, tracejada quando falta; a próxima respira */
function Peca({ feita, proxima, cor, traco, children }: { feita: boolean; proxima: boolean; cor: string; traco: string; children: ReactNode }) {
  return feita ? <g fill={cor}>{children}</g> : <g fill="none" stroke={traco} strokeWidth="1.2" strokeDasharray="3 2.2" className={proxima ? "motion-safe:animate-pulse" : "opacity-70"}>{children}</g>;
}

function Desenho({ arte, meta, feito, marcadas, id, config }: { arte: Arte; meta: number; feito: number; marcadas?: string[]; id: string; config?: ConfigDesafio | null }) {
  const parte = meta ? Math.min(1, feito / meta) : 0;
  // metas pequenas têm uma peça por unidade; nas grandes, o desenho é proporcional
  const pecas = (max: number) => {
    const n = Math.max(1, Math.min(meta, max));
    return { n, ok: meta <= max ? feito : Math.floor(parte * max) };
  };
  if (arte === "classicos") {
    const { n, ok } = pecas(5);
    const passo = 81 / n, l = Math.min(20, passo - 5);
    return (
      <>
        <circle cx="72" cy="28" r="11" fill={MANTEIGA} />
        {Array.from({ length: n }, (_, i) => {
          const x = 9.5 + passo * (i + 0.5) - l / 2;
          return (
            <g key={i}>
              <Peca feita={i < ok} proxima={i === ok} cor={PAPEL} traco={PAPEL}><rect x={x} y="46" width={l} height="5" /><rect x={x + l * 0.15} y="51" width={l * 0.7} height="40" /><rect x={x} y="91" width={l} height="5" /></Peca>
              {i < ok ? <path d={[0.32, 0.5, 0.68].map((q) => `M${x + l * q} 55v32`).join("")} stroke={BORDO} strokeWidth="1.1" opacity=".55" /> : null}
            </g>
          );
        })}
        <rect x="-10" y="96" width="120" height="4" fill={ROSA} />
      </>
    );
  }
  if (arte === "dias") {
    const { n, ok } = pecas(10);
    return (
      <>
        <path d="M-10 86Q22 66 52 82T112 74V140H-10Z" fill="#5d73b4" />
        {Array.from({ length: n }, (_, i) => {
          const a = n === 1 ? Math.PI / 2 : Math.PI * (1.06 - (i * 1.12) / (n - 1));
          return <Peca key={i} feita={i < ok} proxima={i === ok} cor={MANTEIGA} traco={PAPEL}><circle cx={50 + 33 * Math.cos(a)} cy={72 - 43 * Math.sin(a)} r={n > 8 ? 4.4 : 5.4} /></Peca>;
        })}
        <path d="M50 92C42 86 33 86 25 88V74c8-2 17-2 25 4 8-6 17-6 25-4v14c-8-2-17-2-25 4Z" fill={PAPEL} />
        <path d="M50 78v14" stroke={BORDO} strokeWidth="1.2" />
      </>
    );
  }
  if (arte === "bingo") {
    const cores = [BORDO, PAPEL, AZUL, PAPEL, MANTEIGA, BORDO, CITRICO, PAPEL, BORDO];
    return casasPara(config).map((c, i) => {
      const x = 17 + (i % 3) * 23, y = 28 + Math.floor(i / 3) * 23;
      const ok = marcadas ? marcadas.includes(c.id) : i < feito;
      return (
        <g key={c.id}>
          <rect x={x} y={y} width="20" height="20" fill={ok ? cores[i] : "none"} stroke={ok ? "none" : BORDO} strokeOpacity=".5" />
          {ok ? <polygon points={estrela(x + 10, y + 10, 6)} fill={cores[i] === BORDO ? PAPEL : BORDO} /> : null}
        </g>
      );
    });
  }
  if (arte === "pilha") {
    const { n, ok } = pecas(6);
    const h = Math.min(15, 72 / n);
    const livros: [number, number, string][] = [[20, 62, BORDO], [26, 54, AZUL], [16, 60, PAPEL], [24, 52, ROSA], [30, 44, MANTEIGA], [22, 50, BORDO]];
    return livros.slice(0, n).map(([x, w, cor], i) => {
      const y = 100 - (i + 1) * h;
      return (
        <g key={i}>
          <Peca feita={i < ok} proxima={i === ok} cor={cor} traco={VINHO}><rect x={x} y={y} width={w} height={h - 1.2} rx="1.5" /></Peca>
          {i < ok ? <path d={`M${x + 6} ${y}v${h - 1.2}M${x + 9} ${y}v${h - 1.2}`} stroke={cor === BORDO ? ROSA : VINHO} opacity=".4" /> : null}
        </g>
      );
    });
  }
  if (arte === "livros") {
    const { n, ok } = pecas(6);
    const passo = Math.min(18, 76 / n), x0 = 50 - (passo * n) / 2;
    const livros: [number, string][] = [[52, BORDO], [60, PAPEL], [48, AZUL], [56, ROSA], [62, SAGE], [50, BORDO]];
    return (
      <>
        {livros.slice(0, n).map(([alto, cor], i) => {
          const x = x0 + i * passo + 1;
          return (
            <g key={i}>
              <Peca feita={i < ok} proxima={i === ok} cor={cor} traco={BORDO}><rect x={x} y={96 - alto} width={passo - 2} height={alto} rx="1" /></Peca>
              {i < ok ? <rect x={x + passo * 0.18} y={104 - alto} width={passo * 0.52} height="9" fill={cor === PAPEL ? BORDO : MANTEIGA} /> : null}
            </g>
          );
        })}
        <rect x="8" y="96" width="84" height="3.5" fill={BORDO} />
      </>
    );
  }
  if (arte === "paginas")
    return Array.from({ length: 21 }, (_, i) => {
      const c = Math.cos(i * 0.157), s = Math.sin(i * 0.157), p = (n: number) => n.toFixed(1);
      return <path key={i} d={`M50 98C${p(50 - 42 * c)} ${p(94 - 30 * s)} ${p(50 - 39 * c)} ${p(86 - 48 * s)} ${p(50 - 37 * c)} ${p(80 - 52 * s)}`} fill="none" stroke={i % 4 ? PAPEL : BORDO} strokeWidth="2" opacity={i < Math.round(parte * 21) ? 1 : 0.28} />;
    });
  if (arte === "minutos")
    return (
      <>
        <clipPath id={`${id}n`}><rect x="0" y={94 - 32 * parte} width="100" height="40" /></clipPath>
        <path d="M24 62h44v10c0 14-8 22-22 22s-22-8-22-22Z" fill={PAPEL} clipPath={`url(#${id}n)`} />
        <path d="M24 62h44v10c0 14-8 22-22 22s-22-8-22-22Z" fill="none" stroke={PAPEL} strokeWidth="2" />
        <path d="M68 66h6a8 8 0 0 1 0 16h-8" fill="none" stroke={PAPEL} strokeWidth="3.5" />
        <rect x="16" y="97" width="62" height="3.5" fill={ROSA} />
        {parte ? <path d="M38 54c-6-8 6-12 0-22M52 54c-6-8 6-12 0-22" fill="none" stroke={ROSA} strokeWidth="2.4" strokeLinecap="round" /> : null}
      </>
    );
  if (arte === "autores")
    return (
      <>
        <clipPath id={`${id}n`}><rect x="0" y={100 - 66 * parte} width="100" height="70" /></clipPath>
        <g transform="rotate(38 50 56)">
          <path d="M50 98 37 66l5-30h16l5 30Z" fill={BORDO} clipPath={`url(#${id}n)`} />
          <path d="M50 98 37 66l5-30h16l5 30Z" fill="none" stroke={BORDO} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M50 96V68" stroke={parte > 0.45 ? CITRICO : BORDO} strokeWidth="1.4" />
          <circle cx="50" cy="65" r="3.2" fill={parte > 0.55 ? CITRICO : BORDO} />
          <rect x="42" y="20" width="16" height="13" fill={PAPEL} />
        </g>
        <path d="M22 98c10-8 14 6 24 0s14 4 34-2" fill="none" stroke={BORDO} strokeWidth="1.8" strokeLinecap="round" />
      </>
    );
  return (
    <>
      <circle cx="50" cy="62" r="39" fill="none" stroke={BORDO} strokeWidth="2.5" opacity=".18" />
      {parte ? <circle cx="50" cy="62" r="39" fill="none" stroke={BORDO} strokeWidth="2.5" pathLength="1" strokeDasharray={`${parte} 1`} transform="rotate(-90 50 62)" /> : null}
      <polygon points={estrela(50, 62, 34)} fill={BORDO} />
      <text x="50" y="69.5" textAnchor="middle" fontSize={feito > 99 ? 17 : 22} fontWeight="400" letterSpacing="-1" fill={MANTEIGA}>{feito}</text>
    </>
  );
}

export function SeloIlustrado({ d, progresso, marcadas, carimbo, apagado, className = "w-full" }: {
  d: DoSelo;
  /** quanto já foi feito; sem ele, o desenho sai completo */
  progresso?: number;
  /** as casas do bingo já marcadas */
  marcadas?: string[];
  /** o mês em que foi cumprido, curto ("nov") */
  carimbo?: string;
  /** terminou o prazo sem completar */
  apagado?: boolean;
  className?: string;
}) {
  const id = useId().replace(/\W/g, "");
  const arte = arteDe(d);
  const formato = d.config?.selo ?? "postal";
  const papel = temaApp(d.config?.tema)?.claro.superficie ?? "#fffdf8";
  const moldura = formato === "arco" ? "M0 50A50 50 0 0 1 100 50V112Q100 124 88 124H12Q0 124 0 112Z" : "M12 0H88Q100 0 100 12V112Q100 124 88 124H12Q0 124 0 112V12Q0 0 12 0Z";
  const tinta = arte === "classicos" || arte === "minutos" ? ROSA : VINHO;
  return (
    <svg aria-hidden viewBox="0 0 100 124" className={`block drop-shadow-[0_2px_4px_rgba(42,11,21,.2)] ${apagado ? "opacity-60 grayscale-[.85]" : ""} ${className}`}>
      <mask id={id}>
        <rect width="100" height="124" fill="#fff" />
        {Array.from({ length: 11 }, (_, i) => [0, 124].map((y) => <circle key={`${i}${y}`} cx={4 + i * 9.2} cy={y} r="2.7" />))}
        {Array.from({ length: 14 }, (_, i) => [0, 100].map((x) => <circle key={`${i}${x}`} cx={x} cy={4.2 + i * 8.9} r="2.7" />))}
      </mask>
      <clipPath id={`${id}forma`}><path d={formato === "postal" ? "M0 0H100V124H0Z" : moldura} /></clipPath>
      <g clipPath={`url(#${id}forma)`}>
      <rect width="100" height="124" fill={papel} mask={formato === "postal" ? `url(#${id})` : undefined} />
      <clipPath id={`${id}arte`}><path d={formato === "arco" ? "M7 50A43 43 0 0 1 93 50V117H7Z" : formato === "etiqueta" ? "M13 7H87Q93 7 93 13V111Q93 117 87 117H13Q7 117 7 111V13Q7 7 13 7Z" : "M7 7H93V117H7Z"} /></clipPath>
      <g clipPath={`url(#${id}arte)`}>
      <svg x="7" y="7" width="86" height="110" viewBox="4 8 92 108" preserveAspectRatio="xMidYMid slice">
        <rect x="-20" y="-20" width="140" height="170" fill={FUNDO[arte]} />
        <Desenho arte={arte} meta={d.meta} feito={progresso ?? d.meta} marcadas={marcadas} id={id} config={d.config} />
      </svg>
      </g>
      {formato === "etiqueta" ? <rect x="3" y="3" width="94" height="118" rx="10" stroke={temaApp(d.config?.tema)?.claro.primaria ?? VINHO} strokeWidth=".7" strokeDasharray="2 2" fill="none" /> : null}
      {carimbo ? (
        <g transform="translate(72 97) rotate(-14)" fill="none" stroke={tinta} opacity=".9">
          <circle r="16" strokeWidth="1.6" fill={FUNDO[arte]} fillOpacity=".72" />
          <circle r="12.4" strokeWidth=".8" />
          <path d={[-7, 0, 7].map((y) => `M-56 ${y}q5-4 10 0t10 0 10 0 10 0`).join("")} strokeWidth="1.3" />
          <text y="2.8" textAnchor="middle" fontSize="8" fontWeight="700" fill={tinta} stroke="none">{carimbo}</text>
        </g>
      ) : null}
      </g>
    </svg>
  );
}
