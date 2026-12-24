/*
 * As artes dos selos (public/selos/v1), um arquivo por conquista.
 * Trocou algum desenho? Suba a pasta para v2, porque o app guarda as imagens no aparelho.
 */
export type ColecaoDeSelos = "conquistas" | "clube" | "foco";

/** `grande` é para quando o selo aparece em destaque ou vira imagem para compartilhar */
export function arteDoSelo(id: string, colecao: ColecaoDeSelos = "conquistas", grande = false) {
  const nome = colecao === "conquistas" && id.startsWith("meta-") ? "meta" : id;
  return `/selos/v1/${colecao}/${nome}${grande ? "@g" : ""}.webp`;
}
