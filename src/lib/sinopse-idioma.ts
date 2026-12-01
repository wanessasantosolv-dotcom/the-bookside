const marcadores = /\b(english description|description in english|spanish description|descripci[oó]n en espa[nñ]ol|descri[cç][aã]o em portugu[eê]s|portuguese description)\s*:?\s*/giu;

export async function extrairSinopseEmPortugues(texto?: string) {
  if (!texto?.trim()) return undefined;
  const { franc } = await import("franc-min");
  // Catálogos por vezes concatenam as descrições de várias edições.
  const blocos = texto.split(marcadores).filter((_, indice) => indice % 2 === 0);
  for (const bloco of blocos) {
    const paragrafos = bloco.trim().split(/\n\s*\n/);
    const idioma = (trecho: string) => franc(trecho.trim().slice(0, 1000), { minLength: 12 });
    if (idioma(bloco) === "por" && paragrafos.every((p) => p.length < 60 || idioma(p) === "por")) return bloco.trim();
    const emPortugues = paragrafos.filter((p) => idioma(p) === "por").join("\n\n").trim();
    if (emPortugues) return emPortugues;
  }
  return undefined;
}
