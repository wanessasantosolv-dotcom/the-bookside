"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Figurinha } from "@/components/conquistas/Figurinha";
import type { agruparSeries, Serie } from "@/lib/conquistas";
import { arteDoSelo } from "@/lib/arte-selos";
import css from "./mural.module.css";

/*
 * O mural: em cima, a vitrine com um selo grande (o mais novo, ao abrir);
 * embaixo, uma fileira por tema. Tocar num selo da fileira leva ele à vitrine.
 */

export type GrupoMural = ReturnType<typeof agruparSeries>[number];

/** o nome curto de cada tema, com o artigo que vai antes */
const TEMAS: Record<string, [string, string]> = {
  "Uma vida entre livros": ["seus", "livros"],
  "Pequenos rituais": ["seus", "hábitos"],
  "Além das páginas": ["seus", "gêneros"],
  "Histórias de todas as formas": ["seus", "formatos"],
  "Nas margens": ["seus", "registros"],
  "O mundo em páginas": ["seu", "mundo"],
  "Vozes que merecem ser ouvidas": ["suas", "autoras"],
  "Histórias compartilhadas": ["sua", "comunidade"],
  "Entre segredos": ["seus", "segredos"],
};
const ORDEM = Object.keys(TEMAS);
// recordes de um livro só, de um dia ou de uma sequência não avançam a cada leitura
const NAO_ACUMULA = new Set(["tijolo", "maratona", "sequencia", "retomada", "fora-bolha"]);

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

/** quando o nível mais alto foi ganho */
const ganhoEm = (c: Serie) => c.niveis.reduce((d, n) => (n.ganho && n.registradoEm && n.registradoEm > d ? n.registradoEm : d), "");

function dataCurta(iso: string) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) });
}

/** o selo do tema que está mais perto de chegar */
function proximoDo(itens: Serie[]) {
  const peso = (c: Serie) => (c.proxima!.falta && c.proxima!.alvo > 1 && !NAO_ACUMULA.has(c.id) ? 1 + c.proxima!.valor / c.proxima!.alvo : 0);
  return itens.filter((c) => c.proxima).sort((a, b) => peso(b) - peso(a))[0];
}

const semMovimento = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Vitrine({ lista, atual, escolher, abrir, compartilhar, proprio }: { lista: Serie[]; atual: Serie; escolher: (id: string) => void; abrir: (id: string) => void; compartilhar?: (c: Serie) => Promise<void>; proprio: boolean }) {
  const trilho = useRef<HTMLDivElement>(null);
  // enquanto a vitrine anda sozinha até um selo, a rolagem não escolhe os do caminho
  const andando = useRef<ReturnType<typeof setTimeout>>(undefined);
  const primeira = useRef(true);
  const noCentro = useRef("");
  const [enviando, setEnviando] = useState(false);
  const ordem = lista.map((c) => c.id).join("|");

  useLayoutEffect(() => {
    const t = trilho.current;
    const el = t?.querySelector<HTMLElement>(`[data-selo="${CSS.escape(atual.id)}"]`);
    if (!t || !el) return;
    const mesmaOrdem = noCentro.current === `${ordem}#${atual.id}`;
    noCentro.current = `${ordem}#${atual.id}`;
    if (mesmaOrdem) return;
    const x = el.offsetLeft + el.offsetWidth / 2 - t.clientWidth / 2;
    const longe = Math.abs(x - t.scrollLeft) > el.offsetWidth * 3;
    clearTimeout(andando.current);
    andando.current = setTimeout(() => { andando.current = undefined; }, 600);
    t.scrollTo({ left: x, behavior: primeira.current || longe || semMovimento() ? "instant" : "smooth" });
    primeira.current = false;
  }, [atual.id, ordem]);
  useEffect(() => () => clearTimeout(andando.current), []);

  function rolou() {
    const t = trilho.current;
    if (!t || andando.current) return;
    const meio = t.scrollLeft + t.clientWidth / 2;
    let perto = "", dist = Infinity;
    for (const el of t.querySelectorAll<HTMLElement>("[data-selo]")) {
      const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - meio);
      if (d < dist) { dist = d; perto = el.dataset.selo!; }
    }
    if (perto && perto !== atual.id) {
      noCentro.current = `${ordem}#${perto}`;
      escolher(perto);
    }
  }

  const data = dataCurta(ganhoEm(atual));
  const prox = proprio ? atual.proxima : undefined;
  return (
    <div className="-mx-5 lg:mx-0">
      <div className={css.luz}>
        <div ref={trilho} onScroll={rolou} className={css.trilho}>
          {lista.map((c) => {
            const centro = c.id === atual.id;
            return (
              <button key={c.id} type="button" data-selo={c.id} data-centro={centro || undefined} tabIndex={centro ? 0 : -1} aria-label={centro ? `Abrir ${c.titulo}` : `Ver ${c.titulo} na vitrine`} onClick={() => (centro ? abrir(c.id) : escolher(c.id))} className={css.destaque}>
                <Figurinha id={c.id} vaga={!c.ganhos} grande className="w-full" />
              </button>
            );
          })}
        </div>
      </div>
      <div className="px-5 text-center" aria-live="polite">
        <p><span className="font-revista text-[26px] leading-tight text-bordo">{atual.titulo}</span></p>
        <p className="mt-1 text-[13px] text-cinza">
          {atual.ganhos ? <>{atual.nome}{proprio && data ? ` · ${data}` : ""}</> : "ainda trancado"}
        </p>
        {proprio ? <p className="mx-auto mt-1 min-h-[21px] max-w-[320px] text-[14px] leading-normal text-ameixa">
          {prox ? (prox.falta ? <><b className="font-semibold text-bordo">{prox.falta}</b> para {atual.ganhos ? "o próximo" : "ganhar"}</> : <>como ganhar: {prox.como}</>) : "você ganhou todos deste ✦"}
        </p> : null}
      </div>
      <div className="mt-3 flex justify-center gap-2 px-5">
        <button type="button" onClick={() => abrir(atual.id)} className="min-h-11 rounded-full bg-papel px-5 text-[13px] font-semibold text-ameixa">ver detalhes</button>
        {compartilhar && atual.ganhos ? (
          <button type="button" disabled={enviando} onClick={() => { setEnviando(true); void compartilhar(atual).finally(() => setEnviando(false)); }} className="min-h-11 rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme disabled:opacity-60">{enviando ? "preparando…" : "compartilhar"}</button>
        ) : null}
      </div>
    </div>
  );
}

