import { create } from "zustand";
import type { LivroSalvo, StatusLivro } from "@/lib/perfil-store";

/**
 * Um livro que sai de "lido" (ou é retomado) ainda com data de término pode nunca
 * ter sido terminado. Em vez de contar essa data como leitura, o app pergunta.
 */
export type Duvida = {
  id: string;
  titulo: string;
  /** "atual": a data ainda está no livro; "anterior": já virou leitura anterior */
  onde: "atual" | "anterior";
  lidoEm: string;
  lidoSoAno?: boolean;
  lidoSoMes?: boolean;
};

const SAIDAS: (StatusLivro | undefined)[] = ["pausado", "abandonado", "quero"];

export function terminoEmDuvida(antigo: LivroSalvo | undefined, dados: Partial<LivroSalvo>): Duvida | null {
  if (!antigo?.lidoEm || !dados.status || dados.status === antigo.status || "releituras" in dados) return null;
  const { id, titulo, lidoEm, lidoSoAno, lidoSoMes } = antigo;
  const duvida = { id, titulo, lidoEm, lidoSoAno, lidoSoMes };
  if (antigo.status === "lido") return SAIDAS.includes(dados.status) ? { ...duvida, onde: "atual" } : null;
  return dados.status === "lendo" ? { ...duvida, onde: "anterior" } : null;
}

/** o que muda no livro conforme a resposta */
export function respostaDoTermino(livro: LivroSalvo, d: Duvida, terminou: boolean): Partial<LivroSalvo> | null {
  const semData = { lidoEm: undefined, lidoSoAno: undefined, lidoSoMes: undefined };
  const releituras = livro.releituras ?? [];
  if (d.onde === "anterior")
    return terminou ? null : { releituras: releituras.filter((r) => r.lidoEm !== d.lidoEm) };
  if (livro.lidoEm !== d.lidoEm) return null;
  if (!terminou) return { releituras, ...semData };
  // terminou: a conclusão vai para o histórico e não é perguntada de novo
  const { iniciadoEm, lidoEm, lidoSoAno, lidoSoMes, nota, formato } = livro;
  return { releituras: [...releituras, { iniciadoEm, lidoEm, lidoSoAno, lidoSoMes, nota, formato }], ...semData };
}

export const useDuvidaDeTermino = create<{ duvida: Duvida | null }>(() => ({ duvida: null }));
