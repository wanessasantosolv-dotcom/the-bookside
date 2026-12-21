import { chaveTitulo } from "@/lib/chave-titulo";

import { isbnCanonico } from "@/lib/catalogo-identificadores";
type Identidade = { id: string; titulo: string; autor: string; idsAlternativos?: string[]; isbn?: string; asin?: string; idioma?: string; edicaoSeparada?: boolean };
/** Só separa automaticamente quando a edição é comprovadamente diferente. */
export function edicoesDiferentes(a: Identidade, b: Identidade) {
  const x = isbnCanonico(a.isbn), y = isbnCanonico(b.isbn);
  return !!((a.id !== b.id && (a.edicaoSeparada || b.edicaoSeparada) && !(x && y && x === y) && !(a.asin && b.asin && a.asin.toUpperCase() === b.asin.toUpperCase())) || (x && y && x !== y) || (a.asin && b.asin && a.asin.toUpperCase() !== b.asin.toUpperCase()) ||
    (a.idioma && b.idioma && a.idioma.toLowerCase() !== b.idioma.toLowerCase()));
}

export function livroNaEstante<T extends Identidade>(livros: readonly T[], obra: Identidade) {
  const exato = livros.find(livro => livro.id === obra.id) ?? livros.find(livro => !edicoesDiferentes(livro, obra) && (
    livro.idsAlternativos?.includes(obra.id) || obra.idsAlternativos?.includes(livro.id) || livro.idsAlternativos?.some(id => obra.idsAlternativos?.includes(id)) ||
    (!!isbnCanonico(livro.isbn) && isbnCanonico(livro.isbn) === isbnCanonico(obra.isbn)) ||
    (!!livro.asin && livro.asin.toUpperCase() === obra.asin?.toUpperCase())
  ));
  if (exato) return exato;
  if (obra.edicaoSeparada) return;
  const titulo = chaveTitulo(obra.titulo);
  const autor = chaveTitulo(obra.autor);
  if (!titulo || !autor || autor === "autoria desconhecida") return;
  const candidatos = livros.filter((livro) => chaveTitulo(livro.titulo) === titulo && chaveTitulo(livro.autor) === autor && !edicoesDiferentes(livro, obra));
  return candidatos[0];
}
