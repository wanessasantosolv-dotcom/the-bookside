import type { IdCor } from "@/components/compartilhar/paletas";
import { margensDoMes, type Edicao } from "@/lib/journal";
import { generoDoLivro, numero, type Numeros } from "@/lib/numeros";
import type { LivroSalvo } from "@/lib/perfil-store";
import { contar, juntar, nomeDePessoa, tituloLimpo } from "@/components/numeros/jornada/Pecas";

/** uma tela da retrospectiva: um assunto só, com a cor dele */
export type Tela = {
  id: string;
  cor: IdCor;
  sobre: string;
  titulo?: string;
  texto?: string;
  /** o que a pessoa escreveu (resenha), no lugar do título */
  escrito?: string;
  nota?: number;
  livros?: Pick<LivroSalvo, "id" | "titulo" | "capa">[];
};

const paginas = (n: number) => `${numero(n)} ${n === 1 ? "página" : "páginas"}`;
const cortar = (t: string, max: number) => (t.length <= max ? t : `${t.slice(0, t.lastIndexOf(" ", max) > max / 2 ? t.lastIndexOf(" ", max) : max).replace(/[\s,.;:]+$/, "")}…`);

/** as telas de um mês; assunto sem dado não vira tela */
export function telasDoMes(ed: Edicao, todos: LivroSalvo[]): Tela[] {
  const n = ed.numeros;
  if (!n.livros)
    return ed.andamento.length
      ? [{ id: "andamento", cor: "azul", sobre: `em ${ed.nome.toLowerCase()}, você seguiu lendo`, titulo: contar(ed.andamento.length), livros: ed.andamento }]
      : [];
  const telas: Tela[] = [{ id: "livros", cor: "azul", sobre: `em ${ed.nome.toLowerCase()}, você terminou`, titulo: contar(n.livros), livros: ed.concluidos }];
  if (n.paginas) {
    const detalhes = [
      n.livros > 1 && n.paginasPorLivro ? `${numero(n.paginasPorLivro)} por livro` : "",
      n.paginasConhecidas < n.livros ? `contando ${n.paginasConhecidas} dos ${n.livros} livros` : "",
    ].filter(Boolean);
    telas.push({ id: "paginas", cor: "amarelo", sobre: "foram", titulo: paginas(n.paginas), texto: detalhes.join(", ") || undefined, livros: [...ed.concluidos].sort((a, b) => (b.paginas ?? 0) - (a.paginas ?? 0)).slice(0, 1) });
  }
  const genero = ed.generos[0];
  if (genero && genero.qtd > 1 && genero.qtd > (ed.generos[1]?.qtd ?? 0)) telas.push({ id: "genero", cor: "verde", sobre: "o que você mais leu", titulo: genero.nome, texto: contar(genero.qtd), livros: genero.livros });
  // a maior nota do mês; sem nota não há favorito
  const favoritos = ed.favoritos.filter((l) => l.nota);
  if (favoritos.length) telas.push({ id: "favorito", cor: "rosa", sobre: favoritos.length > 1 ? "a maior nota do mês, empatados" : "a maior nota do mês", titulo: favoritos.length > 2 ? contar(favoritos.length) : juntar(favoritos.map((l) => tituloLimpo(l.titulo))), nota: favoritos[0].nota, livros: favoritos });
  // só resenhas sem spoiler: anotações são privadas
  const resenhas = margensDoMes(todos, ed).resenhas.filter((r) => !r.livro.resenhaSpoiler);
  const escolhida = resenhas.find((r) => favoritos.some((f) => f.id === r.livro.id)) ?? resenhas[0];
  if (escolhida) telas.push({ id: "escrito", cor: "neutro", sobre: "o que você escreveu", escrito: cortar(escolhida.texto, 180), texto: `sobre ${tituloLimpo(escolhida.livro.titulo)}` });
  return telas;
}

/** o que vem de fora dos números de livros: o tempo no foco */
export type ExtrasDoAno = { minutosFoco?: number; sessoesFoco?: number };
const horas = (min: number) => (min < 60 ? `${min} min` : `${numero(Math.round(min / 60))} ${Math.round(min / 60) === 1 ? "hora" : "horas"}`);

