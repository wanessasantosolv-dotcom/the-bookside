import type { IdCor } from "@/components/compartilhar/paletas";
import type { PadraoCapa } from "@/lib/perfil-store";

/*
 * A cor da carteirinha do perfil. Fica guardada no campo `capa`, que já é
 * público, como "cor-azul". Quem tem um padrão da capa antiga fica com a rosa.
 */

type Lado = { fundo: string; texto: string; acento: string };
export type CorCarteirinha = "rosa" | "azul" | "verde" | "amarelo" | "areia" | "bordo";

const T = "#272725";
const C = "#f6f0e5";
const lado = (fundo: string, texto: string, acento: string): Lado => ({ fundo, texto, acento });

/** frente clara e verso forte; no modo escuro do app, a frente escurece */
export const CORES_CARTEIRINHA: Record<CorCarteirinha, { nome: string; frente: Lado; frenteEscura: Lado; verso: Lado; imagem: IdCor }> = {
  rosa: { nome: "rosa", frente: lado("#ecc5ce", T, "#54202f"), frenteEscura: lado("#5a2c3a", C, "#f6d5dd"), verso: lado("#75132c", C, "#f0bfca"), imagem: "rosa" },
  azul: { nome: "azul", frente: lado("#cbd3e8", T, "#2a3858"), frenteEscura: lado("#2b3654", C, "#d5ddf3"), verso: lado("#2f3f63", C, "#c9d3ee"), imagem: "azul" },
  verde: { nome: "verde", frente: lado("#cdd6c2", T, "#2f3a29"), frenteEscura: lado("#363f2e", C, "#d8e0cd"), verso: lado("#3f4a38", C, "#cdd6c2"), imagem: "oliva" },
  amarelo: { nome: "amarelo", frente: lado("#f1e0a8", T, "#4a3512"), frenteEscura: lado("#4a3d1c", C, "#f1e0a8"), verso: lado("#5a4313", C, "#f1dfa0"), imagem: "amarelo" },
  areia: { nome: "areia", frente: lado("#e8d8bd", T, "#4c3320"), frenteEscura: lado("#4c3a27", C, "#ecdcc2"), verso: lado("#5b3a22", C, "#ecd9b8"), imagem: "areia" },
  bordo: { nome: "bordô", frente: lado("#75132c", C, "#f6dbe1"), frenteEscura: lado("#75132c", C, "#f6dbe1"), verso: lado("#ecc5ce", T, "#75132c"), imagem: "bordo" },
};

export const IDS_CARTEIRINHA = Object.keys(CORES_CARTEIRINHA) as CorCarteirinha[];

export function corDaCarteirinha(capa: PadraoCapa | undefined): CorCarteirinha {
  const id = capa?.startsWith("cor-") ? (capa.slice(4) as CorCarteirinha) : "rosa";
  return id in CORES_CARTEIRINHA ? id : "rosa";
}
