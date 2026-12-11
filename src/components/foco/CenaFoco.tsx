import type { CSSProperties } from "react";
import css from "./cena.module.css";

const ARTE = "/foco/natal/";
export type Pose = "lendo" | "cafe";

// flocos soltos pela tela, bem de leve: [x%, duração s, atraso s, tamanho px]
const LA_FORA = [[6, 19, -3, 3], [18, 26, -15, 2], [33, 22, -9, 2], [49, 29, -21, 3], [64, 21, -1, 2], [76, 25, -12, 3], [88, 18, -7, 2], [95, 27, -19, 3]];

/** o fundo da tela inteira, na mesma cor da parede da ilustração */
export function CeuFoco() {
  return (
    <div aria-hidden className={css.ceu}>
      {LA_FORA.map(([x, t, d, r]) => <span key={x} className={css.floco} style={{ left: x + "%", width: r, height: r, animationDuration: t + "s", animationDelay: d + "s" }} />)}
    </div>
  );
}

// daqui para baixo, as posições são as da própria ilustração (941 × 1670, recortada)
const RECORTE = "0 150 941 1340";
const LUZINHAS = [[108, 415], [108, 491], [158, 331], [207, 329], [272, 287], [482, 280], [527, 330], [572, 332], [631, 411], [653, 483]];
const ESTRELAS = [[293, 513], [555, 449], [497, 522], [520, 395], [180, 607], [349, 616], [449, 607], [229, 652], [561, 653]];
const NEVE = Array.from({ length: 34 }, (_, i) => ({ x: 140 + ((i * 83) % 470), r: 2 + (i % 3) * .9, t: 6 + (i % 5) * 1.4, d: -((i * 1.7) % 11), lado: (i % 2 ? 1 : -1) * (10 + (i % 4) * 7) }));
const VIDRACA = "M140 550V495Q158 385 282 345L320 358H345L392 342L428 362L468 348Q590 392 610 495V550ZM140 573H388V672H215L190 690H140ZM407 573H610V672H470L440 705L407 690Z";
const POSES = {
  lendo: { vela: [817, 955], vapor: [750, 985] },
  cafe: { vela: [768, 940], vapor: [578, 930] },
} as const;
const brilho = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`;

/** o cantinho de natal: o gato lendo, ou de olhos fechados tomando café; sempre do mesmo tamanho */
export function CenaFoco({ pose }: { pose: Pose }) {
  const { vela, vapor } = POSES[pose];
  return (
    <div aria-hidden className={css.palco}>
      <div className={css.cena}>
        {/* as duas poses ficam sempre carregadas, no mesmo lugar: a troca é só um esmaecer */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ARTE}lendo.webp?v=3`} alt="" fetchPriority="high" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ARTE}pisca.webp?v=3`} alt="" className={pose === "lendo" ? css.pisca : css.some} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ARTE}cafe.webp?v=3`} alt="" fetchPriority="high" className={`${css.cafe} ${pose === "cafe" ? "" : css.some}`} />
        <svg viewBox={RECORTE}>
          <defs>
            <radialGradient id="foco-quente"><stop offset="0" stopColor="#ffd08a" stopOpacity=".75" /><stop offset=".45" stopColor="#ffb866" stopOpacity=".28" /><stop offset="1" stopColor="#ffb866" stopOpacity="0" /></radialGradient>
            <clipPath id="foco-janela"><path d={VIDRACA} /></clipPath>
          </defs>
          <g clipPath="url(#foco-janela)" fill="#fff8ee">
            {NEVE.map((f, i) => <circle key={i} className={css.neve} cx={f.x} cy={320} r={f.r} style={{ animationDuration: f.t + "s", animationDelay: f.d + "s", "--lado": f.lado + "px" } as CSSProperties} />)}
          </g>
          <ellipse className={css.abajur} cx={672} cy={830} rx={190} ry={170} fill="url(#foco-quente)" />
          {LUZINHAS.map(([x, y], i) => <circle key={`${x}-${y}`} className={css.luzinha} cx={x} cy={y} r={30} fill="url(#foco-quente)" style={{ animationDelay: -(i % 4) * .8 - (i % 3) * .35 + "s" }} />)}
          {ESTRELAS.map(([x, y], i) => <path key={`${x}-${y}`} className={css.estrela} d={brilho(x, y, 15)} fill="#ffe3a3" style={{ animationDelay: -i * 1.3 + "s" }} />)}
          <circle className={css.chama} cx={vela[0]} cy={vela[1]} r={52} fill="url(#foco-quente)" />
          <circle className={css.chama} cx={160} cy={772} r={62} fill="url(#foco-quente)" style={{ animationDelay: "-.9s" }} />
          {[-14, 16].map((dx, i) => <path key={dx} className={css.vapor} style={{ animationDelay: i * 2.1 + "s" }} d={`M${vapor[0] + dx} ${vapor[1]}c-18 -20 18 -32 0 -56c-12 -18 4 -30 8 -38`} />)}
        </svg>
      </div>
    </div>
  );
}
