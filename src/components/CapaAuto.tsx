"use client";

import { useState, type ComponentProps } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { useCapaDoLivro } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** CapaLivro que procura a capa sozinha quando o livro chegou sem ela (feed, clube, amigas). */
export function CapaAuto({
  livro,
  className,
  cor,
  carregarLogo = false,
}: {
  livro: { id: string; titulo: string; autor: string; capa?: string };
  className?: ComponentProps<typeof CapaLivro>["className"];
  cor?: string;
  carregarLogo?: boolean;
}) {
  const [quebrada, setQuebrada] = useState<string[]>([]);
  const capa = useCapaDoLivro(livro, quebrada);
  return (
    <CapaLivro
      key={capa}
      titulo={tituloLimpo(livro.titulo)}
      capa={capa}
      cor={cor ?? corDoLivro(livro.id)}
      className={className}
      carregarLogo={carregarLogo}
      onFalha={url => setQuebrada(v => v.includes(url) ? v : [...v, url])}
    />
  );
}
