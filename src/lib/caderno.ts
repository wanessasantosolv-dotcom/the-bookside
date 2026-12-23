/**
 * Caderno de leitura — dados e paginação (puro, sem React).
 *
 * Um journal de papel que já nasce montado com a estante: os meses, os lidos e
 * os próximos. O que a pessoa escreve sobre um livro abre ao tocar na capa dele.
 * Nada é inventado: sem data, sem nota ou sem texto, o campo não aparece.
 * As linhas têm capacidade fixa, então a mesma paginação vale no celular
 * (uma folha), no computador (duas) e no PDF.
 */
import { diaDaData } from "@/lib/datas";
import { registrosUnicos } from "@/lib/leituras";
import type { FormatoLivro, LivroSalvo } from "@/lib/perfil-store";

export const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/** uma leitura concluída: o livro + a execução (a atual ou uma releitura guardada) */
export type Leitura = {
  chave: string;
  livro: LivroSalvo;
  numero: number;
  iniciadoEm?: string;
  lidoEm?: string;
  soAno?: boolean;
  soMes?: boolean;
  nota?: number;
  formato?: FormatoLivro;
  releitura: boolean;
};

/** as páginas gerais do ano; a mesma paginação vale na tela e no PDF */
export type ModeloJournal = "livre" | "prioridades" | "favoritos" | "frases" | "mes" | "meta" | "sagas" | "bingo";
export type PaginaJournal = { id: string; modelo: ModeloJournal; titulo: string; texto: string; livros: string[];
  /** favoritos e quero ler: a página se preenche sozinha com a estante (padrão); false quando a pessoa escolhe os livros */
  auto?: boolean; meta?: number; mes?: number; marcados?: number[]; desafios?: string[]; quantidade?: number; colunas?: 2 | 3; periodoMeta?: "ano" | "mes"; papel?: "liso" | "pautado" | "pontilhado" };
export const MODELOS_JOURNAL: Record<ModeloJournal, string> = { livre: "Página livre", prioridades: "Quero muito ler", favoritos: "Meu cantinho 5 estrelas", frases: "Palavras que ficaram", mes: "Meu mês em livros", meta: "Minha meta do ano", sagas: "Minhas sagas", bingo: "Bingo literário" };
export type Folha =
  | { id: string; tipo: "journal"; pagina: PaginaJournal }
  | { id: string; tipo: "rosto"; fotos: LivroSalvo[]; estilo?: EstiloAbertura }
  | { id: string; tipo: "mes"; mes: number }
  | { id: string; tipo: "lidos"; leituras: Leitura[]; primeira: boolean; ultima: boolean }
  | { id: string; tipo: "proximas"; livros: LivroSalvo[]; de: number; auto?: boolean }
  | { id: string; tipo: "livro"; livro: LivroSalvo; leitura?: Leitura; parte: number; itens: ItemDoLivro[] };

/** o que vai escrito na página de um livro: uma anotação ou uma frase guardada */
export type ItemDoLivro = { tipo: "nota" | "frase"; texto: string; pagina?: number };

/** quantas letras cabem numa linha à mão, e quantas linhas na primeira folha e nas seguintes */
export const LETRAS_POR_LINHA = 39;
export const LINHAS_DA_PAGINA = { primeira: 9, seguinte: 16 };

/** linhas que um texto ocupa, quebrando por palavras como a folha quebra */
export function linhasDe(texto: string): string[] {
  const linhas: string[] = [];
  for (const paragrafo of texto.split("\n")) {
    let linha = "";
    for (let palavra of paragrafo.split(/\s+/).filter(Boolean)) {
      while (palavra.length > LETRAS_POR_LINHA) {
        if (linha) { linhas.push(linha); linha = ""; }
        linhas.push(palavra.slice(0, LETRAS_POR_LINHA));
        palavra = palavra.slice(LETRAS_POR_LINHA);
      }
      if (linha && linha.length + 1 + palavra.length > LETRAS_POR_LINHA) { linhas.push(linha); linha = palavra; }
      else linha = linha ? `${linha} ${palavra}` : palavra;
    }
    if (linha) linhas.push(linha);
  }
  return linhas;
}

