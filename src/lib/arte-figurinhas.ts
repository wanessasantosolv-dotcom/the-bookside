/*
 * O desenho de cada conquista, um por série, em 100 × 100.
 * `f` é a cor de fundo da figurinha; `d`, o desenho (traços do próprio app).
 */
const B = "#8A1F36", V = "#5C1022", A = "#4F7AC0", AE = "#35466C", AC = "#A9C4E8", R = "#DB6B84", RC = "#F5BFCB", M = "#E5A93B", MC = "#F5D58A", O = "#6E7733", OC = "#A9B56A", C = "#FCEBD0", W = "#FFFCF6", MR = "#9A6238";

const g = (t: string, d: string) => `<g transform="${t}">${d}</g>`;
const p = (d: string, c: string, x = "") => `<path d="${d}" fill="${c}" ${x}/>`;
const l = (d: string, c: string, w = 2.5, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const c = (x: number, y: number, r: number, cor: string, e = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}" ${e}/>`;
const e = (x: number, y: number, rx: number, ry: number, cor: string, t = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${cor}" ${t}/>`;
const q = (x: number, y: number, w: number, h: number, cor: string, r = 2, t = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${cor}" ${t}/>`;
const estrela = (x: number, y: number, r: number, cor: string, n = 5, k = 0.45) =>
  `<polygon points="${Array.from({ length: n * 2 }, (_, i) => { const s = i % 2 ? r * k : r, a = (i * Math.PI) / n; return `${(x + s * Math.sin(a)).toFixed(1)},${(y - s * Math.cos(a)).toFixed(1)}`; }).join(" ")}" fill="${cor}" stroke="${cor}" stroke-width="1.5" stroke-linejoin="round"/>`;
const coracao = (x: number, y: number, s: number, cor: string) => g(`translate(${x} ${y}) scale(${s})`, p("M0 9C-10 2-12-4-9-8-6-11-2-10 0-6 2-10 6-11 9-8 12-4 10 2 0 9Z", cor));
/** livro fechado, de frente, com a lombada e as folhas embaixo */
const livro = (x: number, y: number, w: number, h: number, cor: string, lombada: string, giro = 0) =>
  g(`rotate(${giro} ${x + w / 2} ${y + h / 2})`, q(x, y, w, h, lombada, 4) + q(x + 4, y + h - 9, w - 6, 6, C, 1) + `<path d="M${x + 7} ${y}h${w - 11}a4 4 0 0 1 4 4v${h - 13}h-${w - 7}z" fill="${cor}"/>` + l(`M${x + 6} ${y + h - 6}h${w - 9}`, "#E2C79B", 0.9));
/** livro deitado, visto pela lombada */
const deitado = (x: number, y: number, w: number, h: number, cor: string) => q(x, y, w, h, cor, 3) + q(x + w - 9, y + 2.5, 9, h - 5, C, 1) + l(`M${x + 6} ${y + 1.5}v${h - 3}M${x + 10} ${y + 1.5}v${h - 3}`, "#ffffff", 1, 'opacity=".45"');
/** livro aberto com o centro da dobra em x, y */
const aberto = (x: number, y: number, s: number, capa: string) => g(`translate(${x} ${y}) scale(${s})`,
  p("M0 5C-10-1-24-2-35 1V27C-24 24-10 25 0 31 10 25 24 24 35 27V1C24-2 10-1 0 5Z", capa) + p("M0 2C-9-4-21-5-31-3V22C-21 20-9 21 0 27 9 21 21 20 31 22V-3C21-5 9-4 0 2Z", C) + l("M0 3V26", "#D9B98C", 1.6) + l("M-24 3c6-1 12 0 17 2M-24 9c6-1 12 0 17 2M-24 15c6-1 12 0 17 2M24 3c-6-1-12 0-17 2M24 9c-6-1-12 0-17 2M24 15c-6-1-12 0-17 2", "#D9B98C", 1.5));
const globo = (x: number, y: number, r: number) => g(`translate(${x} ${y}) scale(${r / 24})`, c(0, 0, 24, A) + p("M-18-12c6-8 16-9 19-5s-4 6-5 10 5 4 3 9-9 4-11 9-9-6-10-12 0-8 4-11Z", OC) + p("M10-16c7 2 11 8 12 14-4 2-9-1-11-5s-5-6-1-9ZM8 6c5-2 10 0 11 4s-5 10-8 9-6-10-3-13Z", OC));
const flor = (x: number, y: number, r: number, cor: string, miolo: string) => Array.from({ length: 5 }, (_, i) => { const a = (i * 2 * Math.PI) / 5; return c(+(x + r * 0.62 * Math.sin(a)).toFixed(1), +(y - r * 0.62 * Math.cos(a)).toFixed(1), r * 0.5, cor); }).join("") + c(x, y, r * 0.32, miolo);
const folha = (x: number, y: number, giro: number, cor: string, s = 1) => g(`translate(${x} ${y}) rotate(${giro}) scale(${s})`, p("M0 0C-6-6-5-15 0-20 5-15 6-6 0 0Z", cor));
const xicara = (x: number, y: number, s: number, cor: string) => g(`translate(${x} ${y}) scale(${s})`, l("M17-6h5a7 7 0 0 1 0 14h-6", cor, 4.5) + p("M-19-12H19V2A15 15 0 0 1 4 17H-4A15 15 0 0 1-19 2Z", cor) + e(0, -12, 19, 4, V) + e(0, 21, 23, 3.5, cor));
const pena = (x: number, y: number, giro: number, cor: string, s = 1) => g(`translate(${x} ${y}) rotate(${giro}) scale(${s})`, p("M0 0C-10-10-12-28 0-46 12-28 10-10 0 0Z", cor) + l("M0 12V-34", W, 1.8) + l("M0-10l-6-5M0-17l6-5M0-23l-5-5", W, 1.3));
const balao = (x: number, y: number, w: number, h: number, cor: string, lado = 1) => q(x, y, w, h, cor, h / 2.6) + p(lado > 0 ? `M${x + 9} ${y + h - 4}l-3 12 14-10z` : `M${x + w - 9} ${y + h - 4}l3 12-14-10z`, cor);
const texto = (t: string, x: number, y: number, s: number, cor: string) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${s}" fill="${cor}">${t}</text>`;
const pessoa = (x: number, y: number, s: number, pele: string, roupa: string, cabelo: string) => g(`translate(${x} ${y}) scale(${s})`, p("M-15 28C-15 14-8 9 0 9S15 14 15 28Z", roupa) + c(0, 0, 9.500, pele) + p("M-10 1C-11-9-5-13 1-12 8-12 11-7 10 1 8-4 4-6 0-6S-8-4-10 1Z", cabelo));

export type ArteFigurinha = { f: string; d: string };

const ARTES: Record<string, ArteFigurinha> = {
  // uma vida entre livros
  lidos: { f: MC, d: deitado(20, 66, 58, 13, O) + deitado(24, 53, 54, 13, R) + deitado(18, 40, 56, 13, A) + estrela(48, 25, 11, B, 7, 0.55) },
  tijolo: { f: RC, d: q(20, 24, 58, 56, V, 5) + q(28, 24, 50, 48, B, 4) + q(27, 70, 50, 7, C, 1) + l("M29 73.500h47", "#D9B98C", 1) + estrela(53, 46, 14, MC, 7, 0.5) + p("M36 70h9v17l-4.500-4-4.500 4z", R) },
  releituras: { f: AC, d: livro(33, 30, 34, 42, B, V) + coracao(52, 47, 0.8, RC) + l("M22 62A32 32 0 0 1 30 26", AE, 4) + p("M35 18l-1 14-11-8z", AE) + l("M78 40A32 32 0 0 1 70 76", AE, 4) + p("M65 84l1-14 11 8z", AE) },
  // pequenos rituais
  maratona: { f: "#E7C6CF", d: q(45, 14, 10, 9, V, 2) + q(68, 24, 9, 7, V, 2, 'transform="rotate(45 72 27)"') + c(50, 54, 30, B) + c(50, 54, 23, C) + l("M50 54V38M50 54l11 7", V, 4) + c(50, 54, 3.5, R) + l("M50 34v2M70 54h-2M50 74v-2M30 54h2", M, 3) },
  foco: { f: "#C9D3E8", d: xicara(46, 56, 1.25, AE) + l("M36 30q-5-6 0-12M47 28q-5-6 0-12M58 30q-5-6 0-12", W, 3.5) + estrela(46, 58, 8, MC, 7, 0.5) },
  "primeiro-progresso": { f: "#DDE3BD", d: aberto(50, 54, 1.05, O) + folha(50, 53, -32, OC, 1.1) + folha(50, 53, 32, O, 1.1) + l("M50 56V36", O, 3) + folha(50, 38, 0, OC, 0.95) },
  sequencia: { f: MC, d: p("M50 12C54 26 72 34 72 56A22 24 0 0 1 28 56C28 44 36 40 37 30 44 33 47 38 47 42 52 34 52 22 50 12Z", R) + p("M50 40C53 48 62 52 62 62A12 14 0 0 1 38 62C38 54 46 50 50 40Z", M) + e(50, 68, 6, 8, C) },
  paginas: { f: "#EBD3B4", d: aberto(50, 52, 1.05, B) + p("M50 53C48 38 56 26 72 22 74 32 70 46 50 53Z", W) + p("M50 53C42 42 40 28 48 16 58 26 58 42 50 53Z", C) + l("M55 44c4-7 8-12 13-16", "#D9B98C", 1.5) },
  meta: { f: "#F2C9BC", d: c(50, 52, 31, B) + c(50, 52, 23, C) + c(50, 52, 15, R) + c(50, 52, 7, C) + l("M50 52L78 22", V, 4) + p("M72 20l12-8 1 9 8 2-10 10-9-2z", M) },
  retomada: { f: "#C9DAEE", d: aberto(50, 58, 1, A) + p("M46 48h12v26l-6-5-6 5z", R) + c(50, 28, 11, M) + l("M50 11v-1M34 17l-1-1M66 17l1-1M30 29h-2M72 29h-2", M, 3.5) },
  // nas margens
  resenhas: { f: "#D7DFC0", d: q(24, 16, 46, 64, W, 5) + l("M33 29h28M33 38h28M33 47h20", "#C9B79C", 2.8) + g("translate(66 66) rotate(42)", q(-5, -36, 10, 30, M, 2) + q(-5, -40, 10, 7, R, 2) + p("M-5-6h10L0 6z", C) + p("M-1.800 1.500h3.600L0 6z", V)) + estrela(37, 63, 7, B, 5) },
  trechos: { f: RC, d: q(18, 24, 64, 48, W, 8) + p("M30 70l-3 14 16-14z", W) + p("M31 56c-4-8 0-18 10-20l1 4c-5 2-6 5-5 7 6-1 9 3 8 8-2 6-11 7-14 1ZM55 56c-4-8 0-18 10-20l1 4c-5 2-6 5-5 7 6-1 9 3 8 8-2 6-11 7-14 1Z", B) },
  fichas: { f: AC, d: q(24, 20, 52, 64, B, 6) + q(30, 27, 40, 51, W, 3) + q(38, 14, 24, 12, M, 4) + [38, 51, 64].map((y, i) => c(39, y, 4.5, i < 2 ? O : "#D9CDBE") + l(`M48 ${y}h15`, "#C9B79C", 3) + (i < 2 ? l(`M37 ${y}l1.600 1.800 3-3.600`, W, 1.6) : "")).join("") },
  canon: { f: "#F2C5CC", d: livro(27, 20, 46, 60, B, V) + coracao(53, 46, 1.35, RC) },
  estantes: { f: "#E6D2B8", d: q(18, 74, 64, 6, MR, 2) + q(24, 38, 10, 36, B, 2) + q(35, 30, 10, 44, A, 2) + q(46, 42, 9, 32, M, 2) + q(56, 34, 10, 40, O, 2) + g("rotate(14 72 74)", q(68, 40, 8, 34, R, 2)) + l("M24 45h10M35 38h10M56 42h10", W, 1.8, 'opacity=".6"') },
  // histórias de todas as formas
  fisico: { f: "#F3D9A6", d: livro(24, 22, 40, 54, A, AE, -8) + estrela(46, 44, 9, C, 7, 0.5) + g("rotate(-8 46 50)", p("M54 20h9v26l-4.500-4-4.500 4z", R)) },
  ebook: { f: "#D3DCEE", d: q(27, 14, 46, 72, AE, 7) + q(32, 21, 36, 52, W, 2) + l("M38 31h24M38 39h24M38 47h24M38 55h15", "#C9B79C", 2.6) + c(50, 80, 2.6, AC) },
  audio: { f: "#F5C6CF", d: l("M24 58V48a26 26 0 0 1 52 0v10", B, 6) + q(17, 52, 15, 26, V, 7) + q(68, 52, 15, 26, V, 7) + livro(38, 48, 24, 30, M, "#B9822A") + l("M46 57h10M46 62h7", V, 2) },
  "horas-audio": { f: "#C9D3E8", d: c(50, 50, 32, AE) + l("M30 46v8M38 38v24M46 32v36M54 40v20M62 34v32M70 45v10", MC, 4.5) },
  "todos-formatos": { f: "#DFE2C2", d: livro(16, 36, 30, 40, B, V, -7) + q(49, 24, 28, 46, AE, 5) + q(53, 29, 20, 32, W, 1.5) + l("M57 35h12M57 41h12M57 47h8", "#C9B79C", 2) + l("M34 74V70a16 16 0 0 1 32 0v4", M, 4.5) + q(29, 71, 10, 15, M, 4) + q(61, 71, 10, 15, M, 4) },
  // além das páginas
  generos: { f: MC, d: [[B, -40], [R, -20], [A, 0], [O, 20], [AE, 40]].map(([k, a]) => g(`rotate(${a} 50 82)`, q(42, 20, 16, 50, k as string, 3) + l("M46 27h8M46 32h8", W, 1.6, 'opacity=".7"'))).join("") + c(50, 80, 7, V) },
  "autor-coracao": { f: "#E9CFE0", d: pessoa(50, 38, 1.5, "#D9A07A", AE, V) + l("M43 38h6M51 38h6", V, 0) + coracao(50, 70, 0.95, R) },
  fantasia: { f: "#CFC6E6", d: p("M22 82V46h8v7h7v-7h6v36z", "#6C5882") + p("M57 82V38h8v7h7v-7h8v44z", "#6C5882") + q(38, 54, 24, 28, "#8874A3", 0) + p("M19 47l7-19 8 19zM40 55l10-26 10 26z", B) + p("M54 39l14-24 15 24z", B) + p("M44 82V70a6 6 0 0 1 12 0v12z", V) + c(26, 56, 2.6, MC) + c(69, 54, 3, MC) + estrela(22, 18, 5, W, 4, 0.35) + estrela(84, 14, 3.5, W, 4, 0.35) },
  romance: { f: "#F8CCD5", d: q(18, 34, 64, 44, W, 5) + p("M18 38l32 25 32-25v36a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z", "#FBE3DD") + l("M20 37l30 24 30-24", R, 2.6) + coracao(50, 58, 1.1, B) + coracao(28, 21, 0.5, R) + coracao(72, 17, 0.7, R) },
  "ficcao-cientifica": { f: AE, d: c(22, 24, 1.8, W) + c(80, 66, 1.8, W) + c(30, 76, 1.5, W) + estrela(76, 20, 5, MC, 4, 0.35) + g("rotate(28 50 50)", p("M37 62l-10 14 12-3zM63 62l10 14-12-3z", R) + p("M50 14C64 26 66 48 62 68H38C34 48 36 26 50 14Z", W) + p("M50 14C56 19 60 26 62 33H38C40 26 44 19 50 14Z", B) + c(50, 45, 7.5, A) + c(50, 45, 4.5, AC) + p("M43 68h14l-7 18z", M)) },
  classicos: { f: "#E8DCC6", d: p("M18 34L50 14 82 34z", MR) + q(20, 34, 60, 6, "#C98F5E", 1) + [26, 42, 58].map((x) => q(x, 42, 14, 28, C, 2) + l(`M${x + 4.5} 45v22M${x + 9.5} 45v22`, "#D9B98C", 1.8)).join("") + q(18, 71, 64, 7, "#C98F5E", 1) + q(14, 78, 72, 6, MR, 1) + c(50, 27, 4, MC) },
  "nao-ficcao": { f: "#D4E0C4", d: q(41, 66, 18, 13, AE, 3) + p("M50 14A24 24 0 0 1 62 58c-2 2-3 5-3 8H41c0-3-1-6-3-8A24 24 0 0 1 50 14Z", MC) + l("M43 45l4 6 3-7 3 7 4-6M47 51v14M53 51v14", M, 2.4) + l("M42 72h16", AC, 2) + l("M18 38h-6M88 38h-6M26 16l-4-4M74 16l4-4", M, 3.5) },
  poesia: { f: "#F3DCE2", d: q(30, 66, 34, 18, A, 5) + q(38, 58, 18, 10, AE, 2) + pena(54, 60, 24, B, 1.05) + flor(28, 32, 11, R, MC) + folha(33, 47, 200, OC, 0.55) },
  terror: { f: "#3B2A3F", d: c(70, 26, 13, MC) + p("M28 84V46a20 22 0 0 1 40 0v38l-7-6-6.500 6-6.500-6-6.500 6-6.500-6z", W) + e(41, 46, 3.6, 5.5, V) + e(56, 46, 3.6, 5.5, V) + e(48.500, 59, 4, 5, V) + c(35, 55, 3, RC) + c(62, 55, 3, RC) },
  biografia: { f: "#E6CDB0", d: q(20, 12, 60, 74, M, 4) + q(26, 18, 48, 62, C, 2) + `<clipPath id="bio"><rect x="26" y="18" width="48" height="62"/></clipPath><g clip-path="url(#bio)">${pessoa(50, 44, 1.45, "#A8693F", B, "#2B1420")}</g>` },
  suspense: { f: "#C5CFC0", d: livro(20, 30, 34, 44, V, "#3B0716", -6) + l("M66 64l16 18", MR, 8) + c(55, 48, 21, AE) + c(55, 48, 15.500, "#DCEAF7") + g("translate(55 48)", e(0, 0, 10, 6.5, W) + c(0, 0, 4.2, B) + c(1.3, -1.300, 1.3, W)) },
  "fora-bolha": { f: AC, d: c(46, 54, 28, "#DCEAF7", 'opacity=".85"') + l("M28 46a20 20 0 0 1 10-13", W, 4) + livro(52, 20, 24, 32, B, V, 16) + c(82, 62, 5, "#DCEAF7") + c(74, 78, 3.5, "#DCEAF7") },
  // vozes
  mulheres: { f: "#F6CDD6", d: q(20, 52, 60, 28, B, 6) + q(30, 40, 40, 14, V, 3) + p("M34 16h32v28H34z", W) + l("M40 24h20M40 31h14", "#C9B79C", 2.4) + [30, 39, 48, 57, 66].map((x) => c(x + 2, 61, 2.8, C)).join("") + q(35, 69, 30, 5, C, 2.5) + flor(72, 34, 9, R, MC) },
  "mulheres-mundo": { f: "#D3E0F2", d: globo(50, 55, 27) + flor(29, 33, 9, R, MC) + flor(43, 25, 10, B, MC) + flor(58, 25, 10, RC, M) + flor(71, 34, 9, R, MC) + folha(22, 43, -70, O, 0.5) + folha(78, 44, 70, O, 0.5) },
  // o mundo em páginas
  paises: { f: "#F3D9A6", d: l("M66 18A34 34 0 0 1 60 78", MR, 4.5) + globo(46, 46, 25) + q(43, 76, 14, 5, MR, 2) + q(34, 81, 32, 5, MR, 2.5) },
  brasileiros: { f: "#CFE0B4", d: l("M50 84C50 66 47 56 40 42M50 68C54 56 60 50 66 44", MR, 4.5) + flor(37, 33, 14, M, B) + flor(66, 36, 12, MC, B) + flor(50, 20, 9, M, B) + folha(47, 66, -60, O, 0.8) + folha(53, 62, 70, OC, 0.8) },
  latinoamericanos: { f: "#F5CFB0", d: c(66, 30, 12, M) + p("M10 78L36 32 56 66 66 50 90 78z", AE) + p("M36 32l9 15-6-2-4 5-4-5-4 2zM66 50l6 8-5-1-3 2z", W) + p("M10 78c16-10 26-4 40-2s26-6 40 2v6H10z", O) },
  africa: { f: "#F6D29B", d: c(50, 48, 26, "#F0A35B") + p("M45 78C47 64 46 56 42 48L46 50 48 44 50 51 55 45 54 53C52 60 53 68 57 78Z", "#6B3F22") + e(36, 38, 16, 8, O) + e(62, 36, 18, 9, O) + e(49, 28, 17, 8, OC) + p("M16 78h68v5H16z", MR) },
  asia: { f: "#F7D3DA", d: p("M50 66C38 62 26 50 24 36 36 38 46 48 50 66ZM50 66C62 62 74 50 76 36 64 38 54 48 50 66Z", R) + p("M50 66C40 54 38 36 50 20 62 36 60 54 50 66Z", RC, `stroke="${R}" stroke-width="1.5"`) + p("M50 66C36 70 22 64 16 54 30 50 42 54 50 66ZM50 66C64 70 78 64 84 54 70 50 58 54 50 66Z", B) + e(50, 74, 34, 6, A) + l("M28 81h44", AC, 2.5) },
  continentes: { f: "#D7DCE9", d: c(50, 50, 33, MR) + c(50, 50, 27, C) + estrela(50, 50, 22, "#E6CFA6", 4, 0.3) + g("rotate(32 50 50)", p("M50 26l6 24H44z", B) + p("M50 74l6-24H44z", AE)) + c(50, 50, 3.5, M) },
  lusofonos: { f: "#CADAF0", d: balao(16, 20, 46, 36, B) + texto("ã", 39, 47, 32, C) + balao(48, 48, 36, 28, M, -1) + texto("ç", 66, 68, 22, V) },
  // histórias compartilhadas
  "primeiro-clube": { f: "#DDE3BD", d: q(26, 18, 48, 66, MR, 3) + q(31, 23, 38, 61, B, 2) + c(62, 55, 3, MC) + g("translate(50 38)", q(-13, -8, 26, 15, C, 3) + coracao(0, 0, 0.45, R)) + q(20, 82, 60, 5, O, 2) },
  "criar-clube": { f: "#F5D9A0", d: l("M26 86V14", MR, 5) + p("M28 18h50l-11 16 11 16H28z", B) + estrela(48, 34, 9, MC, 7, 0.5) + c(26, 13, 4, M) },
  "iniciar-coread": { f: "#D3DCEE", d: xicara(32, 58, 0.8, B) + xicara(68, 58, 0.8, A) + l("M28 38q-4-5 0-10M37 38q-4-5 0-10M64 38q-4-5 0-10M73 38q-4-5 0-10", W, 3) + deitado(24, 78, 52, 9, O) },
  juntas: { f: "#F6D0C4", d: pessoa(34, 40, 1.1, "#8A5230", A, "#2B1420") + pessoa(66, 40, 1.1, "#EDBF9C", O, MR) + aberto(50, 62, 0.92, B) },
  "estante-publica": { f: AC, d: q(18, 26, 64, 52, MR, 4) + q(23, 31, 54, 42, C, 2) + q(28, 44, 7, 24, B, 1.5) + q(36, 38, 7, 30, A, 1.5) + q(44, 46, 7, 22, M, 1.5) + q(23, 68, 54, 5, MR, 0) + g("translate(66 50)", e(0, 0, 10, 6.5, W) + c(0, 0, 4, AE)) },
  // entre segredos
  "nova-chance": { f: "#E8E0EE", d: p("M20 48L50 20 80 48v36H20z", "#8874A3") + livro(36, 42, 28, 34, B, V) + coracao(52, 56, 0.6, RC) },
  "pequenos-gigantes": { f: MC, d: livro(40, 48, 20, 26, B, V) + l("M32 46L20 34M20 44V34h10M68 46l12-12M80 44V34H70", AE, 4) + estrela(50, 28, 8, R, 7, 0.5) },
  "nota-maxima": { f: "#F2C5CC", d: estrela(50, 50, 32, M, 5, 0.5) + estrela(50, 50, 19, MC, 5, 0.5) },
  "meu-bookside": { f: "#D8CBE6", d: q(30, 16, 40, 66, B, 5, 'transform="rotate(-8 50 50)"') + g("rotate(-8 50 50)", q(35, 21, 30, 56, C, 3) + estrela(50, 42, 10, M, 8, 0.45) + p("M42 60a8 8 0 1 0 14 4 9 9 0 0 1-14-4Z", AE)) },
  "foi-amor": { f: RC, d: coracao(50, 50, 3, B) + aberto(50, 44, 0.62, R) },
  "favorito-inesperado": { f: "#DDE3BD", d: q(22, 46, 56, 36, B, 4) + q(18, 36, 64, 13, V, 3) + q(45, 36, 10, 46, M, 0) + p("M50 36C38 34 32 24 38 20S50 26 50 36ZM50 36C62 34 68 24 62 20S50 26 50 36Z", M) },
  "saiu-estante": { f: "#E6D2B8", d: q(18, 74, 64, 6, MR, 2) + q(22, 40, 11, 34, A, 2) + q(34, 34, 10, 40, O, 2) + q(70, 38, 10, 36, AE, 2) + livro(47, 20, 20, 36, B, V, 12) + l("M57 70v-8M53 65l4-4 4 4", V, 2.5) },
  reencontro: { f: "#C9DAEE", d: livro(16, 32, 26, 38, B, V, -8) + livro(58, 32, 26, 38, M, "#B9822A", 8) + coracao(50, 28, 0.9, R) },
};

export const arteDaFigurinha = (id: string): ArteFigurinha => ARTES[id.startsWith("meta-") ? "meta" : id] ?? ARTES.lidos;
export const FIGURINHAS = Object.keys(ARTES);
