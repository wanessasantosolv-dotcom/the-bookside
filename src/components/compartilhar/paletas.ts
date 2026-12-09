import { tintaSobre } from "@/lib/corDaCapa";

/** as cores das artes: cada uma tem a versão clara e a escura, com contraste garantido */
export type Paleta = { fundo: string; texto: string; acento: string; escura: boolean };
export type IdCor = "neutro" | "bordo" | "rosa" | "amarelo" | "azul" | "verde" | "oliva" | "areia" | "capa";
export type Modo = "claro" | "escuro";

const T = "#272725";
const C = "#f6f0e5";
const B = "#75132c";
const R = "#f6c3cf";
const par = (claro: string, escuro: string) => ({
  claro: { fundo: claro, texto: T, acento: B, escura: false },
  escuro: { fundo: escuro, texto: C, acento: R, escura: true },
});

export const CORES: Record<Exclude<IdCor, "capa">, { nome: string } & Record<Modo, Paleta>> = {
  neutro: { nome: "neutro", ...par("#f4f3ef", "#272725") },
  bordo: { nome: "bordô", claro: { fundo: "#f6e3e6", texto: T, acento: B, escura: false }, escuro: { fundo: B, texto: C, acento: "#ecaabb", escura: true } },
  rosa: { nome: "rosa", ...par("#ecaabb", "#5a2c3a") },
  amarelo: { nome: "manteiga", ...par("#f1dfa0", "#4a3d1c") },
  azul: { nome: "azul", ...par("#c9d3ee", "#2b3654") },
  verde: { nome: "verde", ...par("#d5dd76", "#42471c") },
  oliva: { nome: "oliva", ...par("#c9d2b8", "#363f2e") },
  areia: { nome: "areia", ...par("#e8d1ae", "#4c3a27") },
};

/** as cores que aparecem para escolher: só as do tema do app (as outras seguem existindo para telas que já as usam) */
export const CORES_DO_TEMA: Exclude<IdCor, "capa">[] = ["neutro", "bordo", "rosa", "amarelo", "oliva"];
/** quando uma arte começa numa cor que saiu da escolha, usa a mais parecida */
export const COR_PARECIDA: Partial<Record<IdCor, IdCor>> = { azul: "neutro", verde: "oliva", areia: "amarelo" };

const mistura = (hex: string, alvo: number, parte: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - parte) + alvo * parte).toString(16).padStart(2, "0")).join("")}`;

/** "capa" usa a cor principal da capa, clareada ou escurecida conforme o modo */
export function paletaDe(cor: IdCor, modo: Modo, daCapa?: string | null): Paleta {
  if (cor !== "capa") return CORES[cor][modo];
  if (!daCapa) return CORES.neutro[modo];
  const fundo = mistura(daCapa, modo === "claro" ? 255 : 0, modo === "claro" ? 0.62 : 0.55);
  const escura = tintaSobre(fundo).toLowerCase() !== tintaSobre("#ffffff").toLowerCase();
  return { fundo, texto: escura ? C : T, acento: escura ? "#ffffff" : T, escura };
}
