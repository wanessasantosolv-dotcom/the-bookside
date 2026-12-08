import { chaveTitulo } from "@/lib/chave-titulo";

type Obra = { id: string; titulo: string; autor?: string };

/** "Águas frescas para as flores" e "Água fresca para as flores" viram a mesma chave (o plural não conta) */
const radical = (t: string) =>
  chaveTitulo(t)
    .split(" ")
    .map((p) => (p.length > 1 ? p.replace(/s$/, "") : p))
    .join(" ");

const partes = (t: string) => {
  const i = t.indexOf(":");
  return i < 0 ? [t, ""] : [t.slice(0, i), t.slice(i + 1)];
};

/**
 * A mesma obra, mesmo que a edição escreva o título um pouco diferente. Exige a mesma autoria.
 * O subtítulo só é ignorado quando um dos lados não tem (volumes de uma série não se confundem).
 */
export function mesmaObra(a: Obra, b: Obra) {
  if (a.id === b.id) return true;
  const autorA = chaveTitulo(a.autor ?? "");
  if (!autorA || autorA === "autoria desconhecida" || autorA !== chaveTitulo(b.autor ?? "")) return false;
  if (radical(a.titulo) === radical(b.titulo)) return !!radical(a.titulo);
  const [ta, sa] = partes(a.titulo);
  const [tb, sb] = partes(b.titulo);
  return !!sa.trim() !== !!sb.trim() && !!radical(ta) && radical(ta) === radical(tb);
}
