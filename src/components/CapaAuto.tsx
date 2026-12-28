"use client";

import { SEM_NOME } from "@/lib/ocultos";
import { useState, type ComponentProps } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { useCapaDoLivro } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** CapaLivro que procura a capa sozinha quando o livro chegou sem ela (feed, clube, amigas). */
type Props = Parameters<typeof CapaComBusca>[0];

export function CapaAuto(props: Props) {
  // um livro oculto de outra pessoa nunca procura capa no catálogo
  if (props.livro.titulo === SEM_NOME) return <CapaLivro titulo={SEM_NOME} cor="#711427" className={props.className} />;
  return <CapaComBusca {...props} />;
}

function CapaComBusca({
  livro,
  className,
  cor,
  carregarLogo = false,
}: {
  livro: { id: string; titulo: string; autor: string; capa?: string; oculto?: boolean };
  className?: ComponentProps<typeof CapaLivro>["className"];
  cor?: string;
  carregarLogo?: boolean;
}) {
  const [quebrada, setQuebrada] = useState<string[]>([]);
  const capa = useCapaDoLivro(livro, quebrada);
  return (
    <CapaLivro
      key={capa}
      oculto={livro.oculto}
      titulo={tituloLimpo(livro.titulo)}
      autor={livro.autor}
      capa={capa}
      cor={cor ?? corDoLivro(livro.id)}
      className={className}
      carregarLogo={carregarLogo}
      onFalha={url => setQuebrada(v => v.includes(url) ? v : [...v, url])}
    />
  );
}
