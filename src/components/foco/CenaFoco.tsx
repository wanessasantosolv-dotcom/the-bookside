import type { CSSProperties } from "react";
import css from "./cena.module.css";

const ARTE = "/foco/cena/";
const ESTRELAS = [[10, 12, 0], [85, 9, 1.3], [77, 19, 2.1], [15, 27, .6], [91, 38, 2.8], [6, 46, 1.9], [52, 5, 3.2], [31, 16, 2.4], [86, 55, .9], [11, 66, 3.5]];
const VAGALUMES = [[8, 17, 0], [22, 23, 7], [37, 20, 12], [58, 25, 3], [69, 18, 9], [81, 22, 15], [93, 19, 5], [48, 27, 18]];
const PASSANTES = [["nuvem-lilas", 6, 300, 95, -30], ["nuvem-pessego", 46, 240, 130, -95], ["nuvem-lilas", 76, 360, 110, -60]] as const;

/** o céu da tela inteira: luz de abajur, estrelas, nuvens que passam e vagalumes */
export function CeuFoco({ pausado }: { pausado: boolean }) {
  return (
    <div aria-hidden className={`${css.ceu} ${pausado ? css.pausado : ""}`}>
      <div className={css.quente} />
      {PASSANTES.map(([nome, topo, largura, tempo, atraso]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={topo} src={`${ARTE}${nome}.webp`} alt="" className={css.passa} style={{ top: topo + "%", width: largura, animationDuration: tempo + "s", animationDelay: atraso + "s" }} />
      ))}
      <div className={css.abajur} />
      {ESTRELAS.map(([x, y, d]) => <span key={x} className={css.estrelinha} style={{ left: x + "%", top: y + "%", animationDelay: d + "s" }} />)}
      <span className={css.cadente} />
      {VAGALUMES.map(([x, t, d]) => <span key={x} className={css.vagalume} style={{ left: x + "%", animationDuration: t + "s", animationDelay: d + "s" }} />)}
    </div>
  );
}

// posições na medida das artes (800 de largura)
const NUVENS_ATRAS = [["nuvem-lilas", -4, 9, 52, 13, 0], ["nuvem-pessego", 50, 12, 47, 17, -6], ["nuvem-pessego", -8, 25, 40, 15, -9], ["nuvem-lilas", 66, 27, 43, 12, -3], ["nuvem-lilas", -10, 46, 41, 19, -11], ["nuvem-pessego", 68, 50, 40, 14, -2]] as const;
const NUVENS_FRENTE = [["nuvem-frente-pessego", 44, 70, 60, 11, -4], ["nuvem-frente", -9, 74, 63, 14, -8], ["nuvem-frente", 29, 83, 50, 16, -2]] as const;
const nuvem = ([n, x, y, w, t, d]: readonly [string, number, number, number, number, number], i: number) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img key={i} src={`${ARTE}${n}.webp`} alt="" className={css.nuvem} style={{ left: x + "%", top: y + "%", width: w + "%", animationDuration: t + "s", animationDelay: d + "s", animationDirection: i % 2 ? "alternate-reverse" : "alternate" }} />
);
const VAPOR = { lendo: [645, 400], cafe: [535, 300] };
const BRILHOS = [[510, 104, 38], [122, 268, 30], [668, 848, 36], [268, 154, 13], [566, 58, 12], [72, 318, 11], [753, 376, 11], [622, 878, 12]];
const quatroPontas = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x + r * .12} ${y - r * .12} ${x + r * .72} ${y}Q${x + r * .12} ${y + r * .12} ${x} ${y + r}Q${x - r * .12} ${y + r * .12} ${x - r * .72} ${y}Q${x - r * .12} ${y - r * .12} ${x} ${y - r}z`;

/** o gato na almofada de estrela, entre nuvens: lendo ou tomando café */
export function CenaFoco({ pose }: { pose: "lendo" | "cafe" }) {
  const alto = pose === "lendo" ? 978 : 964;
  const [vx, vy] = VAPOR[pose];
  return (
    <div aria-hidden className={css.palco}>
      <div className={css.cena}>
        <span className={css.luz} />
        {NUVENS_ATRAS.map(nuvem)}
        <div className={css.gato}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ARTE}gato-${pose}.webp`} alt="" />
          {/* os olhos fechados, por cima: é assim que ele pisca */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${ARTE}pisca-${pose}.webp`} alt="" className={css.pisca} />
          <svg viewBox={`0 0 800 ${alto}`}>
            {[-16, 14].map((dx, i) => <path key={dx} className={css.vapor} style={{ animationDelay: i * 2 + "s" } as CSSProperties} d={`M${vx + dx} ${vy - 40}c-18 -20 18 -32 0 -56c-12 -18 4 -30 8 -38`} />)}
          </svg>
        </div>
        {NUVENS_FRENTE.map(nuvem)}
        <svg viewBox={`0 0 800 ${alto}`} style={{ inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
          {BRILHOS.map(([x, y, r], i) => <path key={x} className={css.brilho} style={{ animationDelay: -i * .7 + "s" }} fill={r > 20 ? "#ffcb45" : "#ffd9b0"} d={r > 20 ? quatroPontas(x, y, r) : `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`} />)}
        </svg>
      </div>
    </div>
  );
}
