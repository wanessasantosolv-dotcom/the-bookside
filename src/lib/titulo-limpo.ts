/**
 * O título como a pessoa lê: sem o que é da edição ou da coleção.
 * "Dom Casmurro (Edição comemorativa)", "A Torre Negra, Vol. 3", "Duna – Livro 1",
 * "O Hobbit [capa dura]", "Harry Potter - Box", "Quarto de Despejo Vol. 2".
 * Só serve para mostrar: o título guardado continua inteiro.
 */
const SEM_EDICAO = /(?:\s+[-–—]+|\s*[:,])\s*(?:(?:nova|\d+ª|\d+a)\s+)?(?:edi[cç][aã]o|capa dura|box|livro de bolso|edição de bolso).*$/i;
const SEM_VOLUME = /(?:\s*[-–—:,]\s*|\s+)(?:vol(?:ume)?s?\.?|tomo|parte|livro|book|v\.)\s*(?:\d+|[ivxlc]+\b|um|dois|três|tres|quatro|cinco)\b.*$/i;
const SEM_EDICAO_SOLTA = /\s+(?:edi[cç][aã]o|edition)\s+(?:especial|comemorativa|de bolso|revista|ampliada|definitiva|de luxo|econômica|economica|bilíngue|bilingue|anotada|ilustrada|exclusiva)\b.*$/i;
const SEM_NUMERO_FINAL = /\s*[-–—:,]\s*#?\d{1,2}$/;

export function tituloLimpo(t: string): string {
  if (!t) return t;
  let r = t.replace(/\s+[([][^)\]]*(?:[)\]]|$)/g, "");
  r = r.replace(SEM_EDICAO, "").replace(SEM_EDICAO_SOLTA, "").replace(SEM_VOLUME, "").replace(SEM_NUMERO_FINAL, "");
  r = r.replace(/\s*[-–—:,]+\s*$/, "").trim();
  return r.length >= 2 ? r : t;
}
