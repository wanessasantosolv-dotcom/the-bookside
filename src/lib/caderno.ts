/**
 * Caderno de leitura — dados e paginação (puro, sem React).
 *
 * Um journal de papel que já nasce montado com a estante: meses, livros,
 * notas e resenhas. A pessoa escreve, pinta e cola por cima.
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

/** uma linha de anotação do livro: a que a pessoa escreveu no caderno, um trecho, a citação ou a anotação da ficha */
export type Nota = { chave: string; texto: string; pagina?: number; trecho?: boolean };

/** linhas já quebradas: a mesma paginação vale na tela e no PDF */
export type Folha =
  | { id: string; tipo: "rosto"; fotos: LivroSalvo[] }
  | { id: string; tipo: "mes"; mes: number }
  | { id: string; tipo: "livro"; livro: LivroSalvo; leitura?: Leitura; destaque?: string[]; bilhete?: Nota; linhas: string[] }
  | { id: string; tipo: "continua"; livro: LivroSalvo; linhas: string[] }
  | { id: string; tipo: "lidos"; leituras: Leitura[]; primeira: boolean; ultima: boolean }
  | { id: string; tipo: "proximas"; livros: LivroSalvo[]; de: number };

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

/** destaques importados podem ser centenas: o caderno fica com os primeiros */
const MAX_TRECHOS = 30;

export function notasDoLivro(l: LivroSalvo, escritas: AnotacaoCaderno[] = []): Nota[] {
  const out: Nota[] = escritas.map((n) => ({ chave: n.id, texto: n.texto, pagina: n.pagina }));
  if (l.anotacao?.trim()) out.push({ chave: "a", texto: l.anotacao.trim() });
  if (l.citacao?.trim()) out.push({ chave: "c", texto: l.citacao.trim(), trecho: true });
  for (const [i, t] of (l.trechos ?? []).slice(0, MAX_TRECHOS).entries()) {
    if (t.texto?.trim()) out.push({ chave: `t${i}`, texto: t.texto.trim(), pagina: t.pagina, trecho: true });
    if (t.nota?.trim()) out.push({ chave: `n${i}`, texto: t.nota.trim(), pagina: t.pagina });
  }
  return out;
}

/** quebra o texto em linhas de até `max` letras (maiúsculas e letras largas valem mais) */
export function quebrar(texto: string, max: number): string[] {
  const peso = (t: string) => [...t].reduce((s, c) => s + (/[A-ZÀ-ÝmwMW@%]/.test(c) ? 1.6 : 1), 0);
  const linhas: string[] = [];
  for (const par of texto.split(/\n+/)) {
    let atual = "";
    for (let palavra of par.trim().split(/\s+/)) {
      while (peso(palavra) > max) {
        if (atual) linhas.push(atual);
        atual = "";
        const corte = Math.max(1, Math.floor(max / 1.6));
        linhas.push(palavra.slice(0, corte));
        palavra = palavra.slice(corte);
      }
      if (atual && peso(`${atual} ${palavra}`) > max) {
        linhas.push(atual);
        atual = palavra;
      } else atual = atual ? `${atual} ${palavra}` : palavra;
    }
    if (atual) linhas.push(atual);
  }
  return linhas;
}

const LETRAS = 36;
const LINHAS = { lendo: 7, lido: 4, continua: 18 };
const fatiar = <T,>(xs: T[], n: number): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

