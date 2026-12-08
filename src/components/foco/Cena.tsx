"use client";

import css from "./cena.module.css";
import { CAMADAS, JANELAS } from "./desenhos";

export type IdCena = "capa" | "trem" | "rua" | "gravura";
/** "capa" é o ambiente feito com a capa do livro; as outras são ilustrações */
export const CENAS: { id: IdCena; nome: string; base: string }[] = [
  { id: "capa", nome: "capa do livro", base: "transparent" },
  { id: "trem", nome: "janela do trem", base: "#3a1420" },
  { id: "rua", nome: "rua à noite", base: "#1b2336" },
  { id: "gravura", nome: "luminária", base: "#2a0b14" },
];

const mistura = (cores: string[], t: number) => {
  const x = t * (cores.length - 1), i = Math.min(cores.length - 2, Math.floor(x)), k = x - i;
  return `#${[1, 3, 5].map((p) => Math.round(parseInt(cores[i].slice(p, p + 2), 16) * (1 - k) + parseInt(cores[i + 1].slice(p, p + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;
};

const ACESAS = JANELAS.filter((j) => j[4]).length;

/** um quarteirão; as janelas se apagam uma a uma, numa ordem que parece sem ordem */
function Quarteirao({ t, deslocamento }: { t: number; deslocamento: number }) {
  let n = 0;
  return (
    <svg viewBox="0 0 390 560" className={css.quadra}>
      <path d="M0 330h60v-40h50v60h70v-90h46v70h60v-50h54v80h50v200H0z" fill="#2B3A5C" />
      <path d="M0 196h120v364H0z" fill="#75132C" /><path d="M0 186h120v10H0zM22 160h16v26H22z" fill="#54202F" />
      <path d="M120 276h116v284H120z" fill="#404B37" /><path d="M120 276h116l-12-26h-92z" fill="#2E3728" />
      <path d="M236 228h154v332H236z" fill="#A8536A" /><path d="M232 217h158v11H232z" fill="#7A3247" />
      {JANELAS.map(([x, y, w, h, luz], i) => {
        const ordem = luz ? ((n++ + deslocamento) * 17) % ACESAS : 0;
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} fill="#1B2336" />
            {luz ? <><rect x={x} y={y} width={w} height={h} fill={luz} className={css.janela} opacity={t * ACESAS * 0.97 > ordem ? 0 : 1} /><path d={`M${x + w / 2} ${y}v${h}`} stroke="#1B2336" strokeWidth="2" /></> : null}
          </g>
        );
      })}
    </svg>
  );
}

function Rua({ t }: { t: number }) {
  return (
    <div className={css.rua}>
      <span className={css.lua} />
      {[0, 5, 11, 3, 8].map((d) => <Quarteirao key={d} t={t} deslocamento={d} />)}
    </div>
  );
}

function Gravura({ t }: { t: number }) {
  const creme = "#F6F0E5", bordo = "#75132C";
  return (
    <div className={css.gravura}>
      <svg viewBox="0 0 390 560" className={css.desenho}>
        <g className={css.luz} opacity={1 - t * 0.75}>
          {Array.from({ length: 23 }, (_, i) => <path key={i} d={`M${183 + i * 1.1} 206L${37.8 + i * 14.2} 470h${i % 2 ? 4.4 : 7}z`} fill="#F1C46B" />)}
        </g>
        <path d="M130 204c4-52 28-86 65-86s61 34 65 86z" fill={creme} />
        <path d="M146 190c4-34 18-56 36-64M160 194c3-26 10-44 20-54M176 196c1-18 5-32 10-42" stroke={bordo} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M195 118V92c0-34 110-34 110 22v352" stroke={creme} strokeWidth="7" fill="none" />
        <circle cx="195" cy="208" r="13" fill="#F1C46B" />
        <path d="M-3000 470h6400v400h-6400z" fill="#2A0B14" />
        <path d="M0 484h150M190 496h200M30 512h220M280 526h110M0 534h120" stroke={bordo} strokeWidth="3" strokeLinecap="round" />
        <path d="M262 470c0-16 18-24 43-24s43 8 43 24z" fill={creme} />
        <path d="M44 440c38-22 76-20 110 4 34-24 70-26 104-4v30c-34-18-70-16-104 6-34-22-72-24-110-6z" fill={creme} />
        <path d="M154 446v28" stroke={bordo} strokeWidth="4" />
        <path d="M62 444c26-11 54-9 78 6M62 455c26-11 54-9 78 6M168 450c24-15 48-17 74-7M168 461c24-15 48-17 74-7" stroke={bordo} strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function Trem({ t }: { t: number }) {
  return (
    <div className={css.vagao}>
      <div className={css.vidro} style={{ background: mistura(["#F1C46B", "#E39A5B", "#C4716A", "#6E4A66", "#35466C"], t) }}>
        <span className={css.sol} style={{ top: `${10 + t * 48}%`, background: mistura(["#FFF3D6", "#F1A66E", "#E58A6E", "#C9747A", "#A86F7F"], t) }} />
        {CAMADAS.map((c) => (
          <svg key={c.volta} width="1560" height="600" viewBox="0 0 1560 600" className={css.camada} style={{ animationDuration: `${c.volta}s` }} fill={c.cor} stroke="none">
            <path d={c.morro} />
            {[0, 780].flatMap((o) => c.arvores.map(([x, e]) => <g key={o + x}><path d={`M${x + o - 2 * e} ${c.chao + 10}h${4 * e}v40h${-4 * e}z`} /><ellipse cx={x + o} cy={c.chao - 12 * e} rx={15 * e} ry={36 * e} /></g>))}
          </svg>
        ))}
        <span className={css.noite} style={{ opacity: t * 0.45 }} />
      </div>
      <span className={css.parapeito} />
    </div>
  );
}

/** a ilustração do foco; `curta` deixa mais espaço para o fim da sessão; `t` vai de 0 (começou) a 1 (tempo cumprido) */
export function Cena({ id, t, andando, curta }: { id: Exclude<IdCena, "capa">; t: number; andando: boolean; curta: boolean }) {
  return (
    <div aria-hidden className={`${css.cena} ${andando ? css.andando : ""}`} style={{ background: CENAS.find((c) => c.id === id)!.base }}>
      <div className={`${css.palco} ${curta ? css.curta : ""}`}>{id === "trem" ? <Trem t={t} /> : id === "rua" ? <Rua t={t} /> : <Gravura t={t} />}</div>
    </div>
  );
}
