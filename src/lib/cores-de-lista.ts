/** as cores que a pessoa escolhe para a sua lista */
export const TONS_DE_LISTA = [
  { id: "rosa", nome: "rosa", cor: "#C27C8D" },
  { id: "bordo", nome: "bordô", cor: "#8A3347" },
  { id: "manteiga", nome: "manteiga", cor: "#D4A93E" },
  { id: "laranja", nome: "terracota", cor: "#C77B4E" },
  { id: "verde", nome: "verde", cor: "#6F8B6A" },
  { id: "azul", nome: "azul", cor: "#6B8AA8" },
  { id: "lilas", nome: "lilás", cor: "#8E78A8" },
  { id: "cafe", nome: "café", cor: "#8A5A3C" },
] as const;

export type TomDeLista = (typeof TONS_DE_LISTA)[number]["id"];

export const corDoTom = (tom?: string) => TONS_DE_LISTA.find((t) => t.id === tom)?.cor;

/** o fundo suave de uma lista a partir do tom escolhido */
export const fundoDoTom = (tom?: string) => {
  const cor = corDoTom(tom);
  return cor ? `color-mix(in srgb, ${cor} 26%, var(--color-creme))` : undefined;
};
