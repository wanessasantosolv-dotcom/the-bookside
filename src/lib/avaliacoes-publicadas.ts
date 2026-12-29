import type { Atividade } from "@/lib/social";
import { chaveTitulo } from "@/lib/chave-titulo";
import type { LivroSalvo } from "@/lib/perfil-store";

const avaliacao = (a: Atividade) => a.tipo === "avaliou" && !a.clube_id;

/** cada pessoa tem uma avaliação por livro na lista: a mais nova (mudar a nota não repete a publicação) */
export function umaAvaliacaoPorLivro(lista: Atividade[]): Atividade[] {
  const chave = (a: Atividade) => `${a.autor}|${chaveTitulo(a.livro.titulo) || a.livro.id}`;
  const maisNova = new Map<string, Atividade>();
  for (const a of lista) {
    if (!avaliacao(a)) continue;
    const outra = maisNova.get(chave(a));
    if (!outra || a.criado_em > outra.criado_em) maisNova.set(chave(a), a);
  }
  return lista.filter((a) => !avaliacao(a) || maisNova.get(chave(a)) === a);
}

/** o que a estante diz da minha avaliação hoje; null quando a publicação já está igual (ou o livro não tem mais nota) */
export function avaliacaoDaEstante(a: Atividade, livros: LivroSalvo[]): { nota: number; texto: string | null; spoiler: boolean } | null {
  if (!avaliacao(a)) return null;
  const l = livros.find((x) => x.id === a.livro.id);
  if (!l?.nota || l.oculto) return null;
  const agora = { nota: l.nota, texto: (l.resenha ?? l.anotacao)?.trim().slice(0, 4000) || null, spoiler: !!(l.resenha && l.resenhaSpoiler) };
  return Number(a.nota) === agora.nota && (a.texto ?? null) === agora.texto && !!a.livro.spoiler === agora.spoiler ? null : agora;
}
