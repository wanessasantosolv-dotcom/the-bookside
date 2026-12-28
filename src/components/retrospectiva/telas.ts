import type { IdCor } from "@/components/compartilhar/paletas";
import { margensDoMes, type Edicao } from "@/lib/journal";
import { diasDeLeitura, generoDoLivro, numero, paginasDoLivro, type Numeros } from "@/lib/numeros";
import { livroFavoritado, type LivroSalvo } from "@/lib/perfil-store";
import { extremosDeNota } from "@/lib/destaques-leitura";
import { marcantesDoAno } from "@/components/numeros/jornada/Detalhes";
import countries from "i18n-iso-countries";
import pt from "i18n-iso-countries/langs/pt.json";
import { contar, juntar, nomeDePessoa, tituloLimpo } from "@/components/numeros/jornada/Pecas";

export type GrupoDeCapas = { nome: string; qtd: number; livros: Pick<LivroSalvo, "id" | "titulo" | "capa">[] };

type CapaMin = Pick<LivroSalvo, "id" | "titulo" | "capa">;
/** o resumo do ano, no desenho de ficha: números, melhores leituras, recordes e destaques */
export type FichaAno = {
  ano: number;
  metricas: { valor: string; rotulo: string }[];
  melhores: { livro: CapaMin; nota: number }[];
  totalMelhores?: number;
  recordes: { rotulo: string; livro: CapaMin; livros: CapaMin[]; valor: string }[];
  destaques: { rotulo: string; valor: string; sub?: string }[];
};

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
  mensal?: DadosMensais;
  celeste?: {
    ficha?: FichaAno;
    ano?: number; total?: number; meta?: number | null; paginas?: number;
    meses?: { mes: string; livros: number }[];
    generos?: GrupoDeCapas[];
    formatos?: { nome: string; qtd: number }[];
    selos?: number; desafios?: number;
    mesesCapas?: { mes: string; livros: LivroMensal[] }[];
    lombadas?: { id: string; titulo: string; paginas?: number }[];
    horas?: number[]; sequencia?: number; paises?: PaisRetrospectiva[]; dias?: number;
    /** telas de perfil: a ilustração, o que vem antes do título e a frase de baixo */
    perfil?: { arte: string; antes: string; extra?: string };
    decadas?: GrupoDeCapas[]; nomes?: string[]; novas?: number; autorias?: number;
    pct?: number; mulheres?: number; media?: number; total2?: number; alem?: number;
  };
};

const paginas = (n: number) => `${numero(n)} ${n === 1 ? "página" : "páginas"}`;
const cortar = (t: string, max: number) => (t.length <= max ? t : `${t.slice(0, t.lastIndexOf(" ", max) > max / 2 ? t.lastIndexOf(" ", max) : max).replace(/[\s,.;:]+$/, "")}…`);

const n1 = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const lider = (itens: { nome: string; qtd: number }[]) => itens[0] && itens[0].qtd > (itens[1]?.qtd ?? 0) ? itens[0].nome : undefined;
type LivroMensal = Pick<LivroSalvo, "id" | "titulo" | "capa" | "nota"> & { autor?: string };
export type PaisRetrospectiva = { nome: string; qtd: number; codigo?: string; livros: LivroMensal[] };
export type DadosMensais = {
  mes: string; ano: number; indice: number;
  total: number; andamento: number; paginas?: number; paginasConhecidas: number; media?: number; paginasPorLivro?: number;
  dias?: number; calendario?: { dia: number; leitura: boolean }[]; foco?: number;
  generos: { nome: string; qtd: number; parte: number }[];
  autor?: { nome: string; qtd: number; livros: LivroMensal[] };
  favoritos: LivroMensal[]; nota?: number; menores?: LivroMensal[]; menorNota?: number;
  parte?: number; partes?: number;
};
function resumoMes(ed: Edicao, mensal: DadosMensais): Tela {
  const n = ed.numeros;
  const indicadores = [{ valor: numero(n.livros), rotulo: "livros concluídos" }];
  if (n.paginasConhecidas) indicadores.push({ valor: numero(n.paginas), rotulo: n.paginasConhecidas < n.livros ? "páginas registradas" : "páginas" });
  if (n.media !== null) indicadores.push({ valor: n1(n.media), rotulo: "nota média" });
  if (mensal.dias !== undefined) indicadores.push({ valor: numero(mensal.dias), rotulo: "dias de leitura estimados" });
  if (mensal.andamento) indicadores.push({ valor: numero(mensal.andamento), rotulo: "em andamento" });
  const destaques = mensal.favoritos.length ? [{ rotulo: "maior nota", valor: mensal.favoritos.length > 1 ? `${contar(mensal.favoritos.length)} empatados` : tituloLimpo(mensal.favoritos[0].titulo) }] : [];
  return { id: "resumo", cor: "azul", sobre: "meu mês em livros", titulo: ed.nome, resumo: { indicadores, destaques }, livros: ed.concluidos.length ? ed.concluidos : ed.andamento, mensal };
}

