/** o quanto a leitura está valendo até a página registrada: do menor ao maior */
export const VALENDO = ["arrastado", "morno", "bom", "viciante"] as const;

type DeUmRegistro = { autor: string; tipo: string; texto?: string | null; criado_em: string; livro: { id: string; valendo?: number; ponto?: { unidade: string; valor: number; pct?: number } }; comentarios?: { count: number }[] };
/**
 * O registro de uma página pode render duas publicações: o andamento, que sai sozinho, e a resposta com o comentário.
 * É a mesma novidade: fica a resposta, com a barra do andamento.
 */
export function juntarRegistros<T extends DeUmRegistro>(lista: T[]): T[] {
  const sobram = new Set<T>();
  const juntas = lista.map((a) => {
    if (!a.livro.valendo || a.livro.ponto?.unidade !== "pagina") return a;
    const par = lista.find((b) => b.tipo === "progresso" && b.autor === a.autor && b.livro.id === a.livro.id && Number(b.texto?.split("/")[0]) === a.livro.ponto!.valor && Math.abs(Date.parse(b.criado_em) - Date.parse(a.criado_em)) < 12 * 3_600_000);
    if (!par) return a;
    if (!par.comentarios?.[0]?.count) sobram.add(par);
    const total = Number(par.texto?.split("/")[1]);
    return a.livro.ponto.pct === undefined && total ? { ...a, livro: { ...a.livro, ponto: { ...a.livro.ponto, pct: Math.min(100, Math.round((a.livro.ponto.valor / total) * 100)) } } } : a;
  });
  return juntas.filter((_, i) => !sobram.has(lista[i]));
}

export const REGISTROU = "bookside:registrou";
/** avisa que a leitura andou; quem quiser perguntar algo escuta daqui */
export const avisarRegistro = (id: string) => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(REGISTROU, { detail: id })); };

const CHAVE = "bookside-ate-aqui";
type Guardado = Record<string, { dia: string; naos: number }>;
const ler = (): Guardado => { try { return JSON.parse(localStorage.getItem(CHAVE) ?? "{}") as Guardado; } catch { return {}; } };
const hoje = () => new Date().toLocaleDateString("sv-SE");

/** pergunta no máximo uma vez por dia em cada livro; depois de dois "agora não" seguidos, espera uma semana */
export function podePerguntar(id: string) {
  const g = ler()[id];
  if (!g) return true;
  const dias = Math.round((Date.parse(hoje()) - Date.parse(g.dia)) / 864e5);
  return dias >= (g.naos >= 2 ? 7 : 1);
}
export function guardarResposta(id: string, respondeu: boolean) {
  const tudo = ler();
  tudo[id] = { dia: hoje(), naos: respondeu ? 0 : (tudo[id]?.naos ?? 0) + 1 };
  try { localStorage.setItem(CHAVE, JSON.stringify(Object.fromEntries(Object.entries(tudo).slice(-60)))); } catch { /* sem armazenamento */ }
}
