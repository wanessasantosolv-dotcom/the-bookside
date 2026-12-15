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

/** Ficha de coleção 3B. Dimensões em pixels do PNG. */
const MEDIDAS = {
  stories: { p: 74, top: 70, hero: 170, heroH: 580, carta: 320, titulo: 75, frase: 39, resumo: 35, resumoY: 790, perfil: 938, perfilH: 140, livros: 1130, capa: 154, desafio: 1502, desafioH: 190, rodape: 1785 },
  vertical: { p: 66, top: 42, hero: 120, heroH: 420, carta: 238, titulo: 61, frase: 32, resumo: 29, resumoY: 565, perfil: 670, perfilH: 105, livros: 818, capa: 85, desafio: 1055, desafioH: 142, rodape: 1250 },
  quadrado: { p: 56, top: 32, hero: 96, heroH: 305, carta: 177, titulo: 50, frase: 27, resumo: 25, resumoY: 420, perfil: 495, perfilH: 86, livros: 610, capa: 70, desafio: 818, desafioH: 125, rodape: 995 },
} satisfies Record<FormatoPeca, Record<string, number>>;

type Fontes = { sans: string };
const TINTA = "#272725", BORDO = "#75132c", SUAVE = "#51534d";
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

/** Converte a cor de cada carta em um acento suave, sempre sobre papel claro. */
function tom(cor: string) {
  const base = [244, 243, 239];
  const rgb = cor.match(/[0-9a-f]{2}/gi);
  if (!rgb || rgb.length !== 3) return "#e9e9e2";
  return "#" + rgb.map((v, i) => Math.round(parseInt(v, 16) * .30 + base[i] * .70).toString(16).padStart(2, "0")).join("");
}

function capaNaPeca(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null | undefined, x: number, y: number, w: number, h: number, cor: string) {
  ctx.fillStyle = cor;
  ctx.fillRect(x, y, w, h);
  if (img) {
    const escala = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const iw = img.naturalWidth * escala, ih = img.naturalHeight * escala;
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  } else {
    // Lombada neutra: não inventa arte nem impede o compartilhamento sem rede.
    ctx.fillStyle = "#a29b90"; ctx.fillRect(x + 6, y, 3, h);
  }
}

