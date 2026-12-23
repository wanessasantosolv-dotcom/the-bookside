"use client";

import { useEffect, useRef, useState } from "react";
import { SeloConquista } from "@/components/conquistas/SeloConquista";
import type { agruparSeries, Serie } from "@/lib/conquistas";
import css from "./mural.module.css";

/*
 * O mural de figurinhas: cada conquista tem um lugar fixo. Vazio, é só uma
 * sombra; quando a pessoa ganha o selo, a figurinha se cola ali sozinha.
 * O desenho grande de cada coleção chega junto com o primeiro selo dela.
 */

export type GrupoMural = ReturnType<typeof agruparSeries>[number];

const DESENHOS: Record<string, string> = {
  "Uma vida entre livros": "uma-vida-entre-livros",
  "Pequenos rituais": "pequenos-rituais",
  "Nas margens": "nas-margens",
  "Histórias de todas as formas": "historias-de-todas-as-formas",
  "Além das páginas": "alem-das-paginas",
  "Vozes que merecem ser ouvidas": "vozes-que-merecem-ser-ouvidas",
  "O mundo em páginas": "o-mundo-em-paginas",
  "Histórias compartilhadas": "historias-compartilhadas",
  "Entre segredos": "entre-segredos",
};
const desenhoDe = (categoria: string) => DESENHOS[categoria] ?? "entre-segredos";
export const figurinhaDe = (categoria: string) => `/conquistas/figurinhas/${desenhoDe(categoria)}.webp`;

const ETIQUETAS = [["#75132C", "#F8F4EE"], ["#D5DD76", "#3B0716"], ["#8FA3D8", "#2B1420"], ["#FBDB91", "#3B0716"], ["#ECAABB", "#3B0716"], ["#35466C", "#F8F4EE"]];
const GIROS = [-8, 6, -3, 9, -6, 4, -10, 7, -4, 5, -7, 3];
const DESVIOS: [number, number][] = [[-3, 2], [4, -5], [-1, 6], [3, 1], [-5, -3], [2, 5], [5, -2], [-3, 4]];

// a borda recortada, um pouco maior que o selo, em branco: o papel do adesivo
const RECORTE = Array.from({ length: 28 }, (_, i) => {
  const r = i % 2 ? 46 : 50;
  return `${(50 + r * Math.sin((i * Math.PI) / 14)).toFixed(1)},${(50 - r * Math.cos((i * Math.PI) / 14)).toFixed(1)}`;
}).join(" ");

/** um selo redondo como adesivo */
export function Figurinha({ c, tamanho, nivel = c.ganhos, className = "" }: { c: Serie; tamanho: number; nivel?: number; className?: string }) {
  return (
    <span className={`relative block drop-shadow-[0_2px_2px_rgba(60,20,30,.28)] ${className}`} style={{ width: tamanho, height: tamanho }}>
      <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 size-full"><polygon points={RECORTE} fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" /></svg>
      <SeloConquista id={c.desenho} nivel={nivel} tamanho={Math.round(tamanho * 0.94)} className="absolute top-[3%] left-[3%]" />
    </span>
  );
}

const CHAVE = "bookside-mural-visto";
const nivelDe = (c: Serie) => `${c.id}:${c.ganhos}`;

/** as figurinhas que chegaram (ou subiram de nível) desde a última vez que a pessoa viu o mural */
function useNovas(itens: Serie[], dono: string | null) {
  const [novas, setNovas] = useState<Set<string>>(new Set());
  const agora = itens.filter((c) => c.ganhos).map(nivelDe).sort().join("|");
  useEffect(() => {
    if (!dono || !agora) return;
    try {
      const guardado = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as { dono: string; vistas: string[] } | null;
      if (guardado?.dono === dono) {
        const vistas = new Set(guardado.vistas);
        const chegaram = agora.split("|").filter((x) => !vistas.has(x));
        if (chegaram.length) setNovas((antes) => new Set([...antes, ...chegaram]));
      }
      localStorage.setItem(CHAVE, JSON.stringify({ dono, vistas: agora.split("|") }));
    } catch {
      /* sem armazenamento: só não marca o que é novo */
    }
  }, [agora, dono]);
  return novas;
}

