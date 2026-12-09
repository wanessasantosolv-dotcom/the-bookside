"use client";
import { useRouter } from "next/navigation";
import { lembrarLivros } from "@/lib/catalogo";
import { mesmaObra } from "@/lib/mesma-obra";
import { livroNaEstante } from "@/lib/identidade-livro";
import { usePerfil } from "@/lib/perfil-store";
import { type Ficha, type LivroDoClube } from "@/lib/clubes";
import { useClube } from "@/components/clube/Contexto";

export function caminhoFichaUnificada(l: LivroDoClube) {
  const livros = usePerfil.getState().livros;
  const equivalentes = livros.filter(x => mesmaObra(x, l.livro));
  const pessoal = livroNaEstante(livros, l.livro) ?? (equivalentes.length === 1 ? equivalentes[0] : undefined);
  lembrarLivros([l.livro]);
  return `/livro/${encodeURIComponent(pessoal?.id ?? l.livro.id)}/avaliar?clubeLivro=${encodeURIComponent(l.id)}`;
}

export function FichaDoClube({ l, fichas }: { l: LivroDoClube; fichas: Ficha[]; aoSalvar?: () => void; aberta?: boolean }) {
  const router = useRouter();
  const { eu } = useClube();
  const livros = usePerfil(s => s.livros);
  const pessoal = livroNaEstante(livros, l.livro);
  return <button type="button" onClick={() => router.push(caminhoFichaUnificada(l))} className="min-h-12 w-full rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme">
    {fichas.some(f => f.autor === eu) || pessoal?.fichaEm || pessoal?.nota ? "Ver e editar minha ficha" : "Avaliar livro"}
  </button>;
}