/** as telas do ano: abre com o ano, passa pelos assuntos que têm dado e fecha olhando para o próximo */
export function telasDoAno(n: Numeros, extras: ExtrasDoAno = {}): Tela[] {
  if (!n.total) return [];
  const telas: Tela[] = [{ id: "abertura", cor: "bordo", sobre: "a retrospectiva", titulo: `seu ${n.ano} em livros`, texto: "toque para passar", livros: n.lidos.slice(0, 5) }, {
    id: "livros", cor: "amarelo", sobre: `em ${n.ano}, você terminou`, titulo: contar(n.total), livros: n.lidos,
    texto: n.meta ? (n.total >= n.meta ? `a meta era ${numero(n.meta)}` : `de ${numero(n.meta)} da meta`) : undefined,
  }];
  if (n.paginas) telas.push({ id: "paginas", cor: "areia", sobre: "foram", titulo: paginas(n.paginas), texto: n.paginasConhecidas < n.total ? `contando ${n.paginasConhecidas} dos ${n.total} livros` : n.paginasPorLivro ? `${numero(n.paginasPorLivro)} por livro` : undefined, livros: n.maisLongo ? [n.maisLongo] : undefined });
  if (n.maisForte?.livros) {
    const cheios = n.porMes.filter((m) => m.livros === n.maisForte!.livros).map((m) => m.mes.toLowerCase());
    const doMes = n.lidos.filter((l) => !l.lidoSoAno && l.lidoEm && cheios.includes(n.porMes[new Date(l.lidoEm).getMonth()]?.mes.toLowerCase()));
    if (cheios.length <= 3) telas.push({ id: "mes", cor: "azul", sobre: cheios.length > 1 ? "os meses mais cheios" : "o mês mais cheio", titulo: juntar(cheios), texto: `${contar(n.maisForte.livros)}${cheios.length > 1 ? " em cada" : ""}`, livros: doMes });
  }
  const generos = n.generos.filter((g) => g.nome !== "sem gênero");
  if (generos[0] && generos[0].qtd > 1 && generos[0].qtd > (generos[1]?.qtd ?? 0)) telas.push({ id: "genero", cor: "verde", sobre: "o gênero do ano", titulo: generos[0].nome, texto: contar(generos[0].qtd), livros: n.lidos.filter((l) => generoDoLivro(l) === generos[0].nome) });
  const autor = n.autores[0];
  if (autor?.qtd > 1 && autor.nome) telas.push({ id: "autor", cor: "oliva", sobre: "quem você mais leu", titulo: nomeDePessoa(autor.nome), texto: contar(autor.qtd), livros: n.lidos.filter((l) => l.autor === autor.nome) });
  if (n.livroDoAno) {
    const empate = n.lidos.filter((l) => l.nota === n.livroDoAno!.nota);
    telas.push({ id: "favorito", cor: "rosa", sobre: "a maior nota do ano", titulo: empate.length > 1 ? contar(empate.length) : tituloLimpo(n.livroDoAno.titulo), nota: n.livroDoAno.nota, livros: empate });
  }
  if (extras.minutosFoco && extras.minutosFoco >= 30) telas.push({ id: "foco", cor: "areia", sobre: "no foco, você leu por", titulo: horas(extras.minutosFoco), texto: extras.sessoesFoco ? `em ${numero(extras.sessoesFoco)} ${extras.sessoesFoco === 1 ? "sessão" : "sessões"}` : undefined });
  telas.push({ id: "fim", cor: "bordo", sobre: `${contar(n.total)}${n.paginas ? `, ${paginas(n.paginas)}` : ""}`, titulo: `que ${n.ano + 1} venha com mais livros`, texto: "que bom ler com você" });
  return telas;
}

