import { chaveTitulo } from "@/lib/chave-titulo";

type Identidade = { id: string; titulo: string; autor: string; idsAlternativos?: string[] };

export function livroNaEstante<T extends Identidade>(livros: readonly T[], obra: Identidade) {
  const exato = livros.find((livro) => livro.id === obra.id || livro.idsAlternativos?.includes(obra.id));
  if (exato) return exato;
  const titulo = chaveTitulo(obra.titulo);
  const autor = chaveTitulo(obra.autor);
  if (!titulo || !autor || autor === "autoria desconhecida") return;
  const candidatos = livros.filter((livro) => chaveTitulo(livro.titulo) === titulo && chaveTitulo(livro.autor) === autor);
  return candidatos[0];
}
