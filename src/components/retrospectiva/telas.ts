import type { IdCor } from "@/components/compartilhar/paletas";
import { margensDoMes, type Edicao } from "@/lib/journal";
import { numero, type Numeros } from "@/lib/numeros";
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
  resumo?: { indicadores: { valor: string; rotulo: string }[]; destaques: { valor: string; rotulo: string }[] };
  livros?: Pick<LivroSalvo, "id" | "titulo" | "capa">[];
  /** dados estruturados das artes anuais, independentes da formatação de texto */
  celeste?: {
    ano?: number; total?: number; meta?: number | null; paginas?: number;
    meses?: { mes: string; livros: number }[];
    generos?: { nome: string; qtd: number }[];
    formatos?: { nome: string; qtd: number }[];
    selos?: number; desafios?: number;
  };
};

const paginas = (n: number) => `${numero(n)} ${n === 1 ? "página" : "páginas"}`;
const cortar = (t: string, max: number) => (t.length <= max ? t : `${t.slice(0, t.lastIndexOf(" ", max) > max / 2 ? t.lastIndexOf(" ", max) : max).replace(/[\s,.;:]+$/, "")}…`);

const n1 = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const lider = (itens: { nome: string; qtd: number }[]) => itens[0] && itens[0].qtd > (itens[1]?.qtd ?? 0) ? itens[0].nome : undefined;
function resumoMes(ed: Edicao): Tela {
  const n = ed.numeros;
  const fav = ed.favoritos.filter(l => !!l.nota);
  const indicadores = [{ valor: numero(n.livros), rotulo: "livros lidos" }];
  if (n.paginasConhecidas) indicadores.push({ valor: numero(n.paginas), rotulo: n.paginasConhecidas < n.livros ? "páginas conhecidas" : "páginas" });
  if (n.media !== null) indicadores.push({ valor: n1(n.media), rotulo: "nota média" });
  if (ed.ritmo.confiavel) indicadores.push({ valor: numero(n.diasLeitura), rotulo: "dias de leitura" });
  else if (ed.andamento.length) indicadores.push({ valor: numero(ed.andamento.length), rotulo: "em andamento" });
  const destaques = [];
  if (fav.length) destaques.push({ rotulo: "maior nota", valor: fav.length > 1 ? `${n1(fav[0].nota!)} · ${contar(fav.length)}` : tituloLimpo(fav[0].titulo) });
  const genero = lider(ed.generos);
  if (genero) destaques.push({ rotulo: "gênero mais lido", valor: genero });
  const autor = lider(ed.autores.map(a => ({ nome: a.nome, qtd: a.livros.length })).sort((a,b) => b.qtd-a.qtd));
  if (autor) destaques.push({ rotulo: "autoria mais lida", valor: autor });
  return { id: "resumo", cor: "vinho", sobre: "meu mês em livros", titulo: ed.nome, resumo: { indicadores, destaques }, livros: [...fav, ...ed.concluidos.filter(l => !fav.includes(l)), ...ed.andamento].slice(0, 5) };
}

/** as telas de um mês; assunto sem dado não vira tela */
export function telasDoMes(ed: Edicao, todos: LivroSalvo[]): Tela[] {
  const n = ed.numeros;
  if (!n.livros)
    return ed.andamento.length
      ? [{ id: "andamento", cor: "azul", sobre: `em ${ed.nome.toLowerCase()}, você seguiu lendo`, titulo: contar(ed.andamento.length), livros: ed.andamento }, resumoMes(ed)]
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
  telas.push(resumoMes(ed));
  return telas;
}

/** o que vem de fora dos números de livros: o tempo no foco */
export type ExtrasDoAno = { minutosFoco?: number; sessoesFoco?: number; selos?: number; desafios?: number };
const horas = (min: number) => (min < 60 ? `${min} min` : `${numero(Math.round(min / 60))} ${Math.round(min / 60) === 1 ? "hora" : "horas"}`);

function resumoAno(n: Numeros, extras: ExtrasDoAno): Tela {
  const indicadores = [{ valor: numero(n.total), rotulo: "livros lidos" }];
  if (n.paginasConhecidas) indicadores.push({ valor: numero(n.paginas), rotulo: n.paginasConhecidas < n.total ? "páginas conhecidas" : "páginas" });
  if (n.media !== null) indicadores.push({ valor: n1(n.media), rotulo: "nota média" });
  if (n.meta) indicadores.push({ valor: `${numero(Math.round(n.total / n.meta * 100))}%`, rotulo: "da meta anual" });
  else if (extras.minutosFoco) indicadores.push({ valor: horas(extras.minutosFoco), rotulo: "tempo no foco" });
  const destaques = [];
  if (n.livroDoAno) {
    const empates = n.lidos.filter(l => l.nota === n.livroDoAno!.nota);
    destaques.push({ rotulo: "maior nota", valor: empates.length > 1 ? `${n1(n.livroDoAno.nota!)} · ${contar(empates.length)}` : tituloLimpo(n.livroDoAno.titulo) });
  }
  const genero = lider(n.generos.filter(g => g.nome !== "sem gênero"));
  if (genero) destaques.push({ rotulo: "gênero mais lido", valor: genero });
  const meses = n.porMes.filter(m => m.livros && m.livros === n.maisForte?.livros);
  if (meses.length === 1) destaques.push({ rotulo: "mês mais lido", valor: meses[0].mes });
  else {
    const autor = lider(n.autores);
    if (autor) destaques.push({ rotulo: "autoria mais lida", valor: autor });
  }
  return { id: "resumo", cor: "vinho", sobre: "meu ano em livros", titulo: String(n.ano), resumo: { indicadores, destaques }, livros: [...n.maisAmados, ...n.lidos.filter(l => !n.maisAmados.includes(l))].slice(0, 5) };
}