/** Edição mensal: as artes são feitas apenas com os dados disponíveis; empates e
 * meses com leituras em andamento também têm uma edição, sem fabricar números. */
export function telasDoMes(completa: Edicao, todos: LivroSalvo[], semOcultos: Edicao = completa): Tela[] {
  const n = completa.numeros;
  if (!n.livros && !completa.andamento.length) return [];
  // números com tudo; capas, títulos e nomes só do que não é oculto
  const ed = semOcultos;
  const { melhores: favoritos, menores, menor } = extremosDeNota(ed.concluidos);
  const autor = ed.autores.find(a => new Set(a.livros.map(l => l.id)).size > 1);
  const minutos = todos.flatMap(l => l.sessoes ?? []).filter(s => {
    const d = new Date(s.em);
    return d.getFullYear() === ed.ano && d.getMonth() === ed.mes;
  }).reduce((s, l) => s + Math.max(0, l.minutos ?? 0), 0);
  const mensal: DadosMensais = {
    mes: ed.nome.toLowerCase(), ano: ed.ano, indice: ed.mes, total: n.livros, andamento: ed.andamento.length,
    paginas: n.paginasConhecidas ? n.paginas : undefined, paginasConhecidas: n.paginasConhecidas,
    media: n.media ?? undefined, paginasPorLivro: n.paginasPorLivro ?? undefined,
    dias: completa.ritmo.confiavel ? n.diasLeitura : undefined, calendario: completa.ritmo.confiavel ? completa.ritmo.dias : undefined,
    foco: minutos > 0 ? Math.round(minutos) : undefined,
    generos: completa.generos.map(g => ({ nome: g.nome, qtd: g.qtd, parte: g.parte })),
    autor: autor ? { nome: autor.nome, qtd: new Set(autor.livros.map(l => l.id)).size, livros: autor.livros } : undefined,
    favoritos, nota: favoritos[0]?.nota, menores, menorNota: menor ?? undefined,
  };
  const todosMes = [...ed.concluidos, ...ed.andamento];
  const telas: Tela[] = [{ id: "abertura", cor: "azul", sobre: "sua retrospectiva mensal", titulo: ed.nome, livros: todosMes.slice(0, 2), mensal }];
  for (const [id, livros] of [["livros", ed.concluidos], ["andamento", ed.andamento]] as const) {
    const partes = Math.ceil(livros.length / 12);
    for (let i = 0; i < partes; i++) telas.push({ id: i ? `${id}-${i+1}` : id, cor: "vinho", sobre: id === "livros" ? "histórias concluídas" : "leituras em andamento", titulo: contar(completa[id === "livros" ? "concluidos" : "andamento"].length), livros: livros.slice(i*12, (i+1)*12), mensal: { ...mensal, parte: i+1, partes } });
  }
  if (mensal.paginas !== undefined || mensal.dias !== undefined || mensal.foco) telas.push({ id: "paginas", cor: "amarelo", sobre: "entre páginas", titulo: mensal.paginas !== undefined ? paginas(mensal.paginas) : "no seu ritmo", mensal });
  for (const [id, grupo] of [["favorito", favoritos], ["menornota", menores]] as const) {
    for (let i = 0; i < grupo.length; i += 12) {
      const livros = grupo.slice(i,i+12);
      telas.push({ id: id+(i?i/12+1:""), cor:"vinho", sobre:id==="favorito"?"maior nota":"menor nota", titulo:grupo.length>1?contar(grupo.length):tituloLimpo(grupo[0].titulo), nota:grupo[0].nota, livros, mensal:{...mensal,parte:Math.floor(i/12)+1,partes:Math.ceil(grupo.length/12)} });
    }
  }
  if (mensal.generos.length || mensal.autor) telas.push({ id: "genero", cor: "rosa", sobre: "entre gêneros e autorias", mensal });
  const resenhas = margensDoMes(todos, ed).resenhas.filter(r => !r.livro.resenhaSpoiler);
  const escolhida = resenhas.find(r => favoritos.some(f => f.id === r.livro.id)) ?? resenhas[0];
  if (escolhida) telas.push({ id: "escrito", cor: "neutro", sobre: "nas margens", escrito: cortar(escolhida.texto, 180), texto: tituloLimpo(escolhida.livro.titulo), livros: [escolhida.livro], mensal });
  telas.push(resumoMes(ed, mensal));
  return telas;
}

