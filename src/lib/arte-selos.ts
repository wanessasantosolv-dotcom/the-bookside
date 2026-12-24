/*
 * As artes dos selos (public/selos/v2), um arquivo por conquista.
 * Trocou algum desenho? Suba a pasta para v3, porque o app guarda as imagens no aparelho.
 */
export type ColecaoDeSelos = "conquistas" | "clube" | "foco";

/** `grande` é para quando o selo aparece em destaque ou vira imagem para compartilhar */
export function arteDoSelo(id: string, colecao: ColecaoDeSelos = "conquistas", grande = false) {
  const nome = colecao === "conquistas" && id.startsWith("meta-") ? "meta" : id;
  return `/selos/v2/${colecao}/${nome}${grande ? "@g" : ""}.webp`;
}
