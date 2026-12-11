import { chaveTitulo } from "@/lib/catalogo";
import type { Atividade } from "@/lib/social";

/** os livros com mais gente publicando nos últimos 7 dias (30, se a semana foi parada) */
export function emAlta(lista: Atividade[]) {
  const conta = (dias: number) => {
    const desde = Date.now() - dias * 86_400_000;
    const m = new Map<string, { livro: Atividade["livro"]; gente: Set<string> }>();
    for (const a of lista) {
      if (a.livro.id.startsWith("encontro-") || a.livro.id.startsWith("solto-") || Date.parse(a.criado_em) < desde) continue;
      const k = chaveTitulo(a.livro.titulo);
      const x = m.get(k) ?? { livro: a.livro, gente: new Set<string>() };
      x.gente.add(a.autor);
      m.set(k, x);
    }
    return [...m.values()].sort((a, b) => b.gente.size - a.gente.size).map((x) => x.livro).slice(0, 8);
  };
  const semana = conta(7);
  return semana.length >= 4 ? { quando: "na semana", livros: semana } : { quando: "no mês", livros: conta(30) };
}
