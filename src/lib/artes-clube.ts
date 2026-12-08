/**
 * As capas ilustradas dos temas do clube: as formas da marca (livros chapados e
 * a estrela de sete pontas), num SVG que entra como fundo em CSS. A ilustração
 * fica em pé na base da capa, à direita, em qualquer largura.
 */
const BORDO = "#75132c", ROSA = "#ecaabb", AZUL = "#8297d1", CREME = "#f6f0e5", MANTEIGA = "#f1dfa0", CITRICO = "#d5dd76";

/** a estrela de sete pontas do i da marca */
export const pontosDaEstrela = (x: number, y: number, r: number, dentro = 0.55) =>
  Array.from({ length: 14 }, (_, i) => {
    const raio = i % 2 ? r * dentro : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 7;
    return `${(x + raio * Math.cos(a)).toFixed(1)},${(y + raio * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
const estrela = (x: number, y: number, r: number, cor: string) => `<polygon points="${pontosDaEstrela(x, y, r)}" fill="${cor}"/>`;
const bloco = (x: number, y: number, w: number, h: number, cor: string, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${cor}" ${extra}/>`;

const capa = (fundo: string, desenho: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="112" viewBox="0 0 240 112">${desenho}</svg>`)}") 82% 100% / auto 100% no-repeat, ${fundo}`;

export const CAPAS_ILUSTRADAS = {
  // o livro aberto, com a estrela saindo dele
  livro: capa(
    "#75132C",
    `<path d="M130 62C108 44 72 42 38 50v62h92z" fill="${CREME}"/><path d="M130 62c22-18 58-20 92-12v62h-92z" fill="${ROSA}"/>` +
      `<path d="M54 67c22-3 42-1 60 8M54 83c22-3 42-1 60 8M54 99c22-3 42-1 60 8" stroke="${BORDO}" stroke-width="3" stroke-linecap="round" fill="none"/>` +
      estrela(176, 82, 19, BORDO) + estrela(130, 26, 17, MANTEIGA),
  ),
  // a lua atrás da pilha de livros
  lua: capa(
    "#344B89",
    `<circle cx="150" cy="54" r="42" fill="${MANTEIGA}"/>` +
      bloco(84, 94, 132, 18, ROSA) + bloco(98, 77, 104, 17, CREME) + bloco(88, 62, 106, 15, AZUL) +
      bloco(98, 94, 6, 18, BORDO) + bloco(186, 77, 6, 17, BORDO) + bloco(102, 62, 6, 15, CREME) +
      estrela(60, 38, 12, ROSA) + estrela(222, 26, 8, CREME),
  ),
  // o sol se pondo ao lado dos livros em pé
  sol: capa(
    "#59634F",
    `<circle cx="84" cy="112" r="56" fill="${MANTEIGA}"/><circle cx="84" cy="112" r="34" fill="${CITRICO}"/>` +
      bloco(146, 34, 22, 78, ROSA) + bloco(168, 22, 18, 90, CREME) + bloco(186, 42, 24, 70, BORDO) +
      bloco(146, 46, 22, 6, BORDO) + bloco(168, 92, 18, 6, BORDO) + estrela(198, 70, 8, MANTEIGA) + estrela(34, 30, 11, ROSA),
  ),
  // a mesa do encontro
  mesa: capa(
    "#ECAABB",
    bloco(20, 98, 210, 14, BORDO) +
      `<path d="M44 52h46v22a22 22 0 0 1-22 24h-2a22 22 0 0 1-22-24z" fill="${CREME}"/><path d="M90 60h5a10 10 0 0 1 0 21h-7" stroke="${CREME}" stroke-width="6" fill="none"/>` +
      bloco(112, 84, 58, 14, "#59634F") + bloco(118, 72, 46, 12, MANTEIGA) + bloco(156, 84, 5, 14, MANTEIGA) +
      `<path d="M182 52h46v22a22 22 0 0 1-22 24h-2a22 22 0 0 1-22-24z" fill="#344B89"/>` +
      estrela(141, 38, 18, BORDO),
  ),
};