/** reparte o que foi escrito em folhas; um texto maior que o espaço continua na próxima */
export function repartirItens(itens: ItemDoLivro[]): ItemDoLivro[][] {
  const folhas: ItemDoLivro[][] = [[]];
  let livres = LINHAS_DA_PAGINA.primeira;
  for (const item of itens) {
    let linhas = linhasDe(item.texto);
    while (linhas.length) {
      // uma linha em branco separa um item do anterior
      if (folhas.at(-1)!.length) livres -= 1;
      if (livres < 1) { folhas.push([]); livres = LINHAS_DA_PAGINA.seguinte; }
      const cabem = linhas.slice(0, livres);
      linhas = linhas.slice(livres);
      // o "p. 210" do fim pode descer para uma linha só dele
      livres -= cabem.length + (!linhas.length && item.pagina && cabem.at(-1)!.length > LETRAS_POR_LINHA - 8 ? 1 : 0);
      folhas.at(-1)!.push({ ...item, texto: cabem.join(" "), pagina: linhas.length ? undefined : item.pagina });
      if (linhas.length) livres = 0;
    }
  }
  return folhas;
}

/**
 * A página de cada livro do ano que tem algo seu: anotação, frase guardada ou foto.
 * Primeiro os terminados, na ordem em que foram lidos, depois os que estão em leitura.
 * É particular: quem visita não recebe estas folhas.
 */
export function paginasDosLivros(d: { livros: LivroSalvo[]; leituras: Leitura[]; prefs: PreferenciasCaderno; ano: string }): Folha[] {
  const atual = d.ano === String(new Date().getFullYear());
  const doAno = [...d.leituras.map((l) => l.livro), ...(atual ? d.livros.filter((l) => l.status === "lendo") : [])];
  const vistos = new Set<string>();
  return doAno.flatMap((livro): Folha[] => {
    if (vistos.has(livro.id)) return [];
    vistos.add(livro.id);
    const itens: ItemDoLivro[] = [
      ...(d.prefs.anotacoes?.[livro.id] ?? []).map((n): ItemDoLivro => ({ tipo: "nota", texto: n.texto, pagina: n.pagina })),
      ...(livro.trechos ?? []).map((t): ItemDoLivro => ({ tipo: "frase", texto: t.texto, pagina: t.pagina })),
    ].filter((x) => x.texto.trim()).sort((a, b) => (a.pagina ?? Infinity) - (b.pagina ?? Infinity));
    if (!itens.length && !d.prefs.fotos?.[livro.id]) return [];
    // numa releitura, a folha mostra a mais recente do ano
    const leitura = d.leituras.filter((l) => l.livro.id === livro.id).at(-1);
    return repartirItens(itens).map((parte, i) => ({ id: i ? `livro:${livro.id}:${i + 1}` : `livro:${livro.id}`, tipo: "livro", livro, leitura, parte: i + 1, itens: parte }));
  });
}

function dataLeitura(lidoEm: string | undefined) {
  return diaDaData(lidoEm) ?? "";
}

/** as leituras concluídas num ano, em ordem cronológica, numeradas (#1, #2…) */
export function leiturasDoAno(livros: LivroSalvo[], ano: string): Leitura[] {
  const todas: Omit<Leitura, "numero">[] = [];
  for (const l of livros) {
    for (const [i, r] of (l.releituras ?? []).entries()) {
      if (dataLeitura(r.lidoEm).startsWith(ano)) todas.push({ chave: `${l.id}#r${i}`, livro: l, iniciadoEm: r.iniciadoEm, lidoEm: r.lidoEm, soAno: r.lidoSoAno, soMes: r.lidoSoMes, nota: r.nota, formato: r.formato, releitura: false });
    }
    if (l.status === "lido" && dataLeitura(l.lidoEm).startsWith(ano)) {
      todas.push({ chave: l.id, livro: l, iniciadoEm: l.iniciadoEm, lidoEm: l.lidoEm, soAno: l.lidoSoAno, soMes: l.lidoSoMes, nota: l.nota, formato: l.formato, releitura: (l.releituras?.length ?? 0) > 0 });
    }
  }
  // datas só com ano vão para o fim do ano; só com mês, para o fim do mês
  const ordem = (x: Omit<Leitura, "numero">) => (x.soAno ? `${ano}-12-32` : x.soMes ? `${dataLeitura(x.lidoEm).slice(0, 7)}-32` : dataLeitura(x.lidoEm));
  return todas.sort((a, b) => ordem(a).localeCompare(ordem(b))).map((x, i) => ({ ...x, numero: i + 1 }));
}

