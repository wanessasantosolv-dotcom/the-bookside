import { TEMAS_APP, temaApp } from "@/lib/temas";

/*
 * As cores da carteirinha do perfil vêm do tema da pessoa: a frente num tom
 * claro do tema, o verso no bloco cheio. Temas antigos usam o padrão.
 */

export type Lado = { fundo: string; texto: string; acento: string };

/** mistura duas cores hex; `parte` é quanto de `b` entra */
export function misturar(a: string, b: string, parte: number) {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(n(a, i) * (1 - parte) + n(b, i) * parte).toString(16).padStart(2, "0")).join("")}`;
}

/** `estrela`: o desenho discreto no canto; `avatar`: o fundo do círculo de quem não tem foto */
type FrenteFixa = { frente: Lado; capa: string; estrela?: string; avatar?: string };

const FRENTES_FIXAS: Record<string, FrenteFixa> = {
  "the-original": { frente: { fundo: "#75132C", texto: "#F4F3EF", acento: "#F1DFA0" }, capa: "#5E0F23" },
  "red-prose": { frente: { fundo: "#EEB4C5", texto: "#492D36", acento: "#A52A55" }, capa: "#E39AB2" },
  "fine-print": { frente: { fundo: "#121316", texto: "#F1F2F4", acento: "#FBDB91" }, capa: "#121316", estrela: "#1E2025", avatar: "#FBDB91" },
};

/** no modo escuro só o tema preto tem cartão próprio: um degrau acima do fundo, para não sumir nele */
const FRENTES_FIXAS_ESCURAS: Record<string, FrenteFixa> = {
  "fine-print": { frente: { fundo: "#1B1C20", texto: "#F1F2F4", acento: "#FBDB91" }, capa: "#1B1C20", estrela: "#282A30", avatar: "#FBDB91" },
};

export function coresDaCarteirinha(tema: string | null | undefined, escuro: boolean) {
  const t = temaApp(tema) ?? TEMAS_APP[0];
  const v = escuro ? t.escuro : t.claro;
  // na essência o cartão é vinho; em letras miúdas, preto (nos dois modos)
  const fixo = (escuro ? FRENTES_FIXAS_ESCURAS : FRENTES_FIXAS)[t.id] as FrenteFixa | undefined;
  const frente: Lado = fixo
    ? fixo.frente
    : escuro
      ? { fundo: v.superficie, texto: v.texto, acento: v.primaria }
      : { fundo: misturar(v.fundo, v.acento, 0.6), texto: v.texto, acento: v.primaria };
  const verso: Lado = { fundo: v.bloco, texto: v.sobreBloco, acento: escuro ? v.primaria : v.acento };
  return { frente, verso, capa: fixo?.capa ?? misturar(frente.fundo, v.primaria, 0.28), primaria: t.claro.primaria, estrela: fixo?.estrela, avatar: fixo?.avatar };
}