/** o que vem de fora dos números de livros: o tempo no foco */
export type ExtrasDoAno = { favoritosPerfil?: readonly string[]; autoriasAnteriores?: string[]; minutosFoco?: number; sessoesFoco?: number; selos?: number; desafios?: number; horas?: number[]; sequencia?: number };
const horas = (min: number) => (min < 60 ? `${min} min` : `${numero(Math.round(min / 60))} ${Math.round(min / 60) === 1 ? "hora" : "horas"}`);


/** nomes de perfil por gênero: sempre substantivos, para servir a qualquer pessoa */
countries.registerLocale(pt);
const PERFIS_GENERO: [RegExp, string][] = [
  [/romanc/i, "Coração à flor da pele"], [/fantas/i, "Morador de outros mundos"], [/fic[cç][aã]o cient|sci/i, "Cometa entre galáxias"], [/suspense|thriller|policial|mist[eé]rio/i, "Faro para mistérios"],
  [/terror|horror/i, "Sombra na estante"], [/poesia|poema/i, "Versos no bolso"], [/biograf|mem[oó]ria/i, "Memória viva"], [/hist[oó]ri/i, "Relíquia do tempo"],
  [/aventura/i, "Bússola inquieta"], [/autoajuda|desenvolvimento/i, "Farol por dentro"], [/cl[aá]ssic/i, "Biblioteca de afetos"],
];
const perfilDoGenero = (g: string) => PERFIS_GENERO.find(([r]) => r.test(g))?.[1] ?? "Constelação de histórias";
const PERIODOS = ["Madrugada", "Manhã", "Tarde", "Noite"];