/** anos com alguma leitura registrada (mais o atual), do mais recente ao mais antigo */
export function anosDoCaderno(livros: LivroSalvo[]): string[] {
  const s = new Set<string>([String(new Date().getFullYear())]);
  for (const l of livros) {
    if (l.status === "lido" && l.lidoEm) s.add(dataLeitura(l.lidoEm).slice(0, 4));
    for (const r of l.releituras ?? []) if (r.lidoEm) s.add(dataLeitura(r.lidoEm).slice(0, 4));
  }
  return [...s].sort().reverse();
}

const fatiar = <T,>(xs: T[], n: number): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

const diaLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const diaDe = (iso?: string) => (iso ? (iso.length === 10 ? iso : diaLocal(new Date(iso))) : "");

/** o que foi lido em cada dia do mês: quem terminou vem primeiro */
export function diasDoMes(livros: LivroSalvo[], leituras: Leitura[], ano: string, mes: number) {
  const prefixo = `${ano}-${String(mes + 1).padStart(2, "0")}-`;
  const dias = new Map<number, { livros: LivroSalvo[]; terminou: boolean }>();
  const por = (dia: string, l: LivroSalvo, terminou: boolean) => {
    if (!dia.startsWith(prefixo)) return;
    const d = dias.get(Number(dia.slice(8, 10))) ?? { livros: [], terminou: false };
    if (!d.livros.some((x) => x.id === l.id)) d.livros.push(l);
    d.terminou ||= terminou;
    dias.set(Number(dia.slice(8, 10)), d);
  };
  for (const x of leituras) if (!x.soAno && !x.soMes) por(diaDe(x.lidoEm), x.livro, true);
  for (const l of registrosUnicos(livros)) for (const dia of l.diasLeitura ?? []) por(dia.slice(0, 10), l, false);
  return dias;
}

/** todas as folhas do ano: o rosto, os meses com leitura, os lidos e os próximos */
export function montarFolhas(d: { livros: LivroSalvo[]; leituras: Leitura[]; proximas: LivroSalvo[]; proximasAuto?: boolean; ano: string; paginas?: Folha[] }): Folha[] {
  const hoje = new Date();
  const atual = d.ano === String(hoje.getFullYear());
  const lendo = atual ? d.livros.filter((l) => l.status === "lendo") : [];
  const f: Folha[] = [{ id: "rosto", tipo: "rosto", fotos: [lendo[0], d.leituras.at(-1)?.livro, d.leituras.at(-2)?.livro].filter((l): l is LivroSalvo => !!l).filter((l, i, xs) => xs.findIndex((x) => x.id === l.id) === i).slice(0, 2) }];
  for (let mes = 0; mes < 12; mes++) {
    if (!leiturasDoMes(d.leituras, mes).length && !diasDoMes(d.livros, d.leituras, d.ano, mes).size && !(atual && mes === hoje.getMonth())) continue;
    f.push({ id: `mes:${mes + 1}`, tipo: "mes", mes });
  }
  const grupos = d.leituras.length ? fatiar(d.leituras, 16) : [[]];
  if (grupos.at(-1)!.length === 16) grupos.push([]);
  grupos.forEach((leituras, i) => f.push({ id: `lidos:${i + 1}`, tipo: "lidos", leituras, primeira: i === 0, ultima: i === grupos.length - 1 }));
  f.push(...(d.paginas ?? []));
  (d.proximas.length ? fatiar(d.proximas, 7) : [[]]).forEach((livros, i) => f.push({ id: `proximas:${i + 1}`, tipo: "proximas", livros, de: i * 7 + 1, auto: d.proximasAuto }));
  return f;
}

/**
 * Aplica a ordem que a pessoa escolheu. Uma folha automática que nasceu depois (um mês novo,
 * a segunda parte dos lidos) entra ao lado da sua vizinha natural, e não no fim do caderno.
 */
export function ordenarFolhas(base: Folha[], ordem: string[]): Folha[] {
  if (!ordem.length) return base;
  const porId = new Map(base.map((f) => [f.id, f]));
  const saida = ordem.map((id) => porId.get(id)).filter((f): f is Folha => !!f);
  base.forEach((f, i) => {
    if (saida.includes(f)) return;
    if (f.tipo === "journal") return void saida.push(f);
    for (let j = i - 1; j >= 0; j--) {
      const k = saida.indexOf(base[j]);
      if (k >= 0) return void saida.splice(k + 1, 0, f);
    }
    saida.unshift(f);
  });
  return saida;
}

