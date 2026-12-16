import { DESENHOS } from "@/components/entrelinhas/desenhos";
import { CATALOGO, nomeDaCarta, type CartaId, type Forma } from "@/lib/entrelinhas";
import { partesDoGrifo } from "@/lib/entrelinhas-conteudo";

export type FormatoPeca = "stories" | "quadrado" | "vertical";
const TAMANHOS: Record<FormatoPeca, [number, number]> = { stories: [1080, 1920], quadrado: [1080, 1080], vertical: [1080, 1350] };

function carregar(src: string) {
  return new Promise<HTMLImageElement>((ok, erro) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = erro;
    im.src = src;
  });
}

/** a carta parada, em SVG (o nome entra depois, com a fonte do app) */
function cartaEmSvg(carta: CartaId) {
  const d = DESENHOS[carta];
  const cores = d.forte ? ["#e8a33c", "#f08fa9", "#6f88dc"] : ["#f3d571", "#fff3c4", "#f58fae", "#8fa8f5"];
  const brilho = `<rect width="300" height="450" fill="url(#b)" mask="url(#f)"/>`;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 300 450"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1">${cores.map((c, i) => `<stop offset="${i / (cores.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient><mask id="f" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="450"><g fill="#fff">${d.f}</g></mask><clipPath id="c"><rect width="300" height="450" rx="25"/></clipPath></defs><g clip-path="url(#c)"><rect width="300" height="450" fill="${d.g}"/>${d.m}${d.atras ? brilho : ""}${d.t}${d.atras ? "" : brilho}</g></svg>`,
  )}`;
}

/** a família real das fontes do app (o next/font dá nomes próprios) */
function familia(classe: string, reserva: string) {
  const el = document.createElement("span");
  el.className = classe;
  el.style.position = "absolute";
  el.style.visibility = "hidden";
  document.body.appendChild(el);
  const f = getComputedStyle(el).fontFamily || reserva;
  el.remove();
  return f;
}

type Fontes = { sans: string; revista: string };
const TINTA = "#711427", SUAVE = "#76565A", CREME = "#F7F4ED";

function linhas(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const arr: string[] = [];
  let linha = "";
  for (const palavra of texto.split(/\s+/)) {
    const junto = linha ? `${linha} ${palavra}` : palavra;
    if (linha && ctx.measureText(junto).width > largura) { arr.push(linha); linha = palavra; }
    else linha = junto;
  }
  if (linha) arr.push(linha);
  return arr;
}

type Estilo = { cor?: string; peso?: number; italico?: boolean; limite?: number; passo?: number; alinhar?: CanvasTextAlign };

/** Escreve em até `limite` linhas, diminuindo a fonte só se precisar. Devolve a linha de base da última linha. */
function texto(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, tamanho: number, fonte: string, { cor = TINTA, peso = 500, italico = false, limite = 2, passo = 1.2, alinhar = "center" }: Estilo = {}) {
  let ll: string[];
  do {
    ctx.font = `${italico ? "italic " : ""}${peso} ${tamanho}px ${fonte}`;
    ll = linhas(ctx, t, w);
    if (ll.length <= limite && ll.every(l => ctx.measureText(l).width <= w)) break;
    tamanho--;
  } while (tamanho > 15);
  ctx.textAlign = alinhar;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = cor;
  const ax = alinhar === "center" ? x + w / 2 : x;
  ll.forEach((l, i) => ctx.fillText(l, ax, y + i * tamanho * passo));
  ctx.textAlign = "left";
  return y + (ll.length - 1) * tamanho * passo;
}

/** mistura a cor da carta com o creme do app */
function misturar(cor: string, quanto: number) {
  const base = [247, 244, 237];
  const rgb = cor.match(/[0-9a-f]{2}/gi);
  if (!rgb || rgb.length !== 3) return CREME;
  return "#" + rgb.map((v, i) => Math.round(parseInt(v, 16) * quanto + base[i] * (1 - quanto)).toString(16).padStart(2, "0")).join("");
}

/** os raios atrás da carta, como na revelação */
function raios(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  const g = ctx.createRadialGradient(0, 0, r * .1, 0, 0, r);
  g.addColorStop(0, "rgba(255,253,246,.62)");
  g.addColorStop(1, "rgba(255,253,246,0)");
  ctx.fillStyle = g;
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r, -r * .07); ctx.lineTo(r, r * .07); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** a carta inclinada, com sombra e o nome no pé */
function cartaNaPeca(ctx: CanvasRenderingContext2D, arte: CanvasImageSource, carta: CartaId, forma: Forma | null | undefined, x: number, y: number, aw: number, sans: string, giro = -2.5) {
  const d = DESENHOS[carta], ah = aw * 1.5;
  ctx.save();
  ctx.translate(x + aw / 2, y + ah / 2); ctx.rotate(giro * Math.PI / 180); ctx.translate(-aw / 2, -ah / 2);
  ctx.shadowColor = "rgba(43,20,32,.32)"; ctx.shadowBlur = aw * .14; ctx.shadowOffsetY = aw * .06;
  ctx.fillStyle = d.g; ctx.beginPath(); ctx.roundRect(0, 0, aw, ah, aw * .083); ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.drawImage(arte, 0, 0, aw, ah);
  const f = aw * .075;
  ctx.font = `600 ${f}px ${sans}`;
  const nome = linhas(ctx, nomeDaCarta(carta, forma), aw * .71);
  ctx.fillStyle = d.n ?? d.k; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  nome.forEach((l, i) => ctx.fillText(l, aw * .075, ah - aw * .075 - (nome.length - 1 - i) * f * 1.12));
  ctx.font = `500 ${f * .67}px ${sans}`;
  ctx.textAlign = "right"; ctx.fillText(CATALOGO[carta].numero, aw * .925, ah - aw * .075); ctx.textAlign = "left";
  ctx.restore();
}

const MARCA = ["#efc9d1", "#efe1ab", "#dce3bf", "#dce3f5"];

/** o textinho da carta, centralizado, com os trechos grifados de marca-texto como no app */
function paragrafo(ctx: CanvasRenderingContext2D, carta: CartaId, x: number, y: number, w: number, tamanho: number, fonte: string, maxY: number) {
  // pontuação logo depois de um grifo gruda na palavra anterior, sem espaço
  const partes = partesDoGrifo(carta);
  const palavras = partes.flatMap((p, i) => {
    const m = p.grifo ? MARCA[Math.floor(i / 2) % 4] : null;
    const colado = i > 0 && !/\s$/.test(partes[i - 1].texto);
    return p.texto.split(/(\s+)/).filter(Boolean).map((t, j) => ({ t, m, junto: j === 0 && colado && !/^\s/.test(t) }));
  }).reduce<{ t: string; m: string | null; junto: boolean }[]>((acc, p) => {
    if (/^\s+$/.test(p.t)) return acc;
    acc.push(p);
    return acc;
  }, []);
  const largura = (l: typeof palavras, esp: number) => l.reduce((soma, p, j) => soma + ctx.measureText(p.t).width + (j && !p.junto ? esp : 0), 0);
  let ll: (typeof palavras)[] = [];
  let passo = 0;
  do {
    passo = tamanho * 1.5;
    ctx.font = `500 ${tamanho}px ${fonte}`;
    const esp = ctx.measureText(" ").width;
    ll = [];
    let linha: typeof palavras = [];
    for (const p of palavras) {
      if (linha.length && !p.junto && largura([...linha, p], esp) > w) { ll.push(linha); linha = [{ ...p, junto: false }]; }
      else linha.push(linha.length ? p : { ...p, junto: false });
    }
    if (linha.length) ll.push(linha);
    if (y + (ll.length - 1) * passo <= maxY) break;
    tamanho--;
  } while (tamanho > 16);
  const esp = ctx.measureText(" ").width;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ll.forEach((linha, i) => {
    const by = y + i * passo;
    const inicio = x + (w - largura(linha, esp)) / 2;
    let lx = inicio;
    const pos = linha.map((p, j) => { if (j && !p.junto) lx += esp; const px = lx; lx += ctx.measureText(p.t).width; return px; });
    linha.forEach((p, j) => {
      if (!p.m) return;
      const fim = pos[j] + ctx.measureText(p.t).width + (linha[j + 1]?.m === p.m && !linha[j + 1].junto ? esp : 0);
      ctx.fillStyle = p.m; ctx.fillRect(pos[j] - 2, by - tamanho * .8, fim - pos[j] + 4, tamanho * 1.05);
    });
    ctx.fillStyle = TINTA;
    linha.forEach((p, j) => ctx.fillText(p.t, pos[j], by));
  });
  return y + (ll.length - 1) * passo;
}

/** Desenho puro usado tanto na prévia quanto na imagem compartilhada. */
export function desenharPeca(ctx: CanvasRenderingContext2D, carta: CartaId, formato: FormatoPeca, forma: Forma | null | undefined, arte: CanvasImageSource, marca: HTMLImageElement, fontes: Fontes) {
  const c = CATALOGO[carta], d = DESENHOS[carta];
  const [W, H] = TAMANHOS[formato];
  const { sans, revista } = fontes;
  const nome = nomeDaCarta(carta, forma);
  ctx.imageSmoothingQuality = "high";

  // fundo: a cor da carta desbotando no creme do app
  const fundo = ctx.createLinearGradient(0, 0, 0, H);
  fundo.addColorStop(0, misturar(d.g, .55));
  fundo.addColorStop(formato === "stories" ? .58 : .7, CREME);
  fundo.addColorStop(1, CREME);
  ctx.fillStyle = fundo; ctx.fillRect(0, 0, W, H);
  const logo = (x: number, y: number, w: number) => ctx.drawImage(marca, x, y, w, w * marca.height / marca.width);

  if (formato === "quadrado") {
    const aw = 390, ah = aw * 1.5, x = 96, y = (H - ah) / 2;
    raios(ctx, x + aw / 2, y + ah / 2, 640);
    cartaNaPeca(ctx, arte, carta, forma, x, y, aw, sans, -3);
    const tx = 560, tw = W - tx - 76;
    let ty = 340;
    texto(ctx, "minha carta literária", tx, ty, tw, 28, sans, { cor: SUAVE, peso: 600, limite: 1, alinhar: "left" });
    ty = texto(ctx, nome, tx, ty + 82, tw, 64, revista, { peso: 600, limite: 3, passo: 1.08, alinhar: "left" });
    texto(ctx, c.assinatura, tx, ty + 72, tw, 36, revista, { italico: true, limite: 4, passo: 1.3, alinhar: "left" });
    logo(tx, H - 196, 196);
    texto(ctx, "descubra a sua carta", tx, H - 104, tw, 26, sans, { peso: 600, limite: 1, alinhar: "left" });
    return;
  }

  const story = formato === "stories";
  const aw = story ? 430 : 320, x = (W - aw) / 2, y = story ? 210 : 104;
  const lw = story ? 200 : 160;
  raios(ctx, W / 2, y + aw * .75, story ? 820 : 600);
  logo((W - lw) / 2, story ? 96 : 40, lw);
  cartaNaPeca(ctx, arte, carta, forma, x, y, aw, sans);

  const lado = story ? 96 : 110, tw = W - 2 * lado;
  let ty = y + aw * 1.5 + (story ? 100 : 76);
  texto(ctx, "minha carta literária", lado, ty, tw, story ? 30 : 24, sans, { cor: SUAVE, peso: 600, limite: 1 });
  ty = texto(ctx, nome, lado, ty + (story ? 88 : 66), tw, story ? 80 : 58, revista, { peso: 600, limite: 1 });
  ty = texto(ctx, c.assinatura, lado, ty + (story ? 72 : 54), tw, story ? 42 : 32, revista, { italico: true, limite: 2, passo: 1.28 });
  paragrafo(ctx, carta, lado, ty + (story ? 84 : 62), tw, story ? 33 : 27, sans, H - (story ? 190 : 140));
  texto(ctx, "descubra a sua carta no bookside", 0, H - (story ? 74 : 62), W, story ? 30 : 26, sans, { peso: 600, limite: 1 });
}

/** Resumo sem nome, @, respostas ou estatísticas privadas. */
export async function gerarPeca(carta: CartaId, formato: FormatoPeca, forma?: Forma | null): Promise<Blob> {
  const [W, H] = TAMANHOS[formato];
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("sem canvas");
  const sans = familia("font-sans", "system-ui, sans-serif");
  const revista = familia("font-revista", "Georgia, serif");
  await document.fonts?.ready;
  // se uma fonte não carregar, a peça sai com a reserva em vez de falhar
  await Promise.all([`500 40px ${sans}`, `600 34px ${sans}`, `600 80px ${revista}`, `italic 400 44px ${revista}`].map((f) => document.fonts.load(f).catch(() => [])));
  const [arte, marca] = await Promise.all([carregar(cartaEmSvg(carta)), carregar("/brand/wordmark-bordo.png")]);
  desenharPeca(ctx, carta, formato, forma, arte, marca, { sans, revista });
  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error("sem imagem"))), "image/png"));
}

export function arquivoDaCarta(blob: Blob, carta: CartaId, formato: FormatoPeca) {
  return new File([blob], `nas-entrelinhas-${CATALOGO[carta].slug}-${formato}.png`, { type: "image/png" });
}

export function salvarArquivo(arquivo: File) {
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement("a"); a.href = url; a.download = arquivo.name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** O arquivo já está pronto, para preservar o gesto do usuário no Safari. */
export async function compartilharArquivo(arquivo: File, carta: CartaId, forma?: Forma | null): Promise<"compartilhado" | "baixado" | "cancelado"> {
  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: nomeDaCarta(carta, forma), text: `${nomeDaCarta(carta, forma)} · nas entrelinhas.` });
      return "compartilhado";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelado";
    }
  }
  salvarArquivo(arquivo);
  return "baixado";
}

export async function compartilharCarta(carta: CartaId, formato: FormatoPeca, forma?: Forma | null) {
  return compartilharArquivo(arquivoDaCarta(await gerarPeca(carta, formato, forma), carta, formato), carta, forma);
}
