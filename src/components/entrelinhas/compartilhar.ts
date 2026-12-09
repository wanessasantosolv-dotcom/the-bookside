import { DESENHOS, tomDoFundo } from "@/components/entrelinhas/desenhos";
import { CATALOGO, nomeDaCarta, type CartaId, type Forma } from "@/lib/entrelinhas";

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

/**
 * A carta como peça colecionável: o desenho, o nome,
 * assinatura e a marca. Nada pessoal (sem nome, @ ou respostas).
 */
export async function gerarPeca(carta: CartaId, formato: FormatoPeca, forma?: Forma | null): Promise<Blob> {
  const c = CATALOGO[carta];
  const nomeCarta = nomeDaCarta(carta, forma);
  const [W, H] = TAMANHOS[formato];
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;
  await document.fonts?.ready;
  const revista = familia("font-revista", "Georgia, serif");
  const sans = familia("font-sans", "system-ui, sans-serif");
  const [arte, marca] = await Promise.all([carregar(cartaEmSvg(carta)), carregar("/brand/wordmark-bordo.png")]);

  // o fundo claro do app com um toque da cor da carta
  ctx.fillStyle = "#f4f3ef";
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = tomDoFundo(carta);
  ctx.fillStyle = DESENHOS[carta].g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;

  const alturaCarta = formato === "stories" ? 1150 : formato === "vertical" ? 850 : 680;
  const larguraCarta = (alturaCarta * 2) / 3;
  const topoTexto = formato === "stories" ? 210 : formato === "vertical" ? 120 : 92;

  ctx.textAlign = "center";
  ctx.fillStyle = "#272725";
  ctx.font = `500 ${formato === "quadrado" ? 42 : 54}px ${sans}`;
  ctx.letterSpacing = "-1.5px";
  ctx.fillText("nas entrelinhas", W / 2, topoTexto);

  const x = (W - larguraCarta) / 2;
  const y = topoTexto + (formato === "quadrado" ? 44 : 80);
  ctx.save();
  ctx.shadowColor = "rgba(56,37,44,.28)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(arte, x, y, larguraCarta, alturaCarta);
  ctx.restore();

  // o nome no pé da carta, em uma ou duas linhas, e o número
  const d = DESENHOS[carta];
  const f = larguraCarta * 0.079;
  const borda = larguraCarta * 0.075;
  const pe = y + alturaCarta - larguraCarta * 0.085;
  ctx.textAlign = "left";
  ctx.fillStyle = d.n ?? d.k;
  ctx.font = `500 ${f}px ${sans}`;
  ctx.letterSpacing = `${-f * 0.025}px`;
  const linhas: string[] = [];
  for (const palavra of nomeCarta.split(" ")) {
    const junto = linhas.length ? `${linhas[linhas.length - 1]} ${palavra}` : palavra;
    if (linhas.length && ctx.measureText(junto).width <= larguraCarta * 0.72) linhas[linhas.length - 1] = junto;
    else linhas.push(palavra);
  }
  linhas.forEach((l, i) => ctx.fillText(l, x + borda, pe - (linhas.length - 1 - i) * f * 1.08));
  ctx.textAlign = "right";
  ctx.letterSpacing = "0px";
  ctx.font = `500 ${f * 0.62}px ${sans}`;
  ctx.fillText(c.numero, x + larguraCarta - borda, pe);

  ctx.textAlign = "center";
  ctx.fillStyle = "#75132c";
  const depois = formato === "stories" ? [110, 44] : formato === "vertical" ? [84, 38] : [66, 32];
  ctx.font = `italic 400 ${depois[1]}px ${revista}`;
  ctx.fillText(c.assinatura, W / 2, y + alturaCarta + depois[0], W - 120);

  const lm = formato === "quadrado" ? 150 : 190;
  ctx.drawImage(marca, (W - lm) / 2, H - 72 - (lm * marca.height) / marca.width - 20, lm, (lm * marca.height) / marca.width);

  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error("sem imagem"))), "image/png"));
}

/** compartilha pelo celular (quando dá) ou baixa a imagem */
export async function compartilharCarta(carta: CartaId, formato: FormatoPeca, forma?: Forma | null): Promise<"compartilhado" | "baixado" | "cancelado"> {
  const blob = await gerarPeca(carta, formato, forma);
  const nome = `nas-entrelinhas-${CATALOGO[carta].slug}-${formato}.png`;
  const arquivo = new File([blob], nome, { type: "image/png" });
  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: nomeDaCarta(carta, forma), text: `${nomeDaCarta(carta, forma)} · nas entrelinhas.` });
      return "compartilhado";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelado";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "baixado";
}