/** o quero ler do caderno: as prioridades escolhidas ou, sem nenhuma, o começo da estante "quero ler" */
export function proximasDoCaderno(livros: LivroSalvo[], prioridades: string[] | undefined): { livros: LivroSalvo[]; auto: boolean } {
  const porId = new Map(livros.map((l) => [l.id, l]));
  const escolhidas = (prioridades ?? []).map((id) => porId.get(id)).filter((l): l is LivroSalvo => !!l);
  if (escolhidas.length) return { livros: escolhidas, auto: false };
  return { livros: livros.filter((l) => l.status === "quero").slice(0, 7), auto: true };
}

const CAMPOS_DA_CAPA = ["capa", "estampa", "capaImagem", "capaItens", "nome", "subtitulo", "semSubtitulo", "etiqueta"] as const;
export type CapaGuardada = Pick<PreferenciasCaderno, (typeof CAMPOS_DA_CAPA)[number]>;

/** a capa de um ano: a que ficou guardada dele (ou do primeiro ano guardado depois), senão a atual */
export function capaDoAno(prefs: PreferenciasCaderno, ano: string): PreferenciasCaderno {
  const guardado = Object.keys(prefs.capas ?? {}).sort().find((a) => a >= ano);
  if (!guardado) return prefs;
  const limpa = { ...prefs };
  for (const c of CAMPOS_DA_CAPA) delete limpa[c];
  return { ...limpa, ...prefs.capas![guardado] };
}

/** antes de mudar a capa num ano novo, guarda a do ano anterior como estava */
export function guardarCapaAnterior(atual: PreferenciasCaderno, mudanca: Partial<PreferenciasCaderno>, anoAtual: number): PreferenciasCaderno["capas"] {
  const anterior = String(anoAtual - 1);
  if (atual.capas?.[anterior] || !CAMPOS_DA_CAPA.some((c) => c in mudanca)) return atual.capas;
  return { ...atual.capas, [anterior]: Object.fromEntries(CAMPOS_DA_CAPA.filter((c) => atual[c] !== undefined).map((c) => [c, atual[c]])) as CapaGuardada };
}

/** as páginas do ano anterior, para recomeçar: mesma estrutura, sem o que era daquele ano */
export function paginasParaOAnoNovo(paginas: PaginaJournal[], novoId: () => string): PaginaJournal[] {
  return paginas.map((p) => ({ ...p, id: `journal:${novoId()}`, texto: "", marcados: [], meta: undefined, livros: p.modelo === "sagas" ? p.livros : [] }));
}

/** sugestão de favorito do mês: a leitura mais bem avaliada (só sugestão, nunca escolha) */
export function sugestaoDoMes(leituras: Leitura[], mes: number): Leitura | undefined {
  return leiturasDoMes(leituras, mes)
    .filter((l) => (l.nota ?? 0) > 0)
    .sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0))[0];
}

export function leiturasDoMes(leituras: Leitura[], mes: number): Leitura[] {
  return leituras.filter((l) => !l.soAno && l.lidoEm && Number(dataLeitura(l.lidoEm).slice(5, 7)) === mes + 1);
}

/** data como se escreve à mão: "27 de nov", "novembro" ou só o ano, conforme o que a pessoa informou */
export function dataAMao(iso?: string, soAno?: boolean, soMes?: boolean) {
  if (!iso) return "";
  const dia = diaDe(iso);
  const mes = MESES[Number(dia.slice(5, 7)) - 1]?.toLowerCase() ?? "";
  return soAno ? dia.slice(0, 4) : soMes ? mes : `${Number(dia.slice(8, 10))} de ${mes.slice(0, 3)}`;
}

/* ───────── personalização (salva no perfil, sincroniza entre aparelhos) ───────── */

