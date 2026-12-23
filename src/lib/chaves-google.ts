/**
 * Chaves do Google Books no servidor. Cada chave (de um projeto do Google Cloud) tem o próprio limite
 * diário de buscas, de graça. Dá para pôr várias na Vercel:
 *   GOOGLE_BOOKS_API_KEY = chave1,chave2   (separadas por vírgula)
 *   ou GOOGLE_BOOKS_API_KEY_2, GOOGLE_BOOKS_API_KEY_3, e assim por diante, sem limite
 * Quando uma chega ao limite (429/403 de cota), as buscas passam para a próxima até o dia virar.
 */
const esgotadas = new Map<string, number>();
const UMA_HORA = 3_600_000;

export function chavesDoGoogle(): string[] {
  const env = process.env;
  // qualquer numeração (_2, _6, _12…): nenhuma chave posta na Vercel fica de fora
  const numero = (nome: string) => Number(nome.match(/\d+$/)?.[0] ?? 1);
  const todas = Object.keys(env)
    .filter((nome) => /^GOOGLE_BOOKS_API_KEY(_?\d+)?$/.test(nome))
    .sort((a, b) => numero(a) - numero(b))
    .flatMap((nome) => (env[nome] ?? "").split(/[,;\s]+/))
    .map((v) => v.trim())
    .filter(Boolean);
  return [...new Set(todas)];
}

/** a resposta diz que a cota da chave acabou? */
async function semCota(r: Response) {
  if (r.status === 429) return true;
  if (r.status !== 403) return false;
  const texto = await r.clone().text().catch(() => "");
  return /quota|rate ?limit|limit exceeded/i.test(texto);
}

/**
 * Faz a busca no Google Books passando pelas chaves: a primeira que ainda tem cota responde.
 * Sem nenhuma chave configurada, busca sem chave (limite compartilhado, bem menor).
 */
export async function fetchGoogleBooks(url: URL, init: RequestInit & { next?: { revalidate?: number } } = {}): Promise<Response | null> {
  const chaves = chavesDoGoogle();
  const agora = Date.now();
  const disponiveis = chaves.filter((c) => (esgotadas.get(c) ?? 0) < agora);
  const fila = disponiveis.length ? disponiveis : chaves; // todas esgotadas: tenta mesmo assim (o dia pode ter virado)
  let ultima: Response | null = null;
  for (const chave of fila.length ? fila : [""]) {
    const u = new URL(url);
    if (chave) u.searchParams.set("key", chave);
    else u.searchParams.delete("key");
    let r = await fetch(u, init).catch(() => null);
    if (r && r.status >= 500) {
      await new Promise((ok) => setTimeout(ok, 600));
      r = await fetch(u, init).catch(() => null);
    }
    if (!r) continue;
    if (chave && (await semCota(r))) {
      esgotadas.set(chave, agora + UMA_HORA);
      ultima = r;
      continue;
    }
    return r;
  }
  return ultima;
}
