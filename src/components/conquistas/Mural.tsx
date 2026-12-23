"use client";

import { useEffect, useRef, useState } from "react";
import { Figurinha } from "@/components/conquistas/Figurinha";
import type { agruparSeries, Serie } from "@/lib/conquistas";
import css from "./mural.module.css";

/*
 * O mural de figurinhas, arrumado como um álbum: uma página por coleção e um
 * lugar fixo para cada conquista. Vazio, é só o contorno; quando a pessoa ganha
 * o selo, a figurinha se cola ali sozinha.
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
const desenhoDe = (categoria: string) => `/conquistas/figurinhas/${DESENHOS[categoria] ?? "entre-segredos"}.webp`;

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

function Pagina({ g, abrir, novas, proprio }: { g: GrupoMural; abrir: (id: string) => void; novas: Set<string>; proprio: boolean }) {
  const caixa = useRef<HTMLElement>(null);
  const [colando, setColando] = useState(false);
  // as figurinhas se colam quando esta página aparece na tela
  useEffect(() => {
    const el = caixa.current;
    if (!el || typeof IntersectionObserver === "undefined") { queueMicrotask(() => setColando(true)); return; }
    const o = new IntersectionObserver((v) => { if (v.some((x) => x.isIntersecting)) { setColando(true); o.disconnect(); } }, { threshold: 0.15 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const ganhos = g.itens.reduce((n, c) => n + c.ganhos, 0);
  const total = g.itens.reduce((n, c) => n + c.niveis.length, 0);
  const chegada = colando ? css.cola : css.espera;
  let k = 0;
  return (
    <section ref={caixa} aria-label={`${g.categoria}: ${ganhos}${proprio ? ` de ${total}` : ""} selos`} className="rounded-[22px] border border-linha bg-creme-quente p-4">
      <header className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={desenhoDe(g.categoria)} alt="" width={376} height={376} loading="lazy" decoding="async" className={`-my-1 size-[60px] flex-none ${ganhos ? "" : css.apagado}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-revista leading-tight text-ameixa" style={{ fontSize: 18 }}>{g.categoria}</h3>
            <span className="flex-none text-[12px] text-cinza tabular-nums">{proprio ? `${ganhos}/${total}` : ganhos}</span>
          </div>
          {proprio ? <span aria-hidden className="mt-2 block h-1 overflow-hidden rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${total ? (100 * ganhos) / total : 0}%` }} /></span> : null}
        </div>
      </header>
      <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
        {g.itens.map((c) => {
          const nova = novas.has(nivelDe(c));
          return (
            <li key={c.id}>
              <button type="button" onClick={() => abrir(c.id)} aria-label={`${c.titulo}: ${c.ganhos ? `${c.ganhos}${proprio ? ` de ${c.niveis.length}` : ""} ${c.ganhos === 1 ? "selo" : "selos"}${nova ? ", nova" : ""}` : "ainda falta"}`} className="block w-full text-center transition-transform active:scale-95 motion-reduce:transition-none">
                <span className="relative block text-cinza">
                  {c.ganhos ? <span className={`block ${chegada}`} style={{ animationDelay: `${k++ * 70}ms` }}><Figurinha id={c.id} className="w-full rounded-[18%] shadow-[0_2px_5px_rgba(60,20,30,.2)]" /></span> : <Figurinha id={c.id} vaga className="w-full" />}
                  {nova ? <span aria-hidden className="absolute -top-1.5 -right-1.5 rounded-full bg-[#75132C] px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white">nova</span> : null}
                </span>
                <span className={`mt-1.5 block text-[12px] leading-[1.15] ${c.ganhos ? "font-semibold text-ameixa" : "text-cinza"}`}>{c.titulo}</span>
                {proprio && c.niveis.length > 1 ? <span aria-hidden className="mt-1 flex justify-center gap-[3px]">{c.niveis.map((n) => <span key={n.id} className={`size-[5px] rounded-full ${n.ganho ? "bg-bordo" : "bg-linha"}`} />)}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Mural({ grupos, abrir, proprio, dono }: { grupos: GrupoMural[]; abrir: (id: string) => void; proprio: boolean; dono: string | null }) {
  const novas = useNovas(grupos.flatMap((g) => g.itens), proprio ? dono : null);
  return (
    <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
      {grupos.map((g) => <Pagina key={g.categoria} g={g} abrir={abrir} novas={novas} proprio={proprio} />)}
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

/** só as figurinhas já coladas, em fileiras, no tamanho de um story (1080 × 1920) */
export async function imagemDoMural(figurinhas: SVGSVGElement[], selos: number, fonte: string): Promise<Blob> {
  const W = 1080, H = 1920, TOPO = 420, ALTO = 1240, LARGO = 920;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("canvas");
  await document.fonts?.ready;
  ctx.fillStyle = "#F4EEE6";
  ctx.fillRect(0, 0, W, H);
  // o menor número de colunas em que todas cabem
  let col = 2;
  while (Math.ceil(figurinhas.length / col) * (LARGO / col) > ALTO) col++;
  const cel = LARGO / col, lado = cel * 0.88;
  const linhas = Math.ceil(figurinhas.length / col);
  const imagens = await Promise.all(figurinhas.map((svg) => {
    const copia = svg.cloneNode(true) as SVGSVGElement;
    copia.removeAttribute("class");
    copia.setAttribute("width", "400");
    copia.setAttribute("height", "400");
    return carregar("data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(copia)));
  }));
  ctx.shadowColor = "rgba(60,20,30,.2)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  imagens.forEach((im, i) => {
    const l = Math.floor(i / col);
    const nesta = l === linhas - 1 ? figurinhas.length - l * col : col;
    const x = W / 2 + (i % col - (nesta - 1) / 2) * cel;
    const y = TOPO + (ALTO - linhas * cel) / 2 + (l + 0.5) * cel;
    ctx.drawImage(im, x - lado / 2, y - lado / 2, lado, lado);
  });
  ctx.shadowColor = "transparent";
  ctx.textAlign = "center";
  ctx.fillStyle = "#75132C";
  ctx.font = `400 100px ${fonte}`;
  ctx.fillText("meu mural", W / 2, 260);
  ctx.font = `400 44px ${fonte}`;
  ctx.fillText(`${selos} ${selos === 1 ? "selo" : "selos"} de leitura`, W / 2, 335);
  const marca = await carregar("/brand/wordmark-bordo.png").catch(() => null);
  if (marca) ctx.drawImage(marca, (W - 220) / 2, H - 180, 220, (220 * marca.height) / marca.width);
  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error("imagem"))), "image/png"));
}