export type CapaCaderno = { id: string; nome: string; fundo: string; tinta: string };
export const CAPAS: CapaCaderno[] = [
  { id: "bordo", nome: "Vinho", fundo: "#692536", tinta: "#F6F0E5" },
  { id: "rosa", nome: "Rosa", fundo: "#D898A9", tinta: "#38252C" },
  { id: "azul", nome: "Azul", fundo: "#5F73AD", tinta: "#F6F0E5" },
  { id: "verde", nome: "Verde", fundo: "#59634F", tinta: "#F6F0E5" },
  { id: "ameixa", nome: "Ameixa", fundo: "#38252C", tinta: "#F1DFA0" },
  { id: "marinho", nome: "Marinho", fundo: "#1F3A5F", tinta: "#F6F0E5" },
  { id: "musgo", nome: "Musgo", fundo: "#4B5D3E", tinta: "#F6F0E5" },
  { id: "algodao", nome: "Algodão", fundo: "#F5A5C6", tinta: "#38252C" },
  { id: "coral", nome: "Coral", fundo: "#F47861", tinta: "#38252C" },
  { id: "conhaque", nome: "Conhaque", fundo: "#C17F41", tinta: "#38252C" },
  { id: "kraft", nome: "Kraft", fundo: "#C9A36B", tinta: "#38252C" },
  { id: "couro", nome: "Couro", fundo: "#5A3A2E", tinta: "#F6F0E5" },
  { id: "creme", nome: "Creme", fundo: "#EBDDC4", tinta: "#692536" },
  { id: "chartreuse", nome: "Chartreuse", fundo: "#DFDC51", tinta: "#38252C" },
  { id: "manteiga", nome: "Manteiga", fundo: "#FBDB91", tinta: "#38252C" },
];
/** as capas estampadas de antes viram a lisa da mesma cor */
export const capaDe = (id?: string) => CAPAS.find((c) => c.id === id?.split("-")[0]) ?? CAPAS[0];

export type AnotacaoCaderno = { id: string; texto: string; pagina?: number; em: string };
/** algo colado numa folha; x e y em % da folha, r em graus */
export const BINGO_JOURNAL = ["Livro de estreia","Autora nacional","Mais de 400 páginas","Indicação de amigo","Livro ilustrado","Releitura","Novo gênero","Livro da estante","Final surpreendente"];
/** a moldura de uma foto colada: o template onde a foto entra */
export type MolduraFoto = "polaroid" | "redonda" | "arco" | "quadrada";
export const MOLDURAS: { id: MolduraFoto; nome: string }[] = [{ id: "polaroid", nome: "polaroid" }, { id: "redonda", nome: "redonda" }, { id: "arco", nome: "arco" }, { id: "quadrada", nome: "quadrada" }];
/** cores do post-it */
export const CORES_POSTIT = [{ cor: "#f1dfa0", nome: "amarelo" }, { cor: "#ecc3cc", nome: "rosa" }, { cor: "#c9d3ee", nome: "azul" }, { cor: "#d5e3bd", nome: "verde" }, { cor: "#f6cfa8", nome: "laranja" }, { cor: "#ddd0ee", nome: "lilás" }];
export type Colado = { id: string; tipo: "estrela" | "fita" | "adesivo" | "bilhete" | "simbolo" | "foto" | "texto"; imagem?: string; tamanho?: number; cor: string; x: number; y: number; r: number; texto?: string; moldura?: MolduraFoto };

/** modelos que se preenchem e se atualizam sozinhos conforme a estante muda */
export const MODELOS_VIVOS: ModeloJournal[] = ["favoritos", "prioridades", "mes", "meta"];

/** os jeitos de abrir o caderno: a primeira página e, se a pessoa quiser, uma segunda */
export type EstiloAbertura = "polaroides" | "exlibris" | "sumario" | "carta" | "numeros";
export const ESTILOS_ABERTURA: { id: EstiloAbertura; nome: string; descricao: string }[] = [
  { id: "polaroides", nome: "polaroides", descricao: "o que você está lendo e o último lido, em fotos" },
  { id: "exlibris", nome: "ex libris", descricao: "o carimbo de dono do livro, com seu nome e o ano" },
  { id: "sumario", nome: "sumário", descricao: "o índice do caderno, para ir direto a cada página" },
  { id: "carta", nome: "carta para mim", descricao: "uma carta sua para reler em dezembro" },
  { id: "numeros", nome: "o ano em números", descricao: "o ano em contorno e a estante que vai colorindo" },
];

