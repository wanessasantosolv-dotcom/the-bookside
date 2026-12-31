"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { lembrarLivros } from "@/lib/catalogo";
import type { LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** abre a página do livro (sinopse, notas, quem leu), mesmo que ele não esteja na estante de quem toca */
export function AbrirLivro({ livro, className = "", rotulado = false, children }: { livro: LivroDoClube["livro"]; className?: string; /** o texto de dentro já diz qual é o livro */ rotulado?: boolean; children: ReactNode }) {
  return <Link href={`/livro/${encodeURIComponent(livro.id)}`} onClick={() => lembrarLivros([livro])} aria-label={rotulado ? undefined : `ver ${tituloLimpo(livro.titulo)}`} className={className}>{children}</Link>;
}