/** Desenho puro usado tanto na prévia quanto na imagem compartilhada. */
export function desenharPeca(ctx: CanvasRenderingContext2D, carta: CartaId, formato: FormatoPeca, forma: Forma | null | undefined, dupla: CartaId, arte: CanvasImageSource, marca: HTMLImageElement, fontes: Fontes, capas: readonly (HTMLImageElement | null)[] = []) {
  const c = CATALOGO[carta], d = DESENHOS[carta], z = MEDIDAS[formato];
  const [W, H] = TAMANHOS[formato], s = formato === "stories", q = formato === "quadrado", p = z.p, inner = W - 2 * p;
  const { sans } = fontes;
  const t = (...args: Parameters<typeof texto> extends [CanvasRenderingContext2D, ...infer R] ? R : never) => texto(ctx, ...args);
  const larguraLogo = s ? 230 : q ? 164 : 190;
  ctx.fillStyle = "#f4f3ef"; ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(marca, p, z.top, larguraLogo, larguraLogo * marca.height / marca.width);
  ctx.font = `600 ${s ? 28 : q ? 22 : 24}px ${sans}`;
  ctx.fillStyle = BORDO; ctx.textBaseline = "alphabetic"; ctx.textAlign = "right";
  ctx.fillText("nas entrelinhas", W - p, z.top + (s ? 38 : q ? 28 : 31)); ctx.textAlign = "left";

  const inset = s ? 40 : q ? 15 : 28, aw = z.carta, ah = aw * 1.5, x = p + inset, y = z.hero + (z.heroH - ah) / 2;
  ctx.fillStyle = tom(d.g); ctx.fillRect(p, z.hero, inner, z.heroH);
  ctx.drawImage(arte, x, y, aw, ah);
  const nome = nomeDaCarta(carta, forma);
  const f = aw * .075;
  ctx.font = `600 ${f}px ${sans}`;
  const nomeLinhas = linhas(ctx, nome, aw * .71);
  ctx.fillStyle = d.n ?? d.k; ctx.textAlign = "left";
  nomeLinhas.forEach((l, i) => ctx.fillText(l, x + aw * .075, y + ah - aw * .075 - (nomeLinhas.length - 1 - i) * f * 1.12));
  ctx.font = `500 ${f * .67}px ${sans}`;
  ctx.textAlign = "right"; ctx.fillText(c.numero, x + aw * .925, y + ah - aw * .075); ctx.textAlign = "left";

  const tx = x + aw + inset, tw = W - p - inset - tx;
  let ty = z.hero + (s ? 110 : q ? 51 : 75);
  t("MINHA CARTA LITERÁRIA", tx, ty, tw, s ? 24 : q ? 18 : 21, sans, SUAVE, 600, false, 1);
  ty = t(nome.toLocaleLowerCase("pt-BR"), tx, ty + (s ? 86 : q ? 56 : 68), tw, z.titulo, sans, BORDO, 500, false, 3, 1.05);
  const maxFrase = Math.max(18, Math.min(z.frase, Math.floor((z.hero + z.heroH - inset - ty) / 3.2)));
  t(`“${c.assinatura}”`, tx, ty + 7, tw, maxFrase, sans, BORDO, 500, false, 3, 1.2);

  const resumo = c.descricao[0].split(/(?<=[.!?])\s+/)[0];
  t(resumo, p, z.resumoY + z.resumo, inner, z.resumo, sans, TINTA, 500, false, s ? 3 : 2, 1.35);

  ctx.fillStyle = "#fffefa"; ctx.fillRect(p, z.perfil, inner, z.perfilH);
  const col = (inner - inset * 3) / 2, rx = p + inset * 2 + col;
  const label = s ? 24 : q ? 17 : 20, valor = s ? 33 : q ? 23 : 27;
  const labelY = z.perfil + (s ? 42 : q ? 28 : 34);
  t("GÊNERO DE CABECEIRA", p + inset, labelY, col, label, sans, SUAVE, 600, false, 1);
  t(FICHA[carta][1], p + inset, labelY + (s ? 46 : q ? 27 : 35), col, valor, sans, TINTA, 500, false, 2, 1.14);
  t("MINHA DUPLA LITERÁRIA", rx, labelY, col, label, sans, SUAVE, 600, false, 1);
  t(nomeDaCarta(dupla, forma), rx, labelY + (s ? 46 : q ? 27 : 35), col, valor, sans, TINTA, 500, false, 2, 1.14);

  const head = s ? 46 : q ? 31 : 37;
  t("livros que combinam comigo", p, z.livros, inner, head, sans, BORDO, 600, false, 1);
  const gap = s ? 28 : 22, cw = (inner - gap * 2) / 3;
  const cy = z.livros + (s ? 26 : q ? 18 : 22), ch = z.capa * 1.5;
  curadoriaDaCarta(carta).forEach((livro, i) => {
    const bx = p + i * (cw + gap);
    capaNaPeca(ctx, capas[i], bx, cy, z.capa, ch, ["#e3c2b6", "#d9ddcc", "#ccd5e4"][i]);
    const fontLivro = s ? 28 : q ? 19 : 22;
    if (!capas[i]) t(livro.titulo, bx + 10, cy + ch * .40, z.capa - 20, s ? 22 : q ? 15 : 18, sans, TINTA, 600, false, 3, 1.1);
    const fimTitulo = t(livro.titulo, bx, cy + ch + (s ? 34 : q ? 25 : 28), cw, fontLivro, sans, TINTA, 600, false, 2, 1.15);
    t(livro.autor, bx, fimTitulo + 1, cw, s ? 24 : q ? 17 : 19, sans, SUAVE, 500, false, 1);
  });

  ctx.fillStyle = "#f1dfa0"; ctx.fillRect(p, z.desafio, inner, z.desafioH);
  const desafio = DESAFIO_DA_CARTA[carta], dx = p + inset;
  const dy = z.desafio + (s ? 38 : q ? 29 : 33);
  t("meu desafio de leitura", dx, dy, inner - 2 * inset, s ? 24 : q ? 19 : 22, sans, SUAVE, 600, false, 1);
  const fim = t(desafio.titulo, dx, dy + (s ? 47 : q ? 34 : 39), inner - 2 * inset, s ? 40 : q ? 27 : 32, sans, BORDO, 600, false, 1, 1.1);
  t(desafio.texto, dx, fim + 4, inner - 2 * inset, s ? 29 : q ? 21 : 24, sans, TINTA, 500, false, 2, 1.18);

  ctx.fillStyle = "#c6c7bd"; ctx.fillRect(p, z.rodape - 26, inner, 2);
  ctx.drawImage(marca, p, z.rodape, larguraLogo, larguraLogo * marca.height / marca.width);
  ctx.font = `600 ${s ? 28 : q ? 20 : 23}px ${sans}`; ctx.fillStyle = BORDO; ctx.textAlign = "right";
  ctx.fillText("descubra a sua carta", W - p, z.rodape + (s ? 38 : q ? 28 : 31));
  ctx.textAlign = "left";
}