function Quadro({ g, ordem, abrir, novas, proprio }: { g: GrupoMural; ordem: number; abrir: (id: string) => void; novas: Set<string>; proprio: boolean }) {
  const caixa = useRef<HTMLElement>(null);
  const [colando, setColando] = useState(false);
  // as figurinhas se colam quando esta parte do mural aparece na tela
  useEffect(() => {
    const el = caixa.current;
    if (!el || typeof IntersectionObserver === "undefined") { queueMicrotask(() => setColando(true)); return; }
    const o = new IntersectionObserver((v) => { if (v.some((x) => x.isIntersecting)) { setColando(true); o.disconnect(); } }, { threshold: 0.15 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const ganhos = g.itens.reduce((n, c) => n + c.ganhos, 0);
  const total = g.itens.reduce((n, c) => n + c.niveis.length, 0);
  const direita = ordem % 2 === 1;
  const [fundo, tinta] = ETIQUETAS[ordem % ETIQUETAS.length];
  const chegada = colando ? css.cola : css.espera;
  const cola = (k: number) => ({ animationDelay: `${k * 70}ms` });
  let k = 0;
  return (
    <section ref={caixa} aria-label={`${g.categoria}: ${ganhos}${proprio ? ` de ${total}` : ""} selos`} className="grid grid-flow-row-dense grid-cols-4 gap-y-1">
      <div className={`relative col-span-2 row-span-2 aspect-square ${direita ? "col-start-3" : "col-start-1"}`}>
        {ganhos ? (
          <span style={cola(k++)} className={`absolute inset-0 block ${chegada}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={figurinhaDe(g.categoria)} alt="" width={376} height={376} loading="lazy" decoding="async" className="absolute inset-0 size-full" style={{ rotate: `${direita ? 5 : -5}deg`, translate: "0 -9%" }} />
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/conquistas/figurinhas/${desenhoDe(g.categoria)}-sombra.webp`} alt="" width={188} height={188} loading="lazy" decoding="async" className={`absolute inset-0 size-full ${css.sombra}`} style={{ rotate: `${direita ? 5 : -5}deg`, translate: "0 -9%" }} />
        )}
        <h3 className="absolute inset-x-0 -bottom-2 flex justify-center" style={{ rotate: `${direita ? 3 : -3}deg` }}>
          <span className="rounded-[18px] border-[3px] border-white px-3 py-1 text-center text-[13px] leading-tight font-semibold shadow-[0_2px_4px_rgba(60,20,30,.25)]" style={{ background: fundo, color: tinta }}>
            {g.categoria} <span className="font-normal whitespace-nowrap opacity-85 tabular-nums">{proprio ? `${ganhos}/${total}` : ganhos}</span>
          </span>
        </h3>
      </div>
      {g.itens.map((c, i) => {
        const [x, y] = DESVIOS[(i + ordem) % DESVIOS.length];
        const nova = novas.has(nivelDe(c));
        return (
          <button key={c.id} type="button" onClick={() => abrir(c.id)} aria-label={`${c.titulo}: ${c.ganhos ? `${c.ganhos} ${c.ganhos === 1 ? "selo" : "selos"}${nova ? ", nova" : ""}` : "ainda falta"}`} className="grid aspect-square place-items-center active:scale-95">
            <span style={{ transform: `translate(${x}px, ${y}px) rotate(${GIROS[(i + ordem * 3) % GIROS.length]}deg)` }}>
              {c.ganhos ? (
                <span style={cola(k++)} className={`relative block ${chegada}`}>
                  <Figurinha c={c} tamanho={74} />
                  {nova ? <span aria-hidden className="absolute -top-1 -right-2 rounded-full bg-[#75132C] px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white">nova</span> : null}
                </span>
              ) : <SeloConquista id={c.desenho} nivel={0} progresso={c.progresso} tamanho={62} className={css.vaga} />}
            </span>
          </button>
        );
      })}
    </section>
  );
}

export function Mural({ grupos, abrir, proprio, dono }: { grupos: GrupoMural[]; abrir: (id: string) => void; proprio: boolean; dono: string | null }) {
  const novas = useNovas(grupos.flatMap((g) => g.itens), proprio ? dono : null);
  return (
    <div className={`${css.papel} grid gap-x-10 gap-y-9 overflow-hidden rounded-[24px] px-2 pt-7 pb-6 lg:grid-cols-2 lg:px-8 lg:py-8`}>
      {grupos.map((g, i) => <Quadro key={g.categoria} g={g} ordem={i} abrir={abrir} novas={novas} proprio={proprio} />)}
    </div>
  );
}

// ───────── o mural como imagem ─────────

const carregar = (src: string) => new Promise<HTMLImageElement>((ok, erro) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = erro;
  im.src = src;
});

/** só o que já foi colado, arrumado para preencher um story (1080 × 1920) */
export async function imagemDoMural(grupos: GrupoMural[], desenhos: Map<string, SVGSVGElement>, fonte: string): Promise<Blob> {
  const W = 1080, H = 1920, TOPO = 330, ALTO = 1330;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("canvas");
  await document.fonts?.ready;
  ctx.fillStyle = "#ece3d8";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#d5c7b8";
  for (let y = 20; y < H; y += 40) for (let x = 20; x < W; x += 40) { ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
  const cheios = grupos.filter((g) => g.itens.some((c) => c.ganhos));
  const pecas: { src: string; lado: 1 | 2 }[] = [
    ...cheios.map((g) => ({ src: figurinhaDe(g.categoria), lado: 2 as const })),
    ...cheios.flatMap((g) => g.itens).filter((c) => c.ganhos && desenhos.has(c.id)).map((c) => {
      const copia = desenhos.get(c.id)!.cloneNode(true) as SVGSVGElement;
      copia.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      copia.setAttribute("width", "300");
      copia.setAttribute("height", "300");
      return { src: "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(copia)), lado: 1 as const };
    }),
  ];
  // a maior célula em que tudo cabe; os desenhos grandes ocupam 2 × 2
  const caber = (col: number) => {
    const lin = Math.floor(ALTO / ((W - 80) / col));
    const usado = Array.from({ length: lin }, () => Array<boolean>(col).fill(false));
    const lugares: { x: number; y: number }[] = [];
    for (const [i, p] of pecas.entries()) {
      let achou = false;
      const inverte = p.lado === 2 && i % 2 === 1;
      for (let y = 0; y + p.lado <= lin && !achou; y++) for (let q = 0; q + p.lado <= col && !achou; q++) {
        const x = inverte ? col - p.lado - q : q;
        const livre = [0, p.lado - 1].every((a) => [0, p.lado - 1].every((b) => !usado[y + a][x + b]));
        if (!livre) continue;
        for (let a = 0; a < p.lado; a++) for (let b = 0; b < p.lado; b++) usado[y + a][x + b] = true;
        lugares.push({ x, y });
        achou = true;
      }
      if (!achou) return null;
    }
    return lugares;
  };
  let col = 3, lugares = caber(col);
  while (!lugares && col < 14) lugares = caber(++col);
  if (!lugares) throw new Error("espaço");
  const cel = (W - 80) / col;
  const altura = Math.max(...lugares.map((l, i) => l.y + pecas[i].lado)) * cel;
  const imagens = await Promise.all(pecas.map((p) => carregar(p.src)));
  imagens.forEach((im, i) => {
    const lado = pecas[i].lado * cel;
    const [dx, dy] = DESVIOS[i % DESVIOS.length];
    ctx.save();
    ctx.translate(40 + lugares![i].x * cel + lado / 2 + dx * 2, TOPO + (ALTO - altura) / 2 + lugares![i].y * cel + lado / 2 + dy * 2);
    ctx.rotate((GIROS[i % GIROS.length] * Math.PI) / 180);
    if (pecas[i].lado === 1) {
      const r = lado * 0.47;
      ctx.shadowColor = "rgba(60,20,30,.28)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      for (let k = 0; k < 28; k++) ctx.lineTo((k % 2 ? 0.93 : 1.03) * r * Math.sin((k * Math.PI) / 14), -(k % 2 ? 0.93 : 1.03) * r * Math.cos((k * Math.PI) / 14));
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.drawImage(im, -r, -r, r * 2, r * 2);
    } else ctx.drawImage(im, -lado / 2, -lado / 2, lado, lado);
    ctx.restore();
  });
  ctx.textAlign = "center";
  ctx.fillStyle = "#75132C";
  ctx.font = `400 92px ${fonte}`;
  ctx.fillText("meu mural", W / 2, 210);
  const n = grupos.flatMap((g) => g.itens).reduce((s, c) => s + c.ganhos, 0);
  ctx.font = `400 42px ${fonte}`;
  ctx.fillText(`${n} ${n === 1 ? "selo" : "selos"} de leitura`, W / 2, 280);
  const marca = await carregar("/brand/wordmark-bordo.png").catch(() => null);
  if (marca) ctx.drawImage(marca, (W - 220) / 2, H - 170, 220, (220 * marca.height) / marca.width);
  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error("imagem"))), "image/png"));
}
