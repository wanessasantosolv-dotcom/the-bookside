"use client";

import { useEffect, useState } from "react";
import { Figurinha } from "@/components/conquistas/Figurinha";
import type { agruparSeries, Serie } from "@/lib/conquistas";
import css from "./mural.module.css";

/*
 * O mural: uma parede de azulejos, um por conquista. Os já ganhos ficam
 * coloridos e juntos no começo; os outros esperam apagados. A parede se
 * preenche sozinha conforme a pessoa lê.
 */

export type GrupoMural = ReturnType<typeof agruparSeries>[number];

const FILTROS: Record<string, string> = {
  "Uma vida entre livros": "livros",
  "Pequenos rituais": "hábitos",
  "Além das páginas": "gêneros",
  "Histórias de todas as formas": "formatos",
  "Nas margens": "registros",
  "O mundo em páginas": "mundo",
  "Vozes que merecem ser ouvidas": "autoras",
  "Histórias compartilhadas": "comunidade",
  "Entre segredos": "segredos",
};
const ORDEM = Object.keys(FILTROS);

const CHAVE = "bookside-mural-visto";
const nivelDe = (c: Serie) => `${c.id}:${c.ganhos}`;

/** o que chegou (ou subiu de nível) desde a última vez que a pessoa viu o mural */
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

