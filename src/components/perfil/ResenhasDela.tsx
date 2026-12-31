"use client";

import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import { CartaoDaResenha } from "@/components/resenhas/CartaoDaResenha";
import type { LivroSalvo } from "@/lib/perfil-store";

/** as resenhas no perfil de outra pessoa: a fixada primeiro, depois as mais recentes */
export function ResenhasDela({ dono, livros, fixada }: { dono?: string; livros: LivroSalvo[]; fixada?: string | null }) {
  const lista = livros
    .filter((l) => l.resenha?.trim())
    .sort((a, b) => Number(b.id === fixada) - Number(a.id === fixada) || (b.lidoEm ?? "").localeCompare(a.lidoEm ?? ""));
  if (!lista.length) return <p className="text-[15px] text-[var(--suave)]">este leitor ainda não publicou resenhas.</p>;
  return (
    <ul className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
      {lista.map((l) => (
        <li key={l.id} className="min-w-0">
          <CartaoDaResenha l={l} proteger={(texto) => <ResenhaProtegida avisar autor={dono} livro={l} marcada={l.resenhaSpoiler} texto={l.resenha}>{texto}</ResenhaProtegida>} />
        </li>
      ))}
    </ul>
  );
}
