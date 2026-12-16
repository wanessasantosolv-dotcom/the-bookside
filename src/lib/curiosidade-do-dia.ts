import { tituloLimpo } from "@/lib/titulo-limpo";
import { chaveTitulo } from "@/lib/chave-titulo";
import { curiosidadesDoLivro, type Achado } from "@/lib/curiosidade-do-livro";
import { diaLocal } from "@/lib/datas";

export type Item = { texto: string; livro: string | null; fonte: string; link: string | null };
export type Escolha = Item & { rotulo: string };
type Lido = { titulo: string; autor: string };
type Buscar = (titulo: string, autor: string) => Promise<Achado[]>;
export type RegistroCuriosidade = { dia: number; contexto: string; escolha: Escolha };

const DIA = 86_400_000;
export const numeroDiaLocal = (data = new Date()) => Date.parse(diaLocal(data)) / DIA;
const peso = (t: string) => [...t].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
const identidade = (i: Item) => i.texto.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
const falaDe = (livro: string, titulo: string) => `${chaveTitulo(titulo)} `.startsWith(`${chaveTitulo(livro)} `);
const escritasSobre = (l: Lido, gerais: Item[]) => gerais.filter((c) => c.livro && falaDe(c.livro, l.titulo));
const daWiki = (achados: Achado[], livro: string): Item[] => achados.map((a) => ({ ...a, livro, fonte: "wikipédia" }));
const nomeDe = (i: Item) => i.fonte === "wikipédia" && i.link ? decodeURIComponent(i.link.split("/wiki/")[1] ?? "").replace(/_/g, " ").replace(/\s*\(.*\)$/, "") : i.livro;
/** as mais legais, escolhidas a dedo: histórias curiosas vêm antes dos fatos secos (trechos do texto de cada uma) */
const DESTAQUES = [
  "808 exemplares de Capitães da Areia", "recusado por 12 editoras", "ditou o livro a uma estenógrafa", "trancou as roupas no armário",
  "corvo falante", "ficou cinco", "sumiu por 11 dias", "cachorro de Steinbeck", "fotos de fadas", "anagrama de América",
  "recusou o manuscrito sem nem ler", "folha em branco", "seguiu uma boiada", "congresso de bruxaria", "desafio: numa temporada de chuva",
  "A cachorra Baleia veio primeiro", "caixas de chocolate da Cadbury", "O Último Homem da Europa", "queda de avião no deserto", "doze dias", "seis dias",
];
const ehDestaque = (i: Item) => DESTAQUES.some((d) => i.texto.includes(d));
const sobre = (itens: Item[], titulo: string): Escolha[] => itens.map((i) => ({ ...i, rotulo: `sobre ${tituloLimpo(titulo)}` }));

/** Cache local por conta; a escolha autenticada é confirmada no banco. */
const memoria = new Map<string, RegistroCuriosidade[]>();
const chaveHistorico = (conta: string) => `bookside:curiosidade:historico:v1:${conta}`;
export function lerHistoricoCuriosidades(conta: string): RegistroCuriosidade[] {
  try {
    const dados = JSON.parse(localStorage.getItem(chaveHistorico(conta)) ?? "null");
    if (Array.isArray(dados)) return dados.filter((r) => Number.isFinite(r?.dia) && typeof r.contexto === "string" && typeof r.escolha?.texto === "string" && typeof r.escolha?.rotulo === "string");
  } catch { /* armazenamento indisponível */ }
  return memoria.get(conta) ?? [];
}
export function guardarCuriosidade(conta: string, registro: RegistroCuriosidade) {
  const anteriores = lerHistoricoCuriosidades(conta);
  const novos = [...anteriores.filter((r) => !(r.dia === registro.dia && identidade(r.escolha) === identidade(registro.escolha))), registro].slice(-500);
  memoria.set(conta, novos);
  try { localStorage.setItem(chaveHistorico(conta), JSON.stringify(novos)); } catch { /* mantém na sessão */ }
}

/** Escolha compartilhada: a primeira gravação do dia vence, inclusive entre aparelhos. */
export async function sincronizarCuriosidade(
  dia: number,
  contexto: string,
  local: RegistroCuriosidade[],
  ler: () => Promise<RegistroCuriosidade[]>,
  inserir: (registros: RegistroCuriosidade[]) => Promise<void>,
  escolher: (historico: RegistroCuriosidade[]) => Promise<Escolha | null>,
  ativo: () => boolean,
): Promise<RegistroCuriosidade | null> {
  let historico = await ler();
  if (!ativo()) return null;
  const hoje = historico.find((r) => r.dia === dia);
  if (hoje) return hoje;

  // Recupera o histórico antigo deste navegador sem substituir dias já sincronizados.
  const dias = new Set(historico.map((r) => r.dia));
  const antigos = [...new Map(local.filter((r) => r.dia < dia && !dias.has(r.dia)).map((r) => [r.dia, r])).values()];
  if (antigos.length) {
    await inserir(antigos);
    historico = await ler();
    if (!ativo()) return null;
    const concorrente = historico.find((r) => r.dia === dia);
    if (concorrente) return concorrente;
  }

  const anterior = [...local].reverse().find((r) => r.dia === dia);
  const escolha = anterior?.escolha ?? await escolher(historico);
  if (!ativo() || !escolha) return null;
  await inserir([{ dia, contexto: anterior?.contexto ?? contexto, escolha }]);
  // Nunca exibe a proposta local antes de consultar o vencedor no banco.
  if (!ativo()) return null;
  return (await ler()).find((r) => r.dia === dia) ?? null;
}