/** as folhas de um livro: a principal e, se o texto for longo, as continuações */
function folhasDoLivro(livro: LivroSalvo, leitura: Leitura | undefined, escritas: AnotacaoCaderno[]): Folha[] {
  const id = leitura?.chave ?? livro.id;
  const antiga = id.includes("#r");
  const notas = antiga ? [] : notasDoLivro(livro, escritas);
  const resenha = antiga ? "" : (livro.resenha?.trim() ?? "");
  const curta = leitura && resenha ? quebrar(resenha, 21) : [];
  const destaque = curta.length && curta.length <= 4 ? curta : undefined;
  // a primeira anotação curta vira bilhete
  const candidato = leitura ? notas.find((n) => n.texto.length <= 60) : undefined;
  // com frase em destaque e mais anotações, não sobra lugar para ele: vai junto nas linhas
  const bilhete = destaque && notas.length > 1 ? undefined : candidato;
  let linhas: string[] = [];
  if (resenha && !destaque) linhas.push(...quebrar(resenha, LETRAS));
  for (const n of notas) {
    if (n === bilhete) continue;
    if (linhas.length) linhas.push("");
    linhas.push(...quebrar(`${n.trecho ? `“${n.texto}”` : n.texto}${n.pagina ? ` (p. ${n.pagina})` : ""}`, LETRAS));
  }
  const cabem = leitura ? (destaque ? LINHAS.lido : LINHAS.lido + 3) : LINHAS.lendo;
  // por uma ou duas linhas não vale outra folha: tira os respiros
  if (linhas.length > cabem && linhas.filter(Boolean).length <= cabem) linhas = linhas.filter(Boolean);
  return [
    { id: `livro:${id}`, tipo: "livro", livro, leitura, destaque, bilhete, linhas: linhas.slice(0, cabem) },
    ...fatiar(linhas.slice(cabem), LINHAS.continua).map((xs, i): Folha => ({ id: `livro:${id}:${i + 1}`, tipo: "continua", livro, linhas: xs })),
  ];
}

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

/** todas as folhas do ano, na ordem em que a pessoa viveu: o mês e, logo depois, os livros terminados nele */
export function montarFolhas(d: { livros: LivroSalvo[]; leituras: Leitura[]; proximas: LivroSalvo[]; ano: string; anotacoes?: Record<string, AnotacaoCaderno[]> }): Folha[] {
  const hoje = new Date();
  const atual = d.ano === String(hoje.getFullYear());
  const lendo = atual ? d.livros.filter((l) => l.status === "lendo") : [];
  const doLivro = (l: LivroSalvo, x?: Leitura) => folhasDoLivro(l, x, d.anotacoes?.[l.id] ?? []);
  const f: Folha[] = [{ id: "rosto", tipo: "rosto", fotos: [lendo[0], d.leituras.at(-1)?.livro, d.leituras.at(-2)?.livro].filter((l): l is LivroSalvo => !!l).filter((l, i, xs) => xs.findIndex((x) => x.id === l.id) === i).slice(0, 2) }];
  for (let mes = 0; mes < 12; mes++) {
    const terminados = leiturasDoMes(d.leituras, mes);
    if (!terminados.length && !diasDoMes(d.livros, d.leituras, d.ano, mes).size && !(atual && mes === hoje.getMonth())) continue;
    f.push({ id: `mes:${mes + 1}`, tipo: "mes", mes });
    for (const x of terminados) f.push(...doLivro(x.livro, x));
  }
  for (const x of d.leituras) if (x.soAno) f.push(...doLivro(x.livro, x));
  for (const l of lendo) f.push(...doLivro(l));
  const grupos = d.leituras.length ? fatiar(d.leituras, 16) : [[]];
  if (grupos.at(-1)!.length === 16) grupos.push([]);
  grupos.forEach((leituras, i) => f.push({ id: `lidos:${i + 1}`, tipo: "lidos", leituras, primeira: i === 0, ultima: i === grupos.length - 1 }));
  (d.proximas.length ? fatiar(d.proximas, 7) : [[]]).forEach((livros, i) => f.push({ id: `proximas:${i + 1}`, tipo: "proximas", livros, de: i * 7 + 1 }));
  return f;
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
];
/** as capas estampadas de antes viram a lisa da mesma cor */
export const capaDe = (id?: string) => CAPAS.find((c) => c.id === id?.split("-")[0]) ?? CAPAS[0];

export type AnotacaoCaderno = { id: string; texto: string; pagina?: number; em: string };
/** algo colado numa folha; x e y em % da folha, r em graus */
export type Colado = { id: string; tipo: "estrela" | "fita" | "bilhete"; cor: string; x: number; y: number; r: number; texto?: string };

export type PreferenciasCaderno = {
  nome?: string;
  capa?: string;
  /** "2026-03" → id do livro escolhido como favorito do mês */
  favoritos?: Record<string, string>;
  /** livros escolhidos para próximas leituras, na ordem de prioridade (ids da estante) */
  prioridades?: string[];
  /** id do livro → o que a pessoa escreveu no caderno (só ela vê) */
  anotacoes?: Record<string, AnotacaoCaderno[]>;
  /** id do livro → foto tirada pela pessoa */
  fotos?: Record<string, string>;
  /** "2026:mes:3" → o que foi colado na folha */
  colados?: Record<string, Colado[]>;
};
