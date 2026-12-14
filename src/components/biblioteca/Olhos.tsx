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
    caixa: "0 0 1254 1254", pele: "#9d162e", iris: "#821c2d", branco: "#fde4bc", alcance: 8, centro: [369, 598], rx: 7, ry: 16, brilho: 0,
    olhos: [
      { d: "M295 599Q310 584 324 587Q342 586 358 614Q338 629 320 622Q306 619 295 599Z", x: 338, y: 604 },
      { d: "M396 605Q394 579 418 569Q427 566 440 573Q439 591 428 604Q414 613 396 605Z", x: 409, y: 588 },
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