function resumoAno(n: Numeros, extras: ExtrasDoAno, v: Numeros): Tela {
  const indicadores = [{ valor: numero(n.total), rotulo: "livros lidos" }];
  if (n.paginasConhecidas) indicadores.push({ valor: numero(n.paginas), rotulo: n.paginasConhecidas < n.total ? "páginas conhecidas" : "páginas" });
  if (n.media !== null) indicadores.push({ valor: n1(n.media), rotulo: "nota média" });
  if (n.meta) indicadores.push({ valor: `${numero(Math.round(n.total / n.meta * 100))}%`, rotulo: "da meta anual" });
  else if (extras.minutosFoco) indicadores.push({ valor: horas(extras.minutosFoco), rotulo: "tempo no foco" });
  const destaques = [];
  const comPag = v.lidos.map(l => ({ l, p: paginasDoLivro(l) })).filter((x): x is { l: LivroSalvo; p: number } => !!x.p).sort((a, b) => a.p - b.p);
  if (comPag.length >= 2) destaques.push({ rotulo: "mais longo e mais curto", valor: `${numero(comPag[comPag.length - 1].p)} e ${numero(comPag[0].p)} págs` });
  if (v.livroDoAno) {
    const empates = v.lidos.filter(l => l.nota === v.livroDoAno!.nota);
    destaques.push({ rotulo: "maior nota", valor: empates.length > 1 ? `${n1(v.livroDoAno.nota!)} · ${contar(empates.length)}` : tituloLimpo(v.livroDoAno.titulo) });
  }
  const genero = lider(n.generos.filter(g => g.nome !== "sem gênero"));
  if (genero) destaques.push({ rotulo: "gênero mais lido", valor: genero });
  const meses = n.porMes.filter(m => m.livros && m.livros === n.maisForte?.livros);
  if (meses.length === 1) destaques.push({ rotulo: "mês mais lido", valor: meses[0].mes });
  else {
    const autor = lider(v.autores);
    if (autor) destaques.push({ rotulo: "autoria mais lida", valor: autor });
  }
  // a ficha do ano (o resumo editorial)
  const metricas = [{ valor: numero(n.total), rotulo: n.total === 1 ? "livro lido" : "livros lidos" }];
  if (n.paginasConhecidas) metricas.push({ valor: numero(n.paginas), rotulo: "páginas" });
  if (n.media !== null) metricas.push({ valor: n1(n.media), rotulo: "nota média" });
  const totalAutorias = new Set(n.lidos.map(l => l.autor.trim().toLocaleLowerCase("pt-BR")).filter(Boolean)).size;
  metricas.push({ valor: numero(totalAutorias), rotulo: totalAutorias === 1 ? "autoria" : "autorias" });
  const maiorNota = Math.max(0, ...v.lidos.map(l => l.nota ?? 0));
  const empatados = maiorNota > 0 ? v.lidos.filter(l => l.nota === maiorNota) : [];
  const melhores = empatados.slice().sort((a, b) => tituloLimpo(a.titulo).localeCompare(tituloLimpo(b.titulo), "pt-BR")).map(l => ({ livro: l, nota: maiorNota }));
  // os mesmos marcantes da Jornada (a maior nota já aparece nas melhores leituras)
  const recordes: FichaAno["recordes"] = marcantesDoAno(v).filter(d => d.rotulo !== "maior nota").map(d => ({ rotulo: d.rotulo.charAt(0).toUpperCase() + d.rotulo.slice(1), livro: d.livro, livros: d.livros, valor: d.valor }));
  const fd: FichaAno["destaques"] = [];
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  if (meses.length === 1) fd.push({ rotulo: "melhor mês", valor: cap(meses[0].mes), sub: contar(meses[0].livros) });
  else if (meses.length > 1) fd.push({ rotulo: "melhores meses", valor: meses.length <= 2 ? `${cap(meses[0].mes)} e ${meses[1].mes}` : meses.length === 3 ? meses.map(m => m.mes.slice(0, 3)).join(" · ") : `${meses.slice(0, 3).map(m => m.mes.slice(0, 3)).join(" · ")} e +${meses.length - 3}`, sub: `${contar(meses[0].livros)} em cada` });
  const conhecidos = n.generos.filter(g => g.nome !== "sem gênero");
  const gTop = conhecidos[0];
  if (gTop) fd.push({ rotulo: "gênero do ano", valor: juntar(conhecidos.filter(g=>g.qtd===gTop.qtd).map(g=>g.nome)), sub: contar(gTop.qtd) });
  const aTop = v.autores[0];
  if (aTop?.nome && aTop.qtd > 1) fd.push({ rotulo: "autoria mais lida", valor: juntar([...new Set(v.lidos.map(l=>l.autor).filter(Boolean))].filter(a=>v.lidos.filter(l=>l.autor===a).length===aTop.qtd).map(nomeDePessoa)), sub: contar(aTop.qtd) });
  const comPais = n.lidos.filter(l => l.autoriaPais?.nome);
  const nPaises = new Set(comPais.map(l => (/Grã-Bretanha|^Reino Unido/i.test(l.autoriaPais!.nome) ? "GB" : (l.autoriaPais!.codigo || l.autoriaPais!.nome).toUpperCase()))).size;
  if (nPaises >= 1) fd.push({ rotulo: "países de origem", valor: `${nPaises} ${nPaises === 1 ? "país" : "países"}`, sub: `${comPais.length} ${comPais.length === 1 ? "livro identificado" : "livros identificados"}` });
  const ficha: FichaAno = { ano: n.ano, metricas, melhores, totalMelhores: empatados.length, recordes, destaques: fd.slice(0, 4) };
  return { id: "resumo", cor: "vinho", sobre: "meu ano em livros", titulo: String(n.ano), resumo: { indicadores, destaques }, livros: [...v.maisAmados, ...v.lidos.filter(l => !v.maisAmados.includes(l))].slice(0, 5), celeste: { ficha, lombadas: [...v.maisAmados, ...v.lidos.filter(l => !v.maisAmados.includes(l))].slice(0, 24).map(l => ({ id: l.id, titulo: tituloLimpo(l.titulo), paginas: l.paginas })) } };
}

