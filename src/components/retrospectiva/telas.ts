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

/** as telas do ano */
export function telasDoAno(n: Numeros): Tela[] {
  if (!n.total) return [];
  const telas: Tela[] = [{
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
  return telas;
}
