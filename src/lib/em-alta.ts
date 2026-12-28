import { chaveTitulo } from "@/lib/catalogo";
import type { Atividade } from "@/lib/social";

/** os livros com mais gente publicando nos últimos 7 dias (30, se a semana foi parada) */
export function emAlta(lista: Atividade[]) {
  const conta = (dias: number) => {
    const desde = Date.now() - dias * 86_400_000;
    const m = new Map<string, { livro: Atividade["livro"]; gente: Set<string> }>();
    for (const a of lista) {
      if (a.livro.id.startsWith("encontro-") || a.livro.id.startsWith("solto-") || Date.parse(a.criado_em) < desde) continue;
      const k = chaveTitulo(a.livro.titulo);
      const x = m.get(k) ?? { livro: a.livro, gente: new Set<string>() };
      x.gente.add(a.autor);
      m.set(k, x);
    }
    return [...m.values()].sort((a, b) => b.gente.size - a.gente.size).map((x) => x.livro).slice(0, 8);
  };
  const semana = conta(7);
  return semana.length >= 4 ? { quando: "na semana", livros: semana } : { quando: "no mês", livros: conta(30) };
}

export type LivroDoPainel = { livro: Atividade["livro"]; gente: string[]; nota: number | null };

/**
 * A aba "em alta": os livros por número de pessoas que publicaram sobre eles no período
 * e as resenhas com mais curtidas e respostas. Só o que está no feed público.
 */
export function painelEmAlta(lista: Atividade[], dias: number, agora = Date.now()) {
  const desde = agora - dias * 86_400_000;
  const noPeriodo = lista
    .filter((a) => !a.clube_id && !a.livro.id.startsWith("encontro-") && !a.livro.id.startsWith("solto-") && Date.parse(a.criado_em) >= desde)
    // do mais novo ao mais antigo: vale a nota mais recente de cada pessoa
    .sort((a, b) => b.criado_em.localeCompare(a.criado_em));

  const m = new Map<string, { livro: Atividade["livro"]; gente: Set<string>; notas: Map<string, number>; ultima: string }>();
  for (const a of noPeriodo) {
    const k = chaveTitulo(a.livro.titulo);
    const x = m.get(k) ?? { livro: a.livro, gente: new Set<string>(), notas: new Map<string, number>(), ultima: a.criado_em };
    if (!x.livro.capa && a.livro.capa) x.livro = a.livro;
    x.gente.add(a.autor);
    if (a.nota && !x.notas.has(a.autor)) x.notas.set(a.autor, a.nota);
    m.set(k, x);
  }
  const livros: LivroDoPainel[] = [...m.values()]
    .sort((a, b) => b.gente.size - a.gente.size || b.ultima.localeCompare(a.ultima))
    .slice(0, 8)
    .map(({ livro, gente, notas }) => ({
      livro,
      gente: [...gente],
      nota: notas.size ? [...notas.values()].reduce((s, n) => s + n, 0) / notas.size : null,
    }));

  const peso = (a: Atividade) => a.curtidas.length + (a.comentarios[0]?.count ?? 0);
  // texto com marca de página é spoiler: nem entra
  const resenhas = noPeriodo
    .filter((a) => a.tipo === "avaliou" && a.texto?.trim() && !a.pagina && !/^\[p:/i.test(a.texto))
    .sort((a, b) => peso(b) - peso(a) || b.criado_em.localeCompare(a.criado_em));

  return { livros, resenhas };
}
