import type { LivroSalvo } from "@/lib/perfil-store";

/** Uma nota ausente (ou zero, o valor legado de não avaliado) não concorre. */
export function extremosDeNota<T extends Pick<LivroSalvo, "nota">>(livros: T[]) {
  const avaliados = livros.filter(l => typeof l.nota === "number" && Number.isFinite(l.nota) && l.nota > 0 && l.nota <= 5);
  const maior = avaliados.length ? Math.max(...avaliados.map(l => l.nota!)) : null;
  const menor = avaliados.length ? Math.min(...avaliados.map(l => l.nota!)) : null;
  return {
    maior, menor,
    melhores: avaliados.filter(l => l.nota === maior),
    menores: menor === maior ? [] : avaliados.filter(l => l.nota === menor),
  };
}

export function bandeira(codigo?: string) {
  const c = codigo?.toUpperCase();
  return c && /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map(x => x.charCodeAt(0) + 127397)) : "";
}
