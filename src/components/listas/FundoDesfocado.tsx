"use client";

import { corDoLivro } from "@/lib/cores";
import { useCorDaCapa } from "@/lib/corDaCapa";
import type { LivroSalvo } from "@/lib/perfil-store";

/** uma mancha de cor da capa: degradê redondo em vez de blur, que no iPhone deixava faixas e transparência estranha */
function Mancha({ livro, i }: { livro: LivroSalvo; i: number }) {
  const cor = useCorDaCapa(livro.capa) ?? corDoLivro(livro.id);
  return (
    <span
      className="absolute block aspect-square w-[70%]"
      style={{ left: `${i * 30 - 12}%`, top: i % 2 ? "-8%" : "-30%", background: `radial-gradient(closest-side, ${cor} 0%, transparent 100%)`, opacity: 0.55 }}
    />
  );
}

/** o fundo de um card de lista: as cores das primeiras capas, suaves, por trás do conteúdo */
export function FundoDesfocado({ livros }: { livros: LivroSalvo[] }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      <span className="absolute inset-0 bg-creme-quente" />
      {livros.slice(0, 3).map((l, i) => <Mancha key={l.id} livro={l} i={i} />)}
    </span>
  );
}