export type PreferenciasCaderno = {
  /** como o caderno abre: a primeira página e uma segunda opcional */
  abertura?: { primeira?: EstiloAbertura; segunda?: EstiloAbertura | "nenhuma" };
  /** ano → a carta que a pessoa escreveu para ela mesma */
  cartas?: Record<string, string>;
  paginas?: Record<string, PaginaJournal[]>;
  ordem?: Record<string, string[]>;
  ocultas?: Record<string, string[]>;
  titulos?: Record<string, string>;
  estampa?: "lisa" | "estrelas" | "quadriculada" | "flores" | "bolinhas" | "listras" | "noite" | "aquarela";
  nome?: string;
  /** o que aparece embaixo do nome na etiqueta da capa; vazio mostra o ano */
  subtitulo?: string;
  /** esconde a linha de baixo da etiqueta (ano ou subtítulo) */
  semSubtitulo?: boolean;
  /** cor, letra e posição da etiqueta da capa */
  etiqueta?: { cor?: "creme" | "rosa" | "manteiga" | "azul" | "vinho"; letra?: "serifa" | "manuscrita" | "moderna"; lugar?: "cima" | "meio" | "baixo" };
  capa?: string;
  /** o caderninho aparece no perfil por padrão; false = a pessoa escondeu */
  publico?: boolean;
  /** o papel de todas as páginas: pautado, quadriculado… e a cor */
  papel?: PapelCaderno;
  /** foto da galeria cobrindo a capa inteira */
  capaImagem?: string;
  /** adesivos, fitas, textos e fotos colados por cima da capa (x e y em % da capa) */
  capaItens?: Colado[];
  /** "2026-03" → id do livro escolhido como favorito do mês */
  favoritos?: Record<string, string>;
  /** livros escolhidos para próximas leituras, na ordem de prioridade (ids da estante) */
  prioridades?: string[];
  /** id do livro → o que a pessoa escreveu no caderno (só ela vê) */
  anotacoes?: Record<string, AnotacaoCaderno[]>;
  /** id do livro → foto tirada pela pessoa */
  fotos?: Record<string, string>;
  /** ano → a capa daquele ano, guardada quando a capa muda num ano seguinte */
  capas?: Record<string, CapaGuardada>;
  /** "2026:mes:3" → o que foi colado na folha */
  colados?: Record<string, Colado[]>;
};

export type PapelCaderno = { tipo?: "lisa" | "pautada" | "quadriculada" | "pontilhada" | "listrada"; cor?: string };
export const TIPOS_DE_PAPEL = [
  { id: "lisa", nome: "lisa" }, { id: "pautada", nome: "pautada" }, { id: "quadriculada", nome: "quadriculada" },
  { id: "pontilhada", nome: "pontilhada" }, { id: "listrada", nome: "listrada" },
] as const;
export const CORES_DE_PAPEL = [
  { cor: "", nome: "creme" }, { cor: "#f6d9e0", nome: "rosa" }, { cor: "#d9e5f6", nome: "azul" }, { cor: "#e0ecd3", nome: "verde" },
  { cor: "#f8e9b8", nome: "amarelo" }, { cor: "#e6dcf3", nome: "lilás" }, { cor: "#fbfaf6", nome: "branco" },
] as const;
/** estilo do fundo da folha; os tamanhos são em % para valer em qualquer largura */
export function papelDe(p?: PapelCaderno): import("react").CSSProperties | undefined {
  if (!p || ((!p.tipo || p.tipo === "lisa") && !p.cor)) return undefined;
  const tinta = "#7a8fb866";
  const linha = (c: string, tam: string) => ({ img: `linear-gradient(0deg, ${c} 1px, transparent 1px)`, tam });
  const camadas: { img: string; tam: string }[] = [];
  if (p.tipo === "pautada") { camadas.push(linha(tinta, "100% 4.4%"), { img: "linear-gradient(90deg, transparent 11.5%, #d9807a88 11.5% calc(11.5% + 1.5px), transparent calc(11.5% + 1.5px))", tam: "100% 100%" }); }
  if (p.tipo === "quadriculada") camadas.push(linha(tinta, "100% 4.4%"), { img: `linear-gradient(90deg, ${tinta} 1px, transparent 1px)`, tam: "6.5% 100%" });
  if (p.tipo === "pontilhada") camadas.push({ img: "radial-gradient(circle, #6f7fa699 1.3px, transparent 1.6px)", tam: "6.5% 4.4%" });
  if (p.tipo === "listrada") camadas.push({ img: "linear-gradient(90deg, #ffffff99 50%, transparent 50%)", tam: "10% 100%" });
  const base = "url(/caderno/papel.webp)";
  return {
    backgroundColor: p.cor || undefined,
    backgroundImage: [...camadas.map((c) => c.img), base].join(","),
    backgroundSize: [...camadas.map((c) => c.tam), "auto"].join(","),
    backgroundBlendMode: [...camadas.map(() => "normal"), p.cor ? "multiply" : "normal"].join(","),
  };
}

/** o caderninho é público por padrão: só fica escondido se a pessoa desativou */
export function cadernoPublico<T extends { publico?: boolean }>(prefs?: T | null): prefs is T {
  return !!prefs && prefs.publico !== false;
}
