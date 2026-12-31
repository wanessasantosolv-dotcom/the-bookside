import type { LivroSalvo } from "@/lib/perfil-store";

type Obra = { id: string; titulo: string; autor?: string; idsAlternativos?: string[]; paginas?: number };
const chave = (s?: string) => (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function mesmaObra(a: Obra, b: Obra) {
  if (a.id === b.id || a.idsAlternativos?.includes(b.id) || b.idsAlternativos?.includes(a.id) || a.idsAlternativos?.some((id) => b.idsAlternativos?.includes(id))) return true;
  const autor = chave(a.autor), titulo = chave(a.titulo);
  return !!autor && autor !== "autoria desconhecida" && !!titulo && autor === chave(b.autor) && titulo === chave(b.titulo);
}
export function paginaNaEdicao(pagina: number, origem?: number, destino?: number) {
  const p = Number.isFinite(pagina) ? Math.max(0, pagina) : 0;
  return Math.round(destino && destino > 0 ? Math.min(destino, origem && origem > 0 ? p / origem * destino : p) : p);
}
/** Inscrição não é início. Preserva leitura anterior e decisões pessoais. */
export function dadosDaEntrada(atual: LivroSalvo | undefined, livro: Obra, retomar = false, pagina = 0, quando?: string): Partial<LivroSalvo> | null {
  if (atual?.status === "lido" || atual?.lidoEm) return null;
  if (atual && ["pausado", "abandonado"].includes(atual.status ?? "") && !retomar) return null;
  if (!retomar && atual?.status === "quero" && atual.historicoStatus?.at(-1)?.de === "lendo") return null;
  const total = atual?.paginas ?? livro.paginas;
  const p = paginaNaEdicao(pagina, livro.paginas, total);
  const anterior = atual?.paginaAtual ?? 0;
  const maior = (!atual?.unidadeProgresso || atual.unidadeProgresso === "pagina") && p > anterior;
  if (atual?.status === "lendo" && !maior) return null;
  return { status: "lendo", ...(total ? { paginas: total } : {}), ...(!atual || maior ? { paginaAtual: Math.max(anterior, p) } : {}), ...(maior && !atual?.iniciadoEm && quando ? { iniciadoEm: quando } : {}) };
}
export function temAvanco(l: Pick<LivroSalvo, "paginaAtual" | "capituloAtual" | "minutosOuvidos" | "percentualAtual">) {
  return [l.paginaAtual,l.capituloAtual,l.minutosOuvidos,l.percentualAtual].some(n => (n ?? 0) > 0);
}
/** Pode retirar uma inscrição sem transformar o livro em um abandono. Uma data de
 * início automática não é prova de leitura; esses registros reais são. */
export function podeRetirarSemAbandono(l: LivroSalvo | null | undefined) {
  return !l || (l.status !== "lido" && !l.lidoEm && !temAvanco(l) && !l.diasLeitura?.length &&
    !l.sessoes?.some(s => s.minutos > 0 || (s.paginas ?? 0) > 0));
}
/** Mantém capa, edição, notas e histórico; não apaga a participação no grupo. */
export function dadosDeVoltaAoQuero(l: LivroSalvo | null | undefined): Partial<LivroSalvo> | null {
  if (!podeRetirarSemAbandono(l)) return null;
  return { status: "quero", iniciadoEm: undefined, paradoEm: undefined,
    ...(l?.reacao === "abandonei" ? { reacao: undefined } : {}) };
}
export function mudancaDeProgresso(antes: LivroSalvo | undefined, depois: LivroSalvo) {
  if (depois.status === "lido" && (antes?.status !== "lido" || depois.lidoEm !== antes?.lidoEm || (depois.releituras?.length ?? 0) !== (antes?.releituras?.length ?? 0))) return true;
  return depois.status === "lendo" && (temAvanco(depois) || (!!antes && temAvanco(antes))) &&
    (antes?.status !== "lendo" || depois.paginaAtual !== antes?.paginaAtual || depois.capituloAtual !== antes?.capituloAtual || depois.minutosOuvidos !== antes?.minutosOuvidos || depois.percentualAtual !== antes?.percentualAtual || depois.unidadeProgresso !== antes?.unidadeProgresso);
}

/**
 * Corrigir o total de páginas para menos. Quem está lendo ajusta a página atual antes (é ela que manda);
 * nas outras estantes não há onde mexer no progresso, então ele acompanha: o livro lido termina na
 * última página nova, e a leitura parada fica no mesmo ponto da história.
 */
export function paginasCorrigidas(l: Pick<LivroSalvo, "status" | "paginas" | "paginaAtual">, paginas: number): Partial<LivroSalvo> {
  if ((l.paginaAtual ?? 0) <= paginas || (l.status ?? "lendo") === "lendo") return { paginas };
  return { paginas, paginaAtual: l.status === "lido" ? paginas : paginaNaEdicao(l.paginaAtual!, l.paginas, paginas) };
}