const capasDaPeca = new Map<string, Promise<HTMLImageElement | null>>();
function capaDaIndicacao(titulo: string, autor: string): Promise<HTMLImageElement | null> {
  const chave = `${titulo}|${autor}`;
  const guardada = capasDaPeca.get(chave);
  if (guardada) return guardada;
  const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const buscar = async () => {
    const { buscarLivros, opcoesDeCapa } = await import("@/lib/catalogo");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    const livros = await buscarLivros(`${titulo} ${autor}`, ctrl.signal).catch(() => []);
    clearTimeout(timer);
    const sobrenome = norm(autor).split(" ").pop() ?? "";
    const urls = livros.filter(l => norm(l.titulo) === norm(titulo) && norm(l.autor).includes(sobrenome)).map(l => l.capa).filter((url): url is string => !!url);
    const testar = async (lista: string[]) => {
      for (const url of [...new Set(lista)].slice(0, 2)) {
        const im = await carregar(`/api/imagem?url=${encodeURIComponent(url)}`).catch(() => null);
        if (im && im.naturalWidth >= 40 && im.naturalHeight >= 40 && im.naturalHeight / im.naturalWidth >= 1.15 && im.naturalHeight / im.naturalWidth <= 2.05) return im;
      }
      return null;
    };
    return (await testar(urls)) ?? testar(await opcoesDeCapa(titulo, autor).catch(() => []));
  };
  let limite: ReturnType<typeof setTimeout> | undefined;
  const promessa = Promise.race([buscar().catch(() => null), new Promise<null>(ok => { limite = setTimeout(() => ok(null), 8000); })]).then(im => {
    if (limite !== undefined) clearTimeout(limite);
    if (!im) capasDaPeca.delete(chave);
    return im;
  });
  capasDaPeca.set(chave, promessa);
  return promessa;
}

/** Resumo sem nome, @, respostas ou estatísticas privadas. */
export async function gerarPeca(carta: CartaId, formato: FormatoPeca, forma?: Forma | null, dupla = duplaDaCarta(carta)): Promise<Blob> {
  const [W, H] = TAMANHOS[formato];
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("sem canvas");
  const sans = familia("font-sans", "system-ui, sans-serif");
  await document.fonts?.ready;
  await Promise.all([document.fonts.load(`500 40px ${sans}`), document.fonts.load(`600 34px ${sans}`)]);
  const [arte, marca, capas] = await Promise.all([carregar(cartaEmSvg(carta)), carregar("/brand/wordmark-bordo.png"), Promise.all(curadoriaDaCarta(carta).map(b => capaDaIndicacao(b.titulo, b.autor)))]);
  desenharPeca(ctx, carta, formato, forma, dupla, arte, marca, { sans }, capas);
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