export function Mural({ grupos, abrir, compartilhar, proprio, dono }: { grupos: GrupoMural[]; abrir: (id: string) => void; compartilhar?: (c: Serie) => Promise<void>; proprio: boolean; dono: string | null }) {
  const [escolhido, setEscolhido] = useState("");
  const topo = useRef<HTMLDivElement>(null);
  const todos = grupos.flatMap((g) => g.itens);
  const novas = useNovas(todos, proprio ? dono : null);
  // na vitrine: do mais novo ao mais antigo, e depois os que faltam
  const lista = [...todos.filter((c) => c.ganhos).sort((a, b) => ganhoEm(b).localeCompare(ganhoEm(a))), ...todos.filter((c) => !c.ganhos)];
  const atual = lista.find((c) => c.id === escolhido) ?? lista[0];
  if (!atual) return null;
  const ordenados = [...grupos].sort((a, b) => ORDEM.indexOf(a.categoria) - ORDEM.indexOf(b.categoria));
  function levar(id: string) {
    setEscolhido(id);
    // as fileiras de baixo ficam longe da vitrine: volta até ela para o selo aparecer
    if (topo.current && topo.current.getBoundingClientRect().top < 0) topo.current.scrollIntoView({ behavior: semMovimento() ? "instant" : "smooth", block: "start" });
  }
  return (
    <div>
      <div ref={topo} className="scroll-mt-[max(12px,env(safe-area-inset-top))]">
        <Vitrine lista={lista} atual={atual} escolher={setEscolhido} abrir={abrir} compartilhar={compartilhar} proprio={proprio} />
      </div>
      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        {ordenados.map((g) => {
          const [artigo, nome] = TEMAS[g.categoria] ?? ["", g.categoria.toLowerCase()];
          const ganhos = g.itens.filter((c) => c.ganhos);
          const prox = proprio ? proximoDo(g.itens) : undefined;
          return (
            <section key={g.categoria} aria-label={nome} className={`${css.cartao} min-w-0 rounded-[24px] pt-4 pb-3`}>
              <div className="flex items-baseline justify-between gap-3 px-[18px]">
                <h3 className="text-[18px] font-medium tracking-[-.02em] text-bordo">{proprio && artigo ? `${artigo} ` : ""}<em className="font-accent">{nome}</em></h3>
                <span className="flex-none text-[12.5px] font-semibold text-bordo tabular-nums">{proprio && g.categoria !== "Entre segredos" ? `${ganhos.length} de ${g.itens.length}` : ganhos.length}</span>
              </div>
              <ul className={css.fileira}>
                {[...ganhos, ...g.itens.filter((c) => !c.ganhos)].map((c) => {
                  const nova = novas.has(nivelDe(c));
                  return (
                    <li key={c.id} className="relative w-[72px] flex-none">
                      <button type="button" aria-pressed={c.id === atual.id} onClick={() => levar(c.id)} aria-label={`${c.titulo}: ${c.ganhos ? `${c.ganhos}${proprio ? ` de ${c.niveis.length}` : ""} ${c.ganhos === 1 ? "selo" : "selos"}${nova ? ", nova" : ""}` : "ainda falta"}`} className={`${css.selinho} block w-full`}>
                        <Figurinha id={c.id} vaga={!c.ganhos} className="mx-auto w-[60px]" />
                        <span data-nome className={`mt-1.5 line-clamp-2 block text-center text-[11px] leading-[1.2] ${c.ganhos ? "text-ameixa" : "text-cinza"}`}>{c.titulo}</span>
                      </button>
                      {nova ? <span aria-hidden className="pointer-events-none absolute -top-2 right-0 rounded-full bg-[#75132C] px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white">nova</span> : null}
                    </li>
                  );
                })}
              </ul>
              {proprio ? (
                <div className="mx-[18px] border-t border-linha pt-1">
                  {prox ? (
                    <button type="button" onClick={() => levar(prox.id)} className="flex min-h-11 w-full items-center gap-2.5 text-left text-[13px] leading-snug text-ameixa">
                      <Estrela />
                      <span className="min-w-0 flex-1">{prox.proxima!.falta ? <><b className="font-semibold text-bordo">{prox.proxima!.falta}</b> · {prox.titulo}</> : <><b className="font-semibold text-bordo">{prox.titulo}</b> · {prox.proxima!.como}</>}</span>
                      <span aria-hidden className="text-bordo">›</span>
                    </button>
                  ) : <p className="flex min-h-11 items-center gap-2.5 text-[13px] text-ameixa"><Estrela />tudo completo por aqui</p>}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Estrela() {
  return <svg aria-hidden viewBox="0 0 40 40" className="size-[17px] flex-none fill-[#F5C45E]"><polygon points="20,1 24,12 35,8 30,19 39,25 26,27 28,39 20,31 12,39 14,27 1,25 10,19 5,8 16,12" /></svg>;
}

// ───────── imagens para compartilhar (story, 1080 × 1920) ─────────

const carregar = (src: string) => new Promise<HTMLImageElement>((ok, erro) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = erro;
  im.src = src;
});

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
export async function imagemDoMural(ids: string[], selos: number, fonte: string): Promise<Blob> {
  const { cv, ctx } = await tela();
  const LARGO = 940, TOPO = 430, ALTO = 1240;
  // o menor número de colunas em que todos cabem, com um respiro entre os selos
  let col = Math.min(3, Math.max(1, ids.length));
  while (Math.ceil(ids.length / col) * (LARGO / col) > ALTO) col++;
  const cel = Math.min(LARGO / col, 420);
  const linhas = Math.ceil(ids.length / col);
  const x0 = (W - cel * col) / 2, y0 = TOPO + (ALTO - linhas * cel) / 2;
  const imagens = await Promise.all(ids.map((id) => carregar(arteDoSelo(id, "conquistas", col < 4))));
  const folga = cel * 0.05;
  imagens.forEach((im, i) => ctx.drawImage(im, x0 + (i % col) * cel + folga, y0 + Math.floor(i / col) * cel + folga, cel - folga * 2, cel - folga * 2));
  ctx.fillStyle = "#75132C";
  ctx.font = `400 104px ${fonte}`;
  ctx.fillText("meu mural", W / 2, 260);
  ctx.fillStyle = "#38252C";
  ctx.font = `400 44px ${fonte}`;
  ctx.fillText(`${selos} ${selos === 1 ? "selo" : "selos"} de leitura`, W / 2, 340);
  return assinar(cv, ctx);
}

/** uma conquista (ou até três, em leque), com o nome embaixo */
export async function imagemDosSelos(ids: string[], titulo: string, detalhe: string, fonte: string, fonteTexto: string): Promise<Blob> {
  const { cv, ctx } = await tela();
  const luz = ctx.createRadialGradient(W / 2, 760, 0, W / 2, 760, 760);
  luz.addColorStop(0, "rgba(251,219,145,.95)");
  luz.addColorStop(1, "rgba(251,219,145,0)");
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, W, H);
  const imagens = await Promise.all(ids.slice(0, 3).map((id) => carregar(arteDoSelo(id, "conquistas", true))));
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