/** as telas do ano: abre com o ano, passa pelos assuntos que têm dado e fecha olhando para o próximo */
/** `v` = os mesmos números sem os livros ocultos: é dele que saem capas, títulos e nomes */
export function telasDoAno(n: Numeros, extras: ExtrasDoAno = {}, v: Numeros = n): Tela[] {
  if (!n.total) return [];
  const telas: Tela[] = [
    { id: "abertura", cor: "bordo", sobre: "a retrospectiva", titulo: `seu ${n.ano} em livros`, livros: v.lidos.slice(0, 5), celeste: { ano: n.ano } },
    { id: "livros", cor: "amarelo", sobre: `em ${n.ano}, você terminou`, titulo: contar(n.total), livros: v.lidos, celeste: { total: n.total, meta: n.meta } },
  ];
  if (n.meta) {
    const pct = Math.round(n.total / n.meta * 100);
    telas.push({ id: "meta", cor: "rosa", sobre: pct >= 100 ? "você foi além da meta" : "a sua meta de leitura", titulo: `${pct}%`, texto: pct >= 100 ? `${numero(n.total - n.meta)} ${n.total - n.meta === 1 ? "livro" : "livros"} a mais que os ${numero(n.meta)} que você planejou` : `${numero(n.total)} de ${numero(n.meta)} livros`, celeste: { total: n.total, meta: n.meta, pct, alem: Math.max(0, n.total - n.meta) } });
  }
  if (n.paginas) telas.push({
    id: "paginas", cor: "azul", sobre: "foram", titulo: paginas(n.paginas),
    texto: n.paginasConhecidas < n.total ? `somando os ${n.paginasConhecidas} que têm páginas registradas` : n.paginasPorLivro ? `${numero(n.paginasPorLivro)} páginas por livro, em média` : undefined,
    livros: v.maisLongo ? [v.maisLongo] : undefined, celeste: { paginas: n.paginas },
  });
  // o ano em capas: só vale quando dá mosaico (6 ou mais livros)
  if (v.lidos.length >= 6) telas.push({ id: "mosaico", cor: "rosa", sobre: "o seu ano, capa por capa", titulo: "tudo o que você leu.", livros: [...v.lidos].sort((a, b) => (a.lidoEm ?? "9999").localeCompare(b.lidoEm ?? "9999")) });
  if (n.maisForte?.livros) {
    const cheios = n.porMes.filter(m=>m.livros === n.maisForte!.livros).map(m=>m.mes);
    telas.push({ id: "mes", cor: "verde", sobre: "o ritmo de leitura",
      titulo: cheios.length === 1 ? `${cheios[0]} foi seu mês.` : cheios.length <= 3 ? juntar(cheios) : "seu ritmo mês a mês",
      texto: cheios.length <= 3 ? `${contar(n.maisForte.livros)}${cheios.length > 1 ? " em cada" : " nesse mês"}` : undefined,
      celeste: { meses: n.porMes, total: n.total },
    });
  }
  if (v.lidos.length >= 4) {
    const porMesCapas = n.porMes.map((m, i) => ({ mes: m.mes, livros: v.lidos.filter(l => !l.lidoSoAno && l.lidoEm && Number(l.lidoEm.slice(5,7)) - 1 === i).map(l => ({ id: l.id, titulo: l.titulo, capa: l.capa, nota:l.nota, autor:l.autor })) }));
    const hoje = new Date();
    const ultimo = n.ano === hoje.getFullYear() ? hoje.getMonth() : 11;
    const ate = Math.max(ultimo, porMesCapas.reduce((u, m, i) => (m.livros.length ? i : u), 0));
    if (porMesCapas.some(m => m.livros.length)) telas.push({ id: "meses", cor: "azul", sobre: `${numero(n.total)} ${n.total === 1 ? "livro" : "livros"} em ${n.ano}, capa por capa`, titulo: "cada mês, uma estante.", celeste: { mesesCapas: porMesCapas.slice(0, ate + 1) } });
  }
  const comDias = v.lidos.map(l => ({ l, d: diasDeLeitura(l) })).filter((x): x is { l: LivroSalvo; d: number } => x.d !== null).sort((a, b) => a.d - b.d);
  if (comDias.length >= 2 && comDias[0].d < comDias[comDias.length - 1].d) {
    const rapido = comDias[0], lento = comDias[comDias.length - 1];
    telas.push({ id: "devorado", cor: "amarelo", sobre: "o livro que você devorou", titulo: juntar(comDias.filter(x=>x.d===rapido.d).map(x=>tituloLimpo(x.l.titulo))), texto: `no outro extremo: ${juntar(comDias.filter(x=>x.d===lento.d).map(x=>tituloLimpo(x.l.titulo)))} · ${numero(lento.d)} dias`, livros: comDias.filter(x=>x.d===rapido.d).map(x=>x.l), celeste: { dias: rapido.d } });
  }
  const generos = n.generos.filter(g => g.nome !== "sem gênero");
  if (generos.length) {
    const primeiro = lider(generos);
    const principais = generos.slice(0, 4);
    const outros = new Set(generos.slice(4).map(g => g.nome));
    const mini = ({ id, titulo, capa }: LivroSalvo) => ({ id, titulo, capa });
    const dados: GrupoDeCapas[] = principais.map(g => ({ ...g, livros: v.lidos.filter(l => generoDoLivro(l) === g.nome).map(mini) }));
    const resto = generos.slice(4).reduce((s,g)=>s+g.qtd,0);
    if (resto) dados.push({ nome: "outros gêneros", qtd: resto, livros: v.lidos.filter(l => outros.has(generoDoLivro(l) ?? "")).map(mini) });
    if (primeiro) telas.push({ id: "perfilgenero", cor: "rosa", sobre: "seu gênero favorito", titulo: perfilDoGenero(primeiro), texto: `${contar(generos[0].qtd)} de ${primeiro}`, celeste: { perfil: { arte: perfilDoGenero(primeiro) === "Coração à flor da pele" ? "coracao" : "constelacao", antes: "Seu gênero favorito te torna…" } } });
    telas.push({ id: "genero", cor: "rosa", sobre: "os gêneros do ano", titulo: primeiro ?? "seus gêneros",
      texto: primeiro ? contar(generos[0].qtd) : undefined,
      celeste: {generos: dados},
    });
  }
  const autores = [...new Set(v.lidos.map(l=>l.autor).filter(Boolean))].map(nome=>({nome,livros:v.lidos.filter(l=>l.autor===nome)})).sort((a,b)=>b.livros.length-a.livros.length);
  const topAutores = autores.filter(a=>a.livros.length===autores[0]?.livros.length && a.livros.length>1);
  if (topAutores.length === 1) {
    const a=topAutores[0];
    telas.push({id:"perfilautor",cor:"neutro",sobre:"sua relação com autorias",titulo:`Sob o feitiço de ${nomeDePessoa(a.nome)}`,texto:`${contar(a.livros.length)} da mesma autoria`,celeste:{perfil:{arte:"pilha",antes:"Pelas autorias que te acompanharam, você é…"}}});
  }
  for (const [j,a] of topAutores.entries()) {
    for(let i=0;i<a.livros.length;i+=12) telas.push({id:"autor"+(j||i?j*100+i/12+1:""),cor:"neutro",sobre:topAutores.length>1?"autoria mais lida · empate":"quem você mais leu",titulo:nomeDePessoa(a.nome),texto:contar(a.livros.length)+" da mesma autoria",livros:a.livros.slice(i,i+12),celeste:{total:a.livros.length}});
  }
  // um país só, mesmo escrito de dois jeitos (“Reino Unido” e “Reino Unido da Grã-Bretanha e Irlanda”)
  const mapaPaises = new Map<string, PaisRetrospectiva>();
  for (const l of v.lidos) {
    const p = l.autoriaPais;
    if (!p?.nome) continue;
    const gb = /Grã-Bretanha|^Reino Unido|^Inglaterra|^Escócia|^País de Gales/i.test(p.nome);
    const codigo = gb ? "GB" : (p.codigo?.toUpperCase() || countries.getAlpha2Code(p.nome, "pt") || undefined);
    const nome = gb ? "Reino Unido" : p.nome;
    const k = codigo ?? nome.toLowerCase();
    const x = mapaPaises.get(k) ?? { nome, qtd: 0, codigo, livros: [] };
    x.qtd++;
    x.livros.push(l);
    if (nome.length < x.nome.length) x.nome = nome;
    mapaPaises.set(k, x);
  }
  const listaPaises = [...mapaPaises.values()].sort((a, b) => b.qtd - a.qtd);
  if (mapaPaises.size >= 2) telas.push({ id: "perfilmundo", cor: "azul", sobre: "seu passaporte literário", titulo: mapaPaises.size >= 6 ? "Cidadania do mundo" : "Passaporte de papel", texto: `${mapaPaises.size} países em ${contar(n.total)}`, celeste: { perfil: { arte: "globo", antes: "Pelas histórias que cruzaram fronteiras, você é…" } } });
  if (mapaPaises.size >= 1) telas.push({ id: "paises", cor: "azul", sobre: "a volta ao mundo em livros", titulo: `${mapaPaises.size} ${mapaPaises.size===1?"país":"países"}`, texto: "de onde vieram as autorias que você leu", celeste: { paises: listaPaises } });
  const comGenero = v.lidos.filter(l => l.autoriaGenero);
  if (comGenero.length >= 3) {
    const mulheres = comGenero.filter(l => l.autoriaGenero === "feminina").length;
    if (mulheres > 0) {
      const pct = Math.round(mulheres / comGenero.length * 100);
      telas.push({ id: "perfilvozes", cor: "rosa", sobre: "as vozes do seu ano", titulo: pct >= 50 ? "Coro de mulheres" : "Coro de muitas vozes", texto: `${numero(mulheres)} de ${contar(comGenero.length)} com autoria feminina`, celeste: { perfil: { arte: "fogos", antes: "As vozes que mais te acompanharam revelam…" } } });
      telas.push({ id: "mulheres", cor: "rosa", sobre: "por quê: autoras", titulo: `${numero(mulheres)} ${mulheres === 1 ? "livro escrito" : "livros escritos"} por mulheres.`, texto: `${pct}% das leituras com autoria identificada`, celeste: { pct, mulheres, total2: comGenero.length } });
    }
  }
  // novas vozes: autorias que você não tinha lido antes do ano (só vale com histórico)
  const anteriores = new Set((extras.autoriasAnteriores ?? []).map(a => a.trim().toLowerCase()));
  if (anteriores.size >= 3) {
    const doAno = [...new Map(v.lidos.filter(l => l.autor).map(l => [l.autor.trim().toLowerCase(), l])).entries()];
    const novas = doAno.filter(([a]) => !anteriores.has(a));
    if (doAno.length >= 3 && novas.length) telas.push(
      { id: "perfildescobertas", cor: "azul", sobre: "seu jeito de descobrir", titulo: novas.length / doAno.length >= 0.6 ? "Rumo ao desconhecido" : "Porto seguro", texto: `${numero(novas.length)} de ${numero(doAno.length)} autorias são novas para você`, celeste: { perfil: { arte: "cometa", antes: "Seu jeito de descobrir autorias revela…" } } },
      { id: "novasvozes", cor: "amarelo", sobre: "por quê: novas vozes", titulo: `${numero(novas.length)} ${novas.length === 1 ? "nova voz" : "novas vozes"}.`, texto: `${numero(novas.length)} das ${numero(doAno.length)} autorias lidas foram descobertas neste ano`, celeste: { novas: novas.length, autorias: doAno.length, nomes: novas.map(([, l]) => nomeDePessoa(l.autor)).sort((a, b) => a.localeCompare(b, "pt-BR")) } },
    );
  }
  // épocas: o ano de publicação de cada livro, em décadas
  const comAno = v.lidos.filter(l => l.ano && l.ano > 1000);
  if (comAno.length >= 4 && comAno.length >= v.lidos.length / 2) {
    const mapa = new Map<string, GrupoDeCapas["livros"]>();
    const rotulo = (y: number) => y < 2000 ? "antes de 2000" : y < 2010 ? "2000–2009" : y < 2020 ? "2010–2019" : `2020–${Math.max(2026, n.ano)}`;
    for (const l of comAno) {
      const nome = rotulo(l.ano!);
      const lista = mapa.get(nome) ?? [];
      lista.push({ id: l.id, titulo: l.titulo, capa: l.capa });
      mapa.set(nome, lista);
    }
    const ordem = ["antes de 2000", "2000–2009", "2010–2019"];
    const decadas = [...mapa].map(([nome, livros]) => ({ nome, qtd: livros.length, livros })).sort((a, b) => (ordem.indexOf(a.nome) === -1 ? 9 : ordem.indexOf(a.nome)) - (ordem.indexOf(b.nome) === -1 ? 9 : ordem.indexOf(b.nome)));
    const top = [...decadas].sort((a, b) => b.qtd - a.qtd)[0];
    const velho = Math.min(...comAno.map(l => l.ano!));
    telas.push(
      { id: "perfiltempo", cor: "azul", sobre: "seu perfil no tempo", titulo: decadas.filter(x=>x.qtd===top.qtd).length>1 ? "Entre dois tempos" : top.nome === "antes de 2000" ? "Alma de outros tempos" : top.nome.startsWith("20") && top.nome !== "2000–2009" && top.nome !== "2010–2019" ? "Pé no presente" : "Entre dois tempos", texto: `o livro mais antigo é de ${velho}`, celeste: { perfil: { arte: "telescopio", antes: "Na máquina do tempo literária, você é…" } } },
      { id: "decadas", cor: "azul", sobre: "por quê: décadas", titulo: "suas épocas favoritas.", texto: `${numero(top.qtd)} ${decadas.filter(x=>x.qtd===top.qtd).length>1?"livros em cada época mais lida":"de "+numero(comAno.length)+" livros são de"} ${juntar(decadas.filter(x=>x.qtd===top.qtd).map(x=>x.nome))}`, celeste: { decadas } },
    );
  }
  const extremos = extremosDeNota(v.lidos);
  const favoritos = [...new Map(v.lidos.filter(l=>livroFavoritado(l,extras.favoritosPerfil)).map(l=>[l.id,l])).values()];
  for (const [id, grupo, sobre, nt] of [
    ["favorito", extremos.melhores, "maior nota do ano", extremos.maior],
    ["menornota", extremos.menores, "menor nota do ano", extremos.menor],
    ["favoritados", favoritos, "favoritados do ano", null],
  ] as const) {
    for (let i=0;i<grupo.length;i+=12) {
      telas.push({id:id+(i?i/12+1:""),cor:"rosa",sobre,titulo:grupo.length===1?tituloLimpo(grupo[0].titulo):contar(grupo.length),nota:nt??undefined,livros:grupo.slice(i,i+12),texto:grupo.length>12?`${i/12+1} de ${Math.ceil(grupo.length/12)} · ${contar(grupo.length)}`:nt!==null&&grupo.length>1?"com a mesma nota":undefined});
    }
  }
  const horasDia = extras.horas ?? [];
  const totalSessoes = horasDia.reduce((a, b) => a + b, 0);
  if (totalSessoes >= 3) {
    const pico = horasDia.indexOf(Math.max(...horasDia));
    const periodo = pico < 5 ? "de madrugada" : pico < 12 ? "de manhã" : pico < 18 ? "à tarde" : "à noite";
    const [antes, depois] = [pico < 5 ? 0 : pico < 12 ? 1 : pico < 18 ? 2 : 3, 0];
    void depois;
  }
  // até cinco citações, priorizando os livros mais bem avaliados
  const KICKER_FRASE = ["a frase que ficou", "outra que ficou", "mais um trecho guardado", "palavras que valeram o marca-página", "para reler depois", "ficou sublinhada na memória", "mais uma para guardar", "um trecho a mais"];
  const frases = v.lidos.filter(l => l.citacao?.trim() && (l.nota ?? 0) > 0).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0)).slice(0, 5);
  frases.forEach((l, i) => telas.push({ id: i ? `frase${i + 1}` : "frase", cor: "neutro", sobre: KICKER_FRASE[i % KICKER_FRASE.length], escrito: `“${l.citacao!.trim().replace(/^[“"]+|[”"]+$/g, "")}”`, texto: `${tituloLimpo(l.titulo)}, ${nomeDePessoa(l.autor)}`, livros: [l] }));
  const formatos = n.porFormato.filter(f=>f.qtd>0).map(f=>({nome:f.nome,qtd:f.qtd}));
  if (formatos.length) {
    if (n.semFormato) formatos.push({nome:"sem formato registrado",qtd:n.semFormato});
    const top = n.porFormato.filter(f=>f.qtd>0).sort((a,b)=>b.qtd-a.qtd);
    if (top.length && (top.length === 1 || top[0].qtd > top[1].qtd)) {
      const id = top[0].id;
      telas.push({ id: "perfilformato", cor: "oliva", sobre: "seu formato favorito", titulo: id === "audio" ? "Histórias no ouvido" : id === "ebook" ? "Alma de tela" : "Alma de papel", texto: `${contar(top[0].qtd)} em ${top[0].nome}`, celeste: { perfil: { arte: id === "audio" ? "fones" : id === "ebook" ? "tablet" : "constelacao", antes: "Pelo seu jeito de ler, você é…" } } });
    }
    telas.push({id:"formatos",cor:"oliva",sobre:"os formatos do ano",titulo:"histórias em todo formato",texto:contar(n.total),celeste:{formatos}});
  }
  for (const [j, d] of marcantesDoAno(v).filter(x=> !["maior nota","menor nota"].includes(x.rotulo)).entries()) {
    for (let i=0;i<d.livros.length;i+=12) telas.push({id:`recorde${j*100+i/12+1}`,cor:"amarelo",sobre:d.rotulo,titulo:d.valor,texto:d.livros.length>1?`${contar(d.livros.length)} empatados`:tituloLimpo(d.livro.titulo),livros:d.livros.slice(i,i+12)});
  }
  telas.push(resumoAno(n, extras, v));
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

