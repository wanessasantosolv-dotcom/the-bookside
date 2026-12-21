import type { LivroBusca } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";

/** Somente dados da obra/edição; nunca transporta o registro pessoal de uma estante. */
type Fonte = Partial<LivroBusca> & Pick<LivroBusca, "id" | "titulo" | "autor">;
export function dadosBibliograficos(l: Fonte): LivroBusca {
  const { id, titulo, autor, ano, paginas, genero, sinopse, capa, capaGrande, isbn, asin, idioma, categorias, subtitulo, editora, avaliacao } = l;
  return { id, titulo, autor, ano, paginas, genero, sinopse, capa, capaGrande, isbn, asin, idioma, categorias, subtitulo, editora,
    avaliacao: avaliacao && typeof avaliacao.media === "number" && typeof avaliacao.total === "number" ? { media: avaliacao.media, total: avaliacao.total } : undefined,
    cor: l.cor ?? corDoLivro(id) };
}
