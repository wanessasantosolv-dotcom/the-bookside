import { DESENHOS } from "@/components/entrelinhas/desenhos";
import { CATALOGO, nomeDaCarta, type CartaId, type Forma } from "@/lib/entrelinhas";
import { curadoriaDaCarta, DESAFIO_DA_CARTA, duplaDaCarta, FICHA } from "@/lib/entrelinhas-conteudo";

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

/** Layout do resumo aprovado. Todas as dimensões são em pixels do PNG. */
const MEDIDAS = {
  stories: { p: 82, hero: 245, carta: 365, titulo: 61, frase: 38, resumo: 31, perfil: 890, livros: 1120, desafio: 1480, rodape: 1740 },
  vertical: { p: 72, hero: 155, carta: 295, titulo: 51, frase: 32, resumo: 27, perfil: 665, livros: 850, desafio: 1065, rodape: 1250 },
  quadrado: { p: 58, hero: 115, carta: 240, titulo: 43, frase: 28, resumo: 24, perfil: 505, livros: 645, desafio: 840, rodape: 995 },
} satisfies Record<FormatoPeca, Record<string, number>>;

type Fontes = { revista: string; sans: string };
const TINTA = "#272725", BORDO = "#75132c", SUAVE = "#625d54";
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

/** Reduz a fonte apenas se necessário, sem cortar palavras ou linhas. */
function texto(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, tamanho: number, fonte: string, cor = TINTA, peso = 500, italico = false, limite = 2, passo = 1.2) {
  let ll: string[];
  do {
    ctx.font = `${italico ? "italic " : ""}${peso} ${tamanho}px ${fonte}`;
    ll = linhas(ctx, t, w);
    if (ll.length <= limite && ll.every(l => ctx.measureText(l).width <= w)) break;
    tamanho--;
  } while (tamanho > 15);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = cor;
  ll.forEach((l, i) => ctx.fillText(l, x, y + i * tamanho * passo, w));
  return y + ll.length * tamanho * passo;
}

