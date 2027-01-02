/**
 * O catálogo às vezes erra o idioma da edição ("10 minutos e 38 segundos neste mundo estranho" vem como inglês).
 * Quando o título mostra claramente outra língua, o idioma não é mostrado: melhor sem do que errado.
 */
const SO_PORTUGUES = /[ãõç]|(?<!\p{L})(?:um|uma|em|dos|das|não|neste|nesta|nos|nas|ao|meu|minha|seu|sua|você)(?!\p{L})/iu;
/** estas também existem em outras línguas latinas, mas não em inglês */
const LATINO = /(?<!\p{L})(?:e|os|da|de|del|la|el|que|para|com|con|sem|por|y|il|le)(?!\p{L})/iu;
const SO_INGLES = /(?<!\p{L})(?:the|of|and|with|my|is|you|from|at|how|who|what|her|his)(?!\p{L})/iu;

export function idiomaConfere(idioma: string | undefined, titulo: string): string | undefined {
  if (!idioma) return undefined;
  const ingles = SO_INGLES.test(titulo);
  const portugues = SO_PORTUGUES.test(titulo);
  if (ingles && !portugues) return idioma === "en" ? idioma : undefined;
  if (ingles) return idioma;
  if (idioma === "en") return portugues || LATINO.test(titulo) ? undefined : idioma;
  return portugues && idioma !== "pt" ? undefined : idioma;
}