/** os livros em alta no mundo neste mês (Open Library, gratuita); a lista muda sozinha */
export async function livrosEmAlta(): Promise<Lido[]> {
  try {
    const r = await fetch("https://openlibrary.org/trending/monthly.json?limit=36", { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    const { works = [] } = (await r.json()) as { works?: { title?: string; author_name?: string[] }[] };
    return works.flatMap((w) => (w.title && w.author_name?.[0] ? [{ titulo: w.title, autor: w.author_name[0] }] : []));
  } catch { return []; }
}

/** Prioriza fatos inéditos da leitura atual, depois a biblioteca e os demais fatos.
 * Só recicla quando não há novidades; nesse caso, escolhe o menos recente. */
export async function curiosidadeDoDia(
  dia: number,
  lendo: Lido[],
  gerais: Item[],
  buscar: Buscar = curiosidadesDoLivro,
  emAlta: () => Promise<Lido[]> = livrosEmAlta,
  historico: RegistroCuriosidade[] = [],
  biblioteca: Lido[] = [],
): Promise<Escolha | null> {
  const vistas = new Map<string, number>();
  for (const r of historico) {
    const id = identidade(r.escolha);
    vistas.set(id, Math.max(vistas.get(id) ?? -Infinity, r.dia));
  }
  const candidatas: Escolha[] = [];
  const escolher = (itens: Escolha[]) => {
    const unicos = [...new Map(itens.map((i) => [identidade(i), i])).values()];
    candidatas.push(...unicos);
    const novas = unicos.filter((i) => !vistas.has(identidade(i)));
    return novas.length ? novas[dia % novas.length] : null;
  };
  const livros = lendo.slice(0, 5);
  // lendo mais de um livro: o livro do dia gira, então cada um tem a sua vez; em cada livro, as mais legais primeiro
  const giro = livros.length ? dia % livros.length : 0;
  for (const l of [...livros.slice(giro), ...livros.slice(0, giro)]) {
    const doLivro = sobre(escritasSobre(l, gerais), l.titulo);
    const curada = escolher(doLivro.filter(ehDestaque)) ?? escolher(doLivro);
    if (curada) return curada;
  }
  // Mesmo quando existe uma curiosidade curada, procura outros bastidores do livro após exibi-la.
  const wiki = escolher((await Promise.all(livros.map(async (l) => sobre(daWiki(await buscar(l.titulo, l.autor).catch(() => []), l.titulo), l.titulo)))).flat());
  if (wiki) return wiki;
  // sem nada novo dos livros lidos, as mais legais de qualquer livro
  const legal = escolher(gerais.filter(ehDestaque).map((i) => ({ ...i, rotulo: "curiosidade literária" })));
  if (legal) return legal;

  // Outros livros da mesma autoria têm preferência entre os livros da biblioteca.
  const autores = new Set(livros.map((l) => chaveTitulo(l.autor)).filter(Boolean));
  const outros = biblioteca.filter((l) => !livros.some((atual) => chaveTitulo(atual.titulo) === chaveTitulo(l.titulo)));
  for (const grupo of [outros.filter((l) => autores.has(chaveTitulo(l.autor))), outros.filter((l) => !autores.has(chaveTitulo(l.autor)))]) {
    const escolha = escolher(grupo.flatMap((l) => sobre(escritasSobre(l, gerais), l.titulo)));
    if (escolha) return escolha;
  }

  // Mantém a alternância com os livros em alta, mas limita a busca à lista curada quando disponível.
  if (dia % 2 === 0) {
    const lista = await emAlta().catch(() => []);
    const ordem = lista.map((_, i) => lista[(dia / 2 + i) % lista.length]);
    const alta = (itens: Item[], l: Lido): Escolha[] => itens.map((item) => ({ ...item, rotulo: `em alta no mundo: ${nomeDe(item) || tituloLimpo(l.titulo)}` }));
    const curada = escolher(ordem.flatMap((l) => alta(escritasSobre(l, gerais), l)));
    if (curada) return curada;
    // A pesquisa externa pode demorar; só é necessária se não houver fatos gerais inéditos.
    if (!gerais.some((i) => !vistas.has(identidade(i)))) {
      for (const l of ordem.slice(0, 3)) {
        const achados = escolher(alta(daWiki(await buscar(l.titulo, l.autor).catch(() => []), l.titulo), l));
        if (achados) return achados;
      }
    }
  }
  const ordem = [...gerais].sort((a, b) => peso(a.texto) - peso(b.texto));
  const geral = escolher(ordem.map((i) => ({ ...i, rotulo: "curiosidade literária" })));
  if (geral) return geral;
  // Preserva a prioridade em empates e evita repetir o último fato quando existe outro.
  return candidatas.sort((a, b) => (vistas.get(identidade(a)) ?? -Infinity) - (vistas.get(identidade(b)) ?? -Infinity))[0] ?? null;
}
