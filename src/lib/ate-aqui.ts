/** o quanto a leitura está valendo até a página registrada: do menor ao maior */
export const VALENDO = ["arrastado", "morno", "bom", "viciante"] as const;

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