/** as telas do ano: abre com o ano, passa pelos assuntos que têm dado e fecha olhando para o próximo */
export function telasDoAno(n: Numeros, extras: ExtrasDoAno = {}): Tela[] {
  if (!n.total) return [];
  const telas: Tela[] = [
    { id: "abertura", cor: "bordo", sobre: "a retrospectiva", titulo: `seu ${n.ano} em livros`, livros: n.lidos.slice(0, 5), celeste: { ano: n.ano } },
    { id: "livros", cor: "amarelo", sobre: `em ${n.ano}, você terminou`, titulo: contar(n.total), livros: n.lidos, celeste: { total: n.total, meta: n.meta } },
  ];
  if (n.paginas) telas.push({
    id: "paginas", cor: "azul", sobre: "foram", titulo: paginas(n.paginas),
    texto: n.paginasConhecidas < n.total ? `contando ${n.paginasConhecidas} dos ${n.total} livros` : n.paginasPorLivro ? `${numero(n.paginasPorLivro)} páginas por livro, em média` : undefined,
    livros: n.maisLongo ? [n.maisLongo] : undefined, celeste: { paginas: n.paginas },
  });
  // o ano em capas: só vale quando dá mosaico (6 ou mais livros)
  if (n.lidos.length >= 6) telas.push({ id: "mosaico", cor: "rosa", sobre: "o seu ano, capa por capa", titulo: "tudo o que você leu.", livros: n.lidos });
  if (n.maisForte?.livros) {
    const cheios = n.porMes.filter(m=>m.livros === n.maisForte!.livros).map(m=>m.mes);
    telas.push({ id: "mes", cor: "verde", sobre: "o ritmo de leitura",
      titulo: cheios.length === 1 ? `${cheios[0]} foi seu mês.` : cheios.length <= 3 ? juntar(cheios) : "seu ritmo mês a mês",
      texto: cheios.length <= 3 ? `${contar(n.maisForte.livros)}${cheios.length > 1 ? " em cada" : " nesse mês"}` : undefined,
      celeste: { meses: n.porMes, total: n.total },
    });
  }
  const generos = n.generos.filter(g => g.nome !== "sem gênero");
  if (generos.length) {
    const primeiro = lider(generos);
    const dados = generos.slice(0, 4);
    const resto = generos.slice(4).reduce((s,g)=>s+g.qtd,0);
    if (resto) dados.push({nome:"outros gêneros",qtd:resto});
    telas.push({ id: "genero", cor: "rosa", sobre: "os gêneros do ano", titulo: primeiro ?? "seus gêneros",
      texto: primeiro ? contar(generos[0].qtd) : undefined,
      celeste: {generos: dados},
    });
  }
  const autor = n.autores[0];
  if (autor?.qtd > 1 && autor.nome && autor.qtd > (n.autores[1]?.qtd ?? 0)) telas.push({ id: "autor", cor: "neutro", sobre: "quem você mais leu", titulo: nomeDePessoa(autor.nome), texto: contar(autor.qtd) + " da mesma autoria", livros: n.lidos.filter(l=>l.autor===autor.nome), celeste: {total:autor.qtd} });
  if (n.livroDoAno) {
    const empate = n.lidos.filter(l=>l.nota===n.livroDoAno!.nota);
    telas.push({ id: "favorito", cor: "azul", sobre: empate.length > 1 ? "a maior nota do ano, empatados" : "o livro de maior nota", titulo: empate.length > 1 ? contar(empate.length) : tituloLimpo(n.livroDoAno.titulo), nota: n.livroDoAno.nota, livros: empate, texto: empate.length > 1 ? "com a mesma nota" : nomeDePessoa(n.livroDoAno.autor) });
  }
  if (extras.minutosFoco && extras.minutosFoco > 0) telas.push({ id: "foco", cor: "areia", sobre: "no foco, você leu por", titulo: horas(extras.minutosFoco), texto: extras.sessoesFoco ? `${numero(extras.sessoesFoco)} ${extras.sessoesFoco === 1 ? "sessão registrada" : "sessões registradas"}` : undefined });
  const formatos = n.porFormato.filter(f=>f.qtd>0).map(f=>({nome:f.nome,qtd:f.qtd}));
  if (formatos.length) {
    if (n.semFormato) formatos.push({nome:"sem formato registrado",qtd:n.semFormato});
    telas.push({id:"formatos",cor:"oliva",sobre:"os formatos do ano",titulo:"histórias em todo formato",texto:contar(n.total),celeste:{formatos}});
  }
  if (extras.selos || extras.desafios) telas.push({id:"conquistas",cor:"rosa",sobre:"pequenas grandes vitórias",titulo:"suas conquistas",celeste:{selos:extras.selos,desafios:extras.desafios}});
  telas.push(resumoAno(n, extras));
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

