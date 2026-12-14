/*
 * Conversa do clube: mensagens marcadas com a página do livro e o registro do sorteio.
 * A marcação vai no começo do texto da atividade ("[p:85] …", "[sorteio:a,b,c|b] …"),
 * assim funciona sem mudar o banco; quem lê sem entender a marca vê só o texto limpo.
 */

const MARCA = /^\[(p|sorteio):([^\]]*)\]\s*/;

export type Marca = { tipo: "pagina"; pagina: number } | { tipo: "sorteio"; ids: string[]; escolhido: string };

export const comPagina = (texto: string, pagina?: number | null) => (pagina && pagina > 0 ? `[p:${Math.round(pagina)}] ${texto.trim()}` : texto.trim());

export const doSorteio = (ids: string[], escolhido: string) => `[sorteio:${ids.join(",")}|${escolhido}] sorteou a próxima leitura`;

export function lerMarca(texto: string | null | undefined): { marca: Marca | null; texto: string } {
  const m = (texto ?? "").match(MARCA);
  if (!m) return { marca: null, texto: texto ?? "" };
  const resto = (texto ?? "").slice(m[0].length);
  if (m[1] === "p") {
    const pagina = Number(m[2]);
    return { marca: pagina > 0 ? { tipo: "pagina", pagina } : null, texto: resto };
  }
  const [lista, escolhido] = m[2].split("|");
  return { marca: { tipo: "sorteio", ids: (lista ?? "").split(",").filter(Boolean), escolhido: escolhido ?? "" }, texto: resto };
}

/** o texto sem a marcação, para qualquer lugar que mostre a atividade */
export const semMarca = (texto: string | null | undefined) => lerMarca(texto).texto;

/** a marca de uma atividade: primeiro as colunas próprias, depois a marcação antiga no texto */
export function marcaDe(a: { texto: string | null; pagina?: number | null; sorteio?: { ids: string[]; escolhido: string } | null }): { marca: Marca | null; texto: string } {
  if (a.sorteio?.escolhido) return { marca: { tipo: "sorteio", ids: a.sorteio.ids ?? [], escolhido: a.sorteio.escolhido }, texto: semMarca(a.texto) };
  if (a.pagina && a.pagina > 0) return { marca: { tipo: "pagina", pagina: a.pagina }, texto: semMarca(a.texto) };
  return lerMarca(a.texto);
}

/** movimentos automáticos (começou a leitura, marcou encontro…) não são conversa */
export const ehAviso = (a: Parameters<typeof marcaDe>[0]) => /^(começou a leitura|marcou um encontro|sorteou a próxima|abriu a votação)/i.test(marcaDe(a).texto);

/** Ordem de leitura da conversa, sem perder respostas cujo pai já foi apagado. */
export function ordenarRespostas<T extends { id: string; resposta_a?: string | null }>(itens: T[]): { c: T; nivel: number }[] {
  const ids = new Set(itens.map(c => c.id));
  const filhos = new Map<string | null, T[]>();
  for (const c of itens) {
    const pai = c.resposta_a && ids.has(c.resposta_a) ? c.resposta_a : null;
    filhos.set(pai, [...(filhos.get(pai) ?? []), c]);
  }
  const vistos = new Set<string>();
  const ordem: { c: T; nivel: number }[] = [];
  function grupo(raiz: T[]) {
    const pilha = raiz.slice().reverse().map(c => ({ c, nivel: 0 }));
    while (pilha.length) {
      const item = pilha.pop()!;
      if (vistos.has(item.c.id)) continue;
      vistos.add(item.c.id); ordem.push(item);
      for (const f of (filhos.get(item.c.id) ?? []).slice().reverse()) pilha.push({ c: f, nivel: item.nivel + 1 });
    }
  }
  grupo(filhos.get(null) ?? []);
  grupo(itens.filter(c => !vistos.has(c.id)));
  return ordem;
}

/** Agrupa uma conversa em tópicos, preservando respostas órfãs e evitando ciclos. */
export function topicosDaConversa<T extends { id: string; resposta_a?: string | null }>(itens: T[]): { raiz: T; respostas: { c: T; nivel: number }[] }[] {
  const grupos: { raiz: T; respostas: { c: T; nivel: number }[] }[] = [];
  for (const item of ordenarRespostas(itens)) {
    if (!item.nivel || !grupos.length) grupos.push({ raiz: item.c, respostas: [] });
    else grupos[grupos.length - 1].respostas.push(item);
  }
  return grupos;
}

export function agruparBloqueadas(itens: { pagina: number; quantas: number }[]) {
  const porPagina = new Map<number, number>();
  for (const { pagina, quantas } of itens) {
    if (Number.isFinite(pagina) && pagina > 0 && Number.isFinite(quantas) && quantas > 0)
      porPagina.set(pagina, (porPagina.get(pagina) ?? 0) + quantas);
  }
  return [...porPagina].sort(([a], [b]) => a - b).map(([pagina, quantas]) => ({ pagina, quantas }));
}

/** Somente página, quantidade e estado; nunca o texto do spoiler. */
export type MarcoSpoiler = { pagina: number; quantas: number; bloqueado: boolean };
export type AlvoSpoiler = { pagina: number; bloqueado: boolean; vez: number };

export function marcosDeSpoiler(bloqueados: { pagina: number; quantas: number }[], liberados: { pagina: number; quantas: number }[]): MarcoSpoiler[] {
  return [
    ...agruparBloqueadas(bloqueados).map(m => ({ ...m, bloqueado: true })),
    ...agruparBloqueadas(liberados).map(m => ({ ...m, bloqueado: false })),
  ].sort((a, b) => a.pagina - b.pagina || Number(b.bloqueado) - Number(a.bloqueado));
}

/** Os totais do servidor podem incluir mensagens invisíveis; não os somamos de novo. */
export function marcosCoread<T extends { autor: string; pagina?: number | null }>(recados: T[], guardados: { pagina: number; quantas: number }[] | null, eu: string | null, paginaAtual: number): MarcoSpoiler[] {
  const outros = recados.filter(r => r.autor !== eu && r.pagina && r.pagina > 0);
  const locais = agruparBloqueadas(outros.filter(r => r.pagina! > paginaAtual).map(r => ({ pagina: r.pagina!, quantas: 1 })));
  const bloqueados = new Map(agruparBloqueadas(guardados ?? []).map(g => [g.pagina, g.quantas]));
  for (const m of locais) bloqueados.set(m.pagina, Math.max(m.quantas, bloqueados.get(m.pagina) ?? 0));
  return marcosDeSpoiler([...bloqueados].filter(([pagina]) => pagina > paginaAtual).map(([pagina, quantas]) => ({ pagina, quantas })), outros.filter(r => r.pagina! <= paginaAtual).map(r => ({ pagina: r.pagina!, quantas: 1 })));
}
