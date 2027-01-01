/** De onde é quem escreveu: as regras, sem rede. Serve ao app e ao servidor. */
export type Pais = { nome: string; codigo?: string };

export type Ent = {
  claims?: Record<
    string,
    { rank?: string; mainsnak?: { datavalue?: { value?: { id?: string } | string } } }[]
  >;
  labels?: Record<string, { value: string }>;
};

/** autorias que não estão no Wikidata e têm o mesmo nome de outra pessoa que está (conferidas à mão) */
export const CONFERIDAS: Record<string, Pais> = {
  "ian fraser": { nome: "Brasil", codigo: "BR" }, // de Salvador, "Cartografia para caminhos incertos"
};
export const simples = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** ocupações (P106) de quem publica livros */
const ESCREVE = new Set([
  "Q36180", "Q482980", "Q6625963", "Q49757", "Q214917", "Q1930187", "Q15949613", "Q4853732", "Q11774202", "Q333634", "Q28389", "Q201788", "Q4964182",
  "Q715301", "Q1114448", "Q191633", "Q644687", "Q18844224", "Q15980158", "Q864380", "Q18814623", "Q3579035", "Q12144794", "Q4263842", "Q1607826", "Q27431213",
]);
export const idsDe = (e: Ent | undefined, p: string) => (e?.claims?.[p] ?? []).map((c) => (c.mainsnak?.datavalue?.value as { id?: string } | undefined)?.id).filter(Boolean) as string[];

/** entre as pessoas achadas, a que escreveu os livros; null quando mais de uma serviria */
export function escolherAutoria<T extends Ent>(autor: string, achadas: { nome: string; ent: T }[]): T | null {
  const pessoas = achadas.filter((x) => idsDe(x.ent, "P31").includes("Q5") && idsDe(x.ent, "P27").length);
  const iguais = pessoas.filter((x) => simples(x.nome) === simples(autor));
  const escreve = (x: { ent: T }) => idsDe(x.ent, "P106").some((o) => ESCREVE.has(o));
  const grupo = [iguais.filter(escreve), iguais, pessoas.filter(escreve)].find((g) => g.length) ?? [];
  const umPais = (g: typeof grupo) => new Set(g.map((x) => cidadania(x.ent))).size === 1;
  if (!grupo.length) return null;
  if (umPais(grupo)) return grupo[0].ent;
  // nomes iguais, países diferentes: só decide se uma só tem obra conhecida
  const comObra = grupo.filter((x) => x.ent.claims?.P800?.length);
  return comObra.length && umPais(comObra) ? comObra[0].ent : null;
}

/** a cidadania que vale: a marcada como principal ou, sem marca, a mais recente */
export function cidadania(e: Ent | undefined) {
  const todas = (e?.claims?.P27 ?? []).filter((c) => c.rank !== "deprecated");
  const principal = todas.filter((c) => c.rank === "preferred");
  return idsDe({ claims: { P27: principal.length ? principal : todas } }, "P27").at(-1);
}

/** "Nome Um, Nome Dois" ou "Nome Um e Nome Dois": fica a primeira autoria */
export const primeiraAutoria = (autor: string) => autor.split(/\s*(?:[,;&]|\s+e\s+|\s+and\s+)\s*/i)[0].trim() || autor.trim();

/** o livro achado é o mesmo? título igual ou um começa pelo outro (subtítulo, "vencedor do prêmio tal") */
export function mesmoTitulo(a: string, b: string) {
  const x = simples(a.replace(/\(.*?\)/g, "")), y = simples(b.replace(/\(.*?\)/g, ""));
  return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 6 && (x.startsWith(`${y} `) || y.startsWith(`${x} `))));
}