/** o que a retrospectiva do clube precisa saber */
export type DadosDoClubeNoAno = {
  ano: number;
  clube: string;
  /** livros encerrados no ano, em ordem */
  lidos: { id: string; titulo: string; capa: string | null; paginas: number | null; mes: number }[];
  /** notas por livro (id do livro do clube) */
  notas: Record<string, number[]>;
  encontros: number;
  fichas: number;
  /** quem mais terminou leituras do clube no ano */
  leitoras: { nome: string; leituras: number }[];
};
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const media = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** as telas do ano de um clube; assunto sem dado não vira tela */
export function telasDoClube(d: DadosDoClubeNoAno): Tela[] {
  if (!d.lidos.length) return [];
  const capas = (ls: DadosDoClubeNoAno["lidos"]) => ls.map((l) => ({ id: l.id, titulo: l.titulo, capa: l.capa ?? undefined }));
  const telas: Tela[] = [
    { id: "abertura", cor: "bordo", sobre: "a retrospectiva", titulo: `o ${d.ano} do ${d.clube.toLowerCase()}`, texto: "toque para passar", livros: capas(d.lidos.slice(0, 5)) },
    { id: "livros", cor: "amarelo", sobre: `em ${d.ano}, vocês leram juntos`, titulo: contar(d.lidos.length), livros: capas(d.lidos) },
  ];
  const pag = d.lidos.reduce((t, l) => t + (l.paginas ?? 0), 0);
  if (pag) {
    const maior = [...d.lidos].sort((a, b) => (b.paginas ?? 0) - (a.paginas ?? 0))[0];
    telas.push({ id: "paginas", cor: "areia", sobre: "foram", titulo: paginas(pag), texto: `o mais longo: ${tituloLimpo(maior.titulo)}`, livros: capas([maior]) });
  }
  const comNota = d.lidos.filter((l) => (d.notas[l.id] ?? []).length);
  if (comNota.length) {
    const top = [...comNota].sort((a, b) => media(d.notas[b.id]) - media(d.notas[a.id]))[0];
    const m = media(d.notas[top.id]);
    telas.push({ id: "favorito", cor: "rosa", sobre: "o livro mais querido do clube", titulo: tituloLimpo(top.titulo), nota: Math.round(m * 2) / 2, texto: `média ${m.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} de ${contarNotas(d.notas[top.id].length)}`, livros: capas([top]) });
    // o que mais dividiu: a maior distância entre a nota mais alta e a mais baixa
    const divididos = comNota.filter((l) => d.notas[l.id].length >= 2).map((l) => ({ l, dif: Math.max(...d.notas[l.id]) - Math.min(...d.notas[l.id]) })).sort((a, b) => b.dif - a.dif);
    if (divididos[0] && divididos[0].dif >= 2) telas.push({ id: "dividido", cor: "azul", sobre: "o que mais dividiu opiniões", titulo: tituloLimpo(divididos[0].l.titulo), texto: `notas de ${Math.min(...d.notas[divididos[0].l.id])} a ${Math.max(...d.notas[divididos[0].l.id])} estrelas`, livros: capas([divididos[0].l]) });
  }
  const porMes = MESES.map((_, i) => d.lidos.filter((l) => l.mes === i).length);
  const max = Math.max(...porMes);
  if (max > 1) {
    const meses = porMes.flatMap((q, i) => (q === max ? [MESES[i]] : []));
    if (meses.length <= 2) telas.push({ id: "mes", cor: "verde", sobre: meses.length > 1 ? "os meses mais cheios" : "o mês mais cheio", titulo: juntar(meses), texto: contar(max), livros: capas(d.lidos.filter((l) => porMes[l.mes] === max)) });
  }
  if (d.encontros) telas.push({ id: "encontros", cor: "oliva", sobre: "vocês se encontraram", titulo: `${numero(d.encontros)} ${d.encontros === 1 ? "vez" : "vezes"}`, texto: d.fichas ? `e deixaram ${numero(d.fichas)} ${d.fichas === 1 ? "ficha" : "fichas"}` : undefined });
  else if (d.fichas) telas.push({ id: "fichas", cor: "oliva", sobre: "vocês deixaram", titulo: `${numero(d.fichas)} ${d.fichas === 1 ? "ficha" : "fichas"}`, texto: "sobre os livros do clube" });
  const leitora = d.leitoras[0];
  if (leitora && leitora.leituras > 1 && leitora.leituras > (d.leitoras[1]?.leituras ?? 0)) telas.push({ id: "leitora", cor: "amarelo", sobre: "quem mais terminou as leituras", titulo: leitora.nome, texto: `${numero(leitora.leituras)} de ${contar(d.lidos.length)}` });
  telas.push({ id: "fim", cor: "bordo", sobre: `${contar(d.lidos.length)} juntos`, titulo: `que ${d.ano + 1} venha com mais livros`, texto: "que bom ler junto" });
  return telas;
}
const contarNotas = (n: number) => `${numero(n)} ${n === 1 ? "nota" : "notas"}`;
