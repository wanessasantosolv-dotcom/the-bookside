"use client";
import { useEffect, useRef } from "react";
import styles from "./biblioteca.module.css";

/** Os olhos do gato, desenhados por cima da arte: seguem o ponteiro e piscam. Medidas em pixels da arte. */
const ARTE = {
  desktop: {
    caixa: "0 0 1672 941", pele: "#901b35", iris: "#741e2c", branco: "#fee3be", alcance: 6, centro: [501, 533], rx: 5.5, ry: 13.5, brilho: 0,
    olhos: [
      { d: "M444 532Q457 520 469 524Q481 527 493 545Q475 555 460 549Q449 544 444 532Z", x: 476, y: 537 },
      { d: "M524 538Q525 516 540 510Q550 505 557 512Q557 532 545 538Q535 543 524 538Z", x: 534, y: 524 },
    ],
  },
  celular: {
    caixa: "0 0 1056 1408", pele: "#80182a", iris: "#520a1c", branco: "#ffe6bd", alcance: 11, centro: [313, 862], rx: 17.5, ry: 22, brilho: 4,
    olhos: [
      { d: "M220 858Q235 836.500 254.500 836.500Q286 837.600 295.600 884Q283 892 269.500 892Q235 889.500 220 858Z", x: 263, y: 864 },
      { d: "M407 858Q394 837 376 836.500Q343 837.600 334 884Q346 892 361 892Q391 889.500 407 858Z", x: 365, y: 864 },
    ],
  },
} as const;

export function Olhos({ desktop }: { desktop: boolean }) {
  const a = ARTE[desktop ? "desktop" : "celular"];
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const olhar = (e: PointerEvent) => {
      const el = svg.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const [, , w, h] = a.caixa.split(" ").map(Number);
      const dx = e.clientX - (r.left + (a.centro[0] / w) * r.width);
      const dy = e.clientY - (r.top + (a.centro[1] / h) * r.height);
      const d = Math.hypot(dx, dy) || 1;
      const f = Math.min(1, d / 160) * a.alcance;
      el.style.setProperty("--ox", `${((dx / d) * f).toFixed(1)}px`);
      el.style.setProperty("--oy", `${((dy / d) * f * 0.6).toFixed(1)}px`);
    };
    window.addEventListener("pointermove", olhar, { passive: true });
    window.addEventListener("pointerdown", olhar, { passive: true });
    return () => {
      window.removeEventListener("pointermove", olhar);
      window.removeEventListener("pointerdown", olhar);
    };
  }, [a]);
  return (
    <svg ref={svg} viewBox={a.caixa} preserveAspectRatio="none" aria-hidden data-tamanho={desktop ? "desktop" : "celular"} className={styles.olhos}>
      {a.olhos.map((o, i) => (
        <g key={`${desktop}-${i}`}>
          <clipPath id={`olho-${i}`}><path d={o.d} /></clipPath>
          <path d={o.d} fill={a.branco} />
          <g clipPath={`url(#olho-${i})`}>
            <g className={styles.pupila}>
              <ellipse cx={o.x} cy={o.y} rx={a.rx} ry={a.ry} fill={a.iris} />
              {a.brilho ? <ellipse cx={o.x - 6} cy={o.y - 10} rx={a.brilho} ry={a.brilho + 1.5} fill="#fff3df" /> : null}
            </g>
          </g>
          <path d={o.d} fill={a.pele} stroke={a.pele} strokeWidth="2" className={styles.palpebra} />
        </g>
      ))}
    </svg>
  );
}