function linha(ctx: CanvasRenderingContext2D, y: number, p: number) {
  ctx.beginPath();
  ctx.moveTo(p, y);
  ctx.lineTo(1080 - p, y);
  ctx.strokeStyle = "#b9afa2";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function estrelaDaMarca(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  // a mesma geometria de sete pontas das cartas
  ctx.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 7;
    const rr = i % 2 ? r * .5 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = BORDO;
  ctx.fill();
}

/** Desenho puro usado tanto na prévia quanto na imagem compartilhada. */
export function desenharPeca(ctx: CanvasRenderingContext2D, carta: CartaId, formato: FormatoPeca, forma: Forma | null | undefined, dupla: CartaId, arte: CanvasImageSource, marca: HTMLImageElement, fontes: Fontes) {
  const c = CATALOGO[carta], d = DESENHOS[carta], z = MEDIDAS[formato];
  const [W, H] = TAMANHOS[formato], s = formato === "stories", q = formato === "quadrado", p = z.p, inner = W - 2 * p;
  const { sans, revista } = fontes;
  const t = (...args: Parameters<typeof texto> extends [CanvasRenderingContext2D, ...infer R] ? R : never) => texto(ctx, ...args);
  ctx.fillStyle = "#f4f3ef";
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = .10; ctx.fillStyle = d.g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;

  const top = s ? 145 : q ? 55 : 83;
  estrelaDaMarca(ctx, p + 15, top - 10, 15);
  t("nas entrelinhas", p + 42, top, inner - 42, s ? 39 : q ? 30 : 34, revista, BORDO, 500, true, 1);
  linha(ctx, top + (s ? 48 : 29), p);

  const aw = z.carta, ah = aw * 1.5, y = z.hero, nome = nomeDaCarta(carta, forma);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(arte, p, y, aw, ah);
  const f = aw * .075;
  ctx.font = `600 ${f}px ${sans}`;
  const nomeLinhas = linhas(ctx, nome, aw * .71);
  ctx.fillStyle = d.n ?? d.k;
  ctx.textAlign = "left";
  nomeLinhas.forEach((l, i) => ctx.fillText(l, p + aw * .075, y + ah - aw * .075 - (nomeLinhas.length - 1 - i) * f * 1.12));
  ctx.font = `500 ${f * .67}px ${sans}`;
  ctx.textAlign = "right"; ctx.fillText(c.numero, p + aw * .925, y + ah - aw * .075); ctx.textAlign = "left";
  const tx = p + aw + (s ? 45 : 35), tw = W - p - tx;
  let ty = y + (s ? 37 : 25);
  ty = t("minha carta literária", tx, ty, tw, s ? 25 : q ? 19 : 22, sans, SUAVE, 600, false, 1) + 10;
  ty = t(nome, tx, ty + z.titulo * .72, tw, z.titulo, revista, BORDO, 500, false, 3, 1.06) + 5;
  ty = t(c.assinatura, tx, ty + 10, tw, z.frase, revista, BORDO, 400, true, 3, 1.19) + 10;
  const resumo = c.descricao[0].split(/(?<=[.!?])\s+/)[0];
  // O texto fica na altura do herói, mesmo com títulos de cartas longos.
  const espaco = z.perfil - 42 - ty;
  const tamanhoResumo = Math.max(16, Math.min(z.resumo, Math.floor(espaco / (s ? 5 : 4) / 1.37)));
  t(resumo, tx, ty + 8, tw, tamanhoResumo, sans, TINTA, 500, false, s ? 5 : 4, 1.37);

  linha(ctx, z.perfil - 32, p);
  const fs = s ? 31 : q ? 23 : 25, col = (inner - 35) / 2, rx = p + col + 35;
  t("gênero de cabeceira", p, z.perfil, col, fs - 5, sans, SUAVE, 600, false, 1);
  t(FICHA[carta][1], p, z.perfil + (s ? 48 : 35), col, fs + 5, revista, BORDO, 500, false, 2, 1.12);
  t("minha dupla literária", rx, z.perfil, col, fs - 5, sans, SUAVE, 600, false, 1);
  t(nomeDaCarta(dupla, forma), rx, z.perfil + (s ? 48 : 35), col, fs + 5, revista, BORDO, 500, false, 2, 1.12);
  if (s) t(c.tracos.slice(0, 3).join(" · "), p, z.perfil + 145, inner, 27, sans, SUAVE, 500, false, 2);

  linha(ctx, z.livros - 38, p);
  t("livros que combinam comigo", p, z.livros, inner, s ? 42 : q ? 30 : 34, revista, BORDO, 500, false, 1);
  // Uma linha por livro para não invadir a área do desafio no quadrado.
  const inicio = z.livros + (s ? 65 : q ? 44 : 50);
  const intervalo = s ? 62 : q ? 38 : 41;
  curadoriaDaCarta(carta).forEach((b, i) => {
    const by = inicio + i * intervalo;
    estrelaDaMarca(ctx, p + 8, by - 9, s ? 11 : 8);
    t(`${b.titulo} · ${b.autor}`, p + 30, by, inner - 30, s ? 30 : q ? 23 : 26, sans, TINTA, 500, false, 1);
  });

  linha(ctx, z.desafio - 32, p);
  const desafio = DESAFIO_DA_CARTA[carta];
  t("meu desafio de leitura", p, z.desafio, inner, s ? 40 : q ? 28 : 33, revista, BORDO, 500, false, 1);
  const cy = t(desafio.titulo, p, z.desafio + (s ? 62 : q ? 42 : 50), inner, s ? 34 : q ? 25 : 28, sans, TINTA, 650, false, 1, 1.1);
  t(desafio.texto, p, cy + (s ? 10 : 5), inner, s ? 29 : q ? 21 : 24, sans, SUAVE, 500, false, 2, 1.25);
  linha(ctx, z.rodape - 42, p);
  const lw = s ? 220 : q ? 165 : 175;
  ctx.drawImage(marca, p, z.rodape, lw, lw * marca.height / marca.width);
  ctx.font = `600 ${s ? 28 : q ? 19 : 22}px ${sans}`;
  ctx.fillStyle = BORDO; ctx.textAlign = "right";
  ctx.fillText("descubra a sua carta", W - p, z.rodape + (s ? 39 : 30));
  ctx.textAlign = "left";
}

/** Resumo sem nome, @, respostas ou estatísticas privadas. */
export async function gerarPeca(carta: CartaId, formato: FormatoPeca, forma?: Forma | null, dupla = duplaDaCarta(carta)): Promise<Blob> {
  const [W, H] = TAMANHOS[formato];
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("sem canvas");
  const revista = familia("font-revista", "Georgia, serif");
  const sans = familia("font-sans", "system-ui, sans-serif");
  await document.fonts?.ready;
  await Promise.all([document.fonts.load(`500 30px ${sans}`), document.fonts.load(`500 40px ${revista}`), document.fonts.load(`italic 400 34px ${revista}`)]);
  const [arte, marca] = await Promise.all([carregar(cartaEmSvg(carta)), carregar("/brand/wordmark-bordo.png")]);
  desenharPeca(ctx, carta, formato, forma, dupla, arte, marca, { revista, sans });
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

export async function compartilharCarta(carta: CartaId, formato: FormatoPeca, forma?: Forma | null, dupla = duplaDaCarta(carta)) {
  return compartilharArquivo(arquivoDaCarta(await gerarPeca(carta, formato, forma, dupla), carta, formato), carta, forma);
}
