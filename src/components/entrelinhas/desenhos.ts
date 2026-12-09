import type { CartaId } from "@/lib/entrelinhas";

/*
 * As oito cartas em vetor (300 × 450), na paleta do app.
 * m: atrás · t: na frente · f: o que brilha (em branco: vira máscara do brilho).
 * As cores são fixas: a carta não muda com o tema.
 */
type Desenho = {
  /** fundo */ g: string;
  /** tinta */ k: string;
  /** tinta do nome, quando o desenho cobre o pé da carta */ n?: string;
  m: string;
  t: string;
  f: string;
  /** o brilho fica atrás da figura */ atras?: boolean;
  /** fundo claro: o brilho precisa de cores mais fortes */ forte?: boolean;
};

/** a estrela de sete pontas da marca (ou de n pontas) */
export function estrela(x: number, y: number, r: number, q = 0.5, n = 7) {
  let s = "";
  for (let i = 0; i < n * 2; i++) {
    const R = i % 2 ? r * q : r;
    const a = (i * Math.PI) / n - Math.PI / 2;
    s += `${(x + R * Math.cos(a)).toFixed(1)},${(y + R * Math.sin(a)).toFixed(1)} `;
  }
  return `<polygon points="${s}"/>`;
}
const E7 = estrela;
const G = (f: string, s: string) => `<g fill="${f}">${s}</g>`;
const Li = (c: string, w: number, d: string, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
const Ci = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const Re = (x: number, y: number, w: number, h: number, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const livroAberto = (y: number, c: string, p: string) =>
  G(c, `<path d="M42 ${y + 8}Q98 ${y - 14} 150 ${y + 12}Q202 ${y - 14} 258 ${y + 8}V${y + 66}Q202 ${y + 46} 150 ${y + 70}Q98 ${y + 46} 42 ${y + 66}Z"/>`) +
  G(p, `<path d="M54 ${y}Q104 ${y - 20} 150 ${y + 6}V${y + 60}Q104 ${y + 36} 54 ${y + 54}Z"/><path d="M246 ${y}Q196 ${y - 20} 150 ${y + 6}V${y + 60}Q196 ${y + 36} 246 ${y + 54}Z" opacity=".86"/>`);
const deitado = (x: number, y: number, w: number, h: number, c: string, p: string) => G(c, Re(x, y, w, h, 5)) + G(p, Re(x + 16, y, 5, h) + Re(x + 25, y, 2.5, h) + Re(x + w - 21, y, 5, h) + Re(x + w - 27.5, y, 2.5, h));
const fios = [62, 84, 106, 128, 150, 172, 194, 216, 238];
const alturas = [232, 186, 262, 218, 286, 206, 250, 178, 226];
const raios = [...Array(9)].map((_, i) => {
  const a = Math.PI + (i * Math.PI) / 8;
  const p = (r: number) => `${(150 + Math.cos(a) * r).toFixed(1)} ${(150 + Math.sin(a) * r).toFixed(1)}`;
  return `<path d="M${p(50)}L${p(68)}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
});

export const DESENHOS: Record<CartaId, Desenho> = {
  D: {
    g: "#8297d1",
    k: "#1d2750",
    m: fios.map((x) => Li("#f6f0e5", 1.6, `M${x} 112V318`, 'opacity=".75"')).join(""),
    t: livroAberto(298, "#35466c", "#fbf7ee"),
    f: `<path d="M150 52a70 70 0 1 0 64 99a56 56 0 1 1-64-99Z"/>` + fios.map((x, i) => E7(x, alturas[i], i % 3 === 1 ? 11 : 7)).join(""),
  },
  X: {
    forte: true,
    g: "#f1dfa0",
    k: "#4b1623",
    m: `<g transform="rotate(-7 150 200)">${G("#fffaf0", Re(62, 70, 176, 262, 8))}${G("#c9a98a", [98, 120, 142, 164, 186, 208, 230, 252, 274, 296].map((y, i) => Re(84, y, [132, 118, 132, 96, 132, 124, 132, 88, 132, 70][i], 6, 3)).join(""))}</g>`,
    t:
      Li("#75132c", 20, "M208 262L256 326") +
      `<circle cx="160" cy="196" r="78" fill="#fffdf6"/>${G("#d8a8b6", Re(98, 150, 124, 13, 6) + Re(90, 236, 134, 13, 6) + Re(84, 192, 30, 13, 6) + Re(206, 192, 28, 13, 6))}<circle cx="160" cy="196" r="78" fill="none" stroke="#75132c" stroke-width="14"/>`,
    f: E7(160, 198, 36) + E7(62, 60, 9) + E7(250, 92, 7),
  },
  R: {
    forte: true,
    g: "#ecaabb",
    k: "#54102a",
    m: G("#f8dbe2", Ci(150, 222, 124)),
    t: `<path d="M127 78V150A86 86 0 1 0 173 150V78Z" fill="#fff8f4" opacity=".92"/><path d="M66 236Q108 216 150 236T234 236A84 84 0 0 1 66 236Z" fill="#75132c"/>${G("#4b0d1f", Re(117, 62, 66, 20, 8))}${Li("#fff", 7, "M84 208A70 70 0 0 1 108 168", 'opacity=".9"')}${G("#ecaabb", Ci(112, 262, 6) + Ci(188, 274, 8) + Ci(160, 294, 5))}`,
    f: `<path d="M150 250C92 210 112 160 150 186C188 160 208 210 150 250Z"/>` + E7(150, 36, 11) + E7(206, 96, 8) + E7(92, 110, 6),
  },
  S: {
    g: "#404b37",
    k: "#f3f0df",
    m: Li("#b9c36d", 3, "M46 352V176A104 104 0 0 1 254 176V352") + G("#566348", '<path d="M62 352V178A88 88 0 0 1 238 178V352Z"/>'),
    t: deitado(58, 322, 184, 30, "#75132c", "#f6ecd9") + deitado(76, 294, 154, 28, "#d5dd76", "#fffaf0") + deitado(66, 262, 160, 32, "#8297d1", "#f6ecd9") + deitado(92, 238, 122, 24, "#ecaabb", "#fffaf0") + deitado(84, 208, 136, 30, "#c5a36a", "#f6ecd9"),
    f: E7(150, 150, 34) + raios.join(""),
  },
  W: {
    g: "#d5dd76",
    k: "#2f381f",
    n: "#f6f5dc",
    m: G("#9fab52", '<path d="M-20 284L70 176L120 232L196 146L320 280V372H-20Z"/>') + G("#f8f8e2", '<path d="M196 146L170 175L188 184L200 174L216 186L225 177Z"/><path d="M70 176L52 198L68 204L80 196L88 196Z"/>'),
    t:
      G("#59634f", '<path d="M-20 312Q76 250 156 296T320 272V480H-20Z"/>') +
      G("#404b37", '<path d="M-20 356Q110 312 320 352V480H-20Z"/>') +
      Li("#f6f0e5", 5, "M52 346C130 336 86 306 158 304S214 276 232 250", 'stroke-dasharray="1 12"') +
      G("#75132c", '<path d="M232 252C208 222 218 204 232 204S256 222 232 252Z"/>') +
      G("#f6f0e5", Ci(232, 222, 6)),
    f: E7(112, 98, 50, 0.24, 4) + `<g transform="rotate(45 112 98)">${E7(112, 98, 28, 0.36, 4)}</g><circle cx="112" cy="98" r="58" fill="none" stroke="#fff" stroke-width="3"/>`,
  },
  N: {
    atras: true,
    g: "#26305a",
    k: "#f5ead2",
    m: G("#35437a", Ci(150, 170, 128)),
    t:
      deitado(48, 326, 204, 30, "#75132c", "#f6ecd9") +
      deitado(70, 298, 164, 28, "#ecaabb", "#fffaf0") +
      G("#120f1f", `<path d="M150 130C196 138 212 226 202 298H98C88 226 104 138 150 130Z"/><path d="M106 136C100 104 104 84 108 74L134 94Q150 89 166 94L192 74C196 84 200 104 194 136C188 168 112 168 106 136Z"/>`) +
      Li("#120f1f", 17, "M192 288C250 292 252 246 226 240"),
    f: `<path fill-rule="evenodd" d="M150 72a98 98 0 1 0 .1 0Z"/>` + E7(44, 78, 10) + E7(258, 62, 8) + E7(34, 220, 6) + E7(268, 268, 7) + E7(82, 40, 5),
  },
  C: {
    g: "#75132c",
    k: "#fbe4e8",
    m: G("#8f2440", '<path d="M34 356V172A116 116 0 0 1 266 172V356Z"/>'),
    t: `<path d="M92 88H208C208 160 166 180 162 206C166 232 208 252 208 324H92C92 252 134 232 138 206C134 180 92 160 92 88Z" fill="#fbe9e4" opacity=".95"/><path d="M108 134H192C186 164 160 182 156 204H144C140 182 114 164 108 134Z" fill="#d8899d"/>${G("#f1dfa0", Re(74, 66, 152, 24, 9) + Re(74, 322, 152, 24, 9))}${Li("#f1dfa0", 6, "M84 90V322M216 90V322")}`,
    f: E7(150, 294, 26) + E7(118, 308, 12) + E7(183, 308, 12) + E7(150, 254, 7) + E7(150, 232, 5) + E7(150, 160, 11),
  },
  E: {
    g: "#b65c3b",
    k: "#fdeedd",
    m: G("#26305a", '<path d="M82 340V160A68 68 0 0 1 218 160V340Z"/>') + G("#8297d1", Ci(150, 188, 36)) + G("#6a80c0", '<path d="M117 203A36 36 0 0 0 183 203Q150 214 117 203Z"/>'),
    t:
      G("#f1dfa0", '<path d="M82 342L36 368V166Q38 108 82 134Z" opacity="1"/>') +
      G("#75132c", Ci(70, 238, 5)) +
      Li("#f1dfa0", 7, "M82 340V160A68 68 0 0 1 218 160V340") +
      deitado(78, 338, 146, 18, "#75132c", "#f6ecd9") +
      deitado(64, 356, 174, 18, "#404b37", "#fffaf0"),
    f: `<ellipse cx="150" cy="188" rx="60" ry="13" transform="rotate(-18 150 188)" fill="none" stroke="#fff" stroke-width="5"/>` + E7(120, 134, 9) + E7(184, 142, 6) + E7(176, 276, 10) + E7(118, 290, 6) + E7(252, 86, 12) + E7(262, 214, 6),
  },
};

/** quanto da cor da carta entra no fundo da tela (as escuras acinzentam se passar disso) */
export const tomDoFundo = (c: CartaId) => (["S", "N", "C"].includes(c) ? 0.13 : 0.26);