export function Mural({ grupos, abrir, proprio, dono }: { grupos: GrupoMural[]; abrir: (id: string) => void; proprio: boolean; dono: string | null }) {
  const [filtro, setFiltro] = useState("");
  const novas = useNovas(grupos.flatMap((g) => g.itens), proprio ? dono : null);
  const ordenados = [...grupos].sort((a, b) => ORDEM.indexOf(a.categoria) - ORDEM.indexOf(b.categoria));
  const itens = ordenados.filter((g) => !filtro || g.categoria === filtro).flatMap((g) => g.itens);
  const parede = [...itens.filter((c) => c.ganhos), ...itens.filter((c) => !c.ganhos)];
  const chip = (id: string, nome: string) => (
    <button key={id} type="button" aria-pressed={filtro === id} onClick={() => setFiltro(id)} className={`min-h-10 flex-none rounded-full px-4 text-[13px] font-semibold ${filtro === id ? "bg-bordo text-creme" : "bg-papel text-ameixa"}`}>{nome}</button>
  );
  return (
    <div>
      {ordenados.length > 1 ? (
        <div role="group" aria-label="Filtrar o mural" className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden">
          {chip("", "tudo")}
          {ordenados.map((g) => chip(g.categoria, FILTROS[g.categoria] ?? g.categoria))}
        </div>
      ) : null}
      <ul
        key={filtro}
        className={`grid overflow-hidden rounded-[26px] bg-papel ${parede.length < 4 ? "" : "grid-cols-4 sm:grid-cols-6 lg:grid-cols-8"}`}
        // com menos de uma fileira, a parede tem só a largura dos azulejos
        style={parede.length < 4 ? { gridTemplateColumns: `repeat(${parede.length}, minmax(0, 1fr))`, maxWidth: parede.length * 112 } : undefined}
      >
        {parede.map((c, i) => {
          const nova = novas.has(nivelDe(c));
          return (
            <li key={c.id} className="relative">
              <button type="button" onClick={() => abrir(c.id)} aria-label={`${c.titulo}: ${c.ganhos ? `${c.ganhos}${proprio ? ` de ${c.niveis.length}` : ""} ${c.ganhos === 1 ? "selo" : "selos"}${nova ? ", nova" : ""}` : "ainda falta"}`} className="block w-full overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-bordo">
                <span className={`block ${c.ganhos ? css.cola : ""}`} style={c.ganhos ? { animationDelay: `${Math.min(i, 28) * 28}ms` } : undefined}><Figurinha id={c.id} vaga={!c.ganhos} className="w-full" /></span>
              </button>
              {nova ? <span aria-hidden className="pointer-events-none absolute top-1.5 right-1.5 rounded-full bg-[#75132C] px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white">nova</span> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ───────── imagens para compartilhar (story, 1080 × 1920) ─────────

const carregar = (src: string) => new Promise<HTMLImageElement>((ok, erro) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = erro;
  im.src = src;
});

const desenhar = (svg: SVGSVGElement) => {
  const copia = svg.cloneNode(true) as SVGSVGElement;
  copia.removeAttribute("class");
  copia.setAttribute("width", "640");
  copia.setAttribute("height", "640");
  return carregar("data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(copia)));
};

const W = 1080, H = 1920;

async function tela() {
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("canvas");
  await document.fonts?.ready;
  ctx.fillStyle = "#F4F3EF";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  return { cv, ctx };
}

async function assinar(cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D): Promise<Blob> {
  const marca = await carregar("/brand/wordmark-bordo.png").catch(() => null);
  if (marca) ctx.drawImage(marca, (W - 220) / 2, H - 180, 220, (220 * marca.height) / marca.width);
  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error("imagem"))), "image/png"));
}

/** a parede com tudo o que já foi ganho */
export async function imagemDoMural(figurinhas: SVGSVGElement[], selos: number, fonte: string): Promise<Blob> {
  const { cv, ctx } = await tela();
  const LARGO = 940, TOPO = 430, ALTO = 1240;
  // o menor número de colunas em que todas cabem
  let col = Math.min(3, Math.max(1, figurinhas.length));
  while (Math.ceil(figurinhas.length / col) * (LARGO / col) > ALTO) col++;
  const cel = Math.min(LARGO / col, 420);
  const linhas = Math.ceil(figurinhas.length / col);
  const x0 = (W - cel * col) / 2, y0 = TOPO + (ALTO - linhas * cel) / 2;
  const imagens = await Promise.all(figurinhas.map(desenhar));
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x0, y0, cel * col, cel * linhas, 64);
  ctx.clip();
  ctx.fillStyle = "#EBE5DC";
  ctx.fillRect(x0, y0, cel * col, cel * linhas);
  // meio pixel a mais, para não sobrar risco entre os azulejos
  imagens.forEach((im, i) => ctx.drawImage(im, x0 + (i % col) * cel, y0 + Math.floor(i / col) * cel, cel + 0.5, cel + 0.5));
  ctx.restore();
  ctx.fillStyle = "#75132C";
  ctx.font = `400 104px ${fonte}`;
  ctx.fillText("meu mural", W / 2, 260);
  ctx.fillStyle = "#38252C";
  ctx.font = `400 44px ${fonte}`;
  ctx.fillText(`${selos} ${selos === 1 ? "selo" : "selos"} de leitura`, W / 2, 340);
  return assinar(cv, ctx);
}

/** uma conquista (ou até três, em leque), com o nome embaixo */
export async function imagemDosSelos(figurinhas: SVGSVGElement[], titulo: string, detalhe: string, fonte: string, fonteTexto: string): Promise<Blob> {
  const { cv, ctx } = await tela();
  const luz = ctx.createRadialGradient(W / 2, 760, 0, W / 2, 760, 760);
  luz.addColorStop(0, "rgba(251,219,145,.95)");
  luz.addColorStop(1, "rgba(251,219,145,0)");
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, W, H);
  const imagens = await Promise.all(figurinhas.slice(0, 3).map(desenhar));
  const n = imagens.length;
  const lado = n === 1 ? 620 : n === 2 ? 480 : 420;
  // a primeira fica por cima
  for (let i = n - 1; i >= 0; i--) {
    const p = i - (n - 1) / 2;
    ctx.save();
    ctx.translate(W / 2 + p * lado * 0.72, 760 + Math.abs(p) * 24);
    ctx.rotate(((n === 1 ? -4 : p * 14) * Math.PI) / 180);
    ctx.shadowColor = "rgba(60,20,30,.25)";
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 22;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(-lado / 2 - 20, -lado / 2 - 20, lado + 40, lado + 40, lado * 0.2 + 16);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.beginPath();
    ctx.roundRect(-lado / 2, -lado / 2, lado, lado, lado * 0.2);
    ctx.clip();
    ctx.drawImage(imagens[i], -lado / 2, -lado / 2, lado, lado);
    ctx.restore();
  }
  ctx.fillStyle = "#75132C";
  ctx.font = `400 100px ${fonte}`;
  ctx.fillText(titulo, W / 2, 1330, W - 120);
  ctx.fillStyle = "#38252C";
  ctx.font = `400 42px ${fonteTexto}`;
  const linhas: string[] = [""];
  for (const p of detalhe.split(" ")) {
    const t = `${linhas.at(-1)} ${p}`.trim();
    if (ctx.measureText(t).width > W - 200 && linhas.at(-1)) linhas.push(p);
    else linhas[linhas.length - 1] = t;
  }
  linhas.slice(0, 3).forEach((l, i) => ctx.fillText(l, W / 2, 1420 + i * 58));
  return assinar(cv, ctx);
}
