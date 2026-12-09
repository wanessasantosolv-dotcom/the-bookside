/**
 * As capas ilustradas dos temas do clube, em qualquer uma das cores: as formas da marca (livros chapados e
 * a estrela de sete pontas), num SVG que entra como fundo em CSS. A ilustração
 * fica em pé na base da capa, à direita, em qualquer largura.
 */
const BORDO = "#75132c";

/** as tintas de um desenho: `sobreA` é o detalhe em cima da tinta `a` (o resto dos detalhes é bordô ou claro) */
export type Tintas = { capa: string; claro: string; a: string; sobreA: string; b: string; sol: string };
export type Desenho = "livro" | "lua" | "sol" | "mesa" | "estrelas";

/** a estrela de sete pontas do i da marca */
export const pontosDaEstrela = (x: number, y: number, r: number, dentro = 0.55) =>
  Array.from({ length: 14 }, (_, i) => {
    const raio = i % 2 ? r * dentro : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 7;
    return `${(x + raio * Math.cos(a)).toFixed(1)},${(y + raio * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
const estrela = (x: number, y: number, r: number, cor: string) => `<polygon points="${pontosDaEstrela(x, y, r)}" fill="${cor}"/>`;
const bloco = (x: number, y: number, w: number, h: number, cor: string, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${cor}" ${extra}/>`;

const xicara = (x: number, cor: string) => `<path d="M${x} 52h46v22a22 22 0 0 1-22 24h-2a22 22 0 0 1-22-24z" fill="${cor}"/>`;

const DESENHOS: Record<Desenho, (t: Tintas) => string> = {
  // o livro aberto, com a estrela saindo dele
  livro: (t) =>
    `<path d="M130 62C108 44 72 42 38 50v62h92z" fill="${t.claro}"/><path d="M130 62c22-18 58-20 92-12v62h-92z" fill="${t.a}"/>` +
    `<path d="M54 67c22-3 42-1 60 8M54 83c22-3 42-1 60 8M54 99c22-3 42-1 60 8" stroke="${BORDO}" stroke-width="3" stroke-linecap="round" fill="none"/>` +
    estrela(176, 82, 19, t.sobreA) + estrela(130, 26, 17, t.sol),
  // a lua atrás da pilha de livros
  lua: (t) =>
    `<circle cx="150" cy="54" r="42" fill="${t.sol}"/>` +
    bloco(84, 94, 132, 18, t.a) + bloco(98, 77, 104, 17, t.claro) + bloco(88, 62, 106, 15, t.b) +
    bloco(98, 94, 6, 18, t.sobreA) + bloco(186, 77, 6, 17, BORDO) + bloco(102, 62, 6, 15, t.claro) +
    estrela(60, 38, 12, t.a) + estrela(222, 26, 8, t.claro),
  // o sol se pondo ao lado dos livros em pé
  sol: (t) =>
    `<circle cx="84" cy="112" r="56" fill="${t.sol}"/><circle cx="84" cy="112" r="34" fill="${t.claro}"/>` +
    bloco(146, 34, 22, 78, t.a) + bloco(168, 22, 18, 90, t.claro) + bloco(186, 42, 24, 70, t.b) +
    bloco(146, 46, 22, 6, t.sobreA) + bloco(168, 92, 18, 6, BORDO) + estrela(198, 70, 8, t.claro) + estrela(34, 30, 11, t.a),
  // a mesa do encontro
  mesa: (t) =>
    bloco(20, 98, 210, 14, t.a) + xicara(44, t.claro) +
    `<path d="M90 60h5a10 10 0 0 1 0 21h-7" stroke="${t.claro}" stroke-width="6" fill="none"/>` +
    bloco(112, 84, 58, 14, t.b) + bloco(118, 72, 46, 12, t.sol) + bloco(156, 84, 5, 14, t.claro) + xicara(182, t.b) + estrela(141, 38, 18, t.sol),
  // só as estrelas da marca
  estrelas: (t) =>
    estrela(150, 58, 38, t.a) + estrela(84, 80, 19, t.sol) + estrela(212, 84, 15, t.claro) + estrela(92, 28, 11, t.claro) + estrela(206, 26, 19, t.b) + estrela(38, 46, 13, t.b) + estrela(40, 98, 7, t.a),
};

/** `mini` enquadra o desenho num botão pequeno */
export const capaIlustrada = (d: Desenho, t: Tintas, mini = false) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="112" viewBox="0 0 240 112">${DESENHOS[d](t)}</svg>`)}") ${mini ? "58% 100% / auto 72%" : "82% 100% / auto 100%"} no-repeat, ${t.capa}`;
