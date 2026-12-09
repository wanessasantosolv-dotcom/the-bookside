import Link from "next/link";
import type { ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import type { LivroSalvo } from "@/lib/perfil-store";

/** fundos que se revezam, para as listas não ficarem todas iguais */
const FUNDOS = ["bg-rosa-fundo", "bg-manteiga", "bg-creme-quente"];

/** uma lista: quatro capas em colagem, nome e uma linha de informação */
export function CartaoDaLista({ href, nome, info, livros, indice, menu }: { href: string; nome: string; info: string; livros: LivroSalvo[]; indice: number; menu?: ReactNode }) {
  const capas = livros.slice(0, 4);
  return (
    <li className="min-w-0">
      <Link href={href} className="group block outline-offset-4">
        <div className={`grid aspect-square grid-cols-2 grid-rows-2 gap-2 rounded-2xl border border-linha p-3 ${FUNDOS[indice % FUNDOS.length]}`}>
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i} className="flex min-h-0 items-center justify-center overflow-hidden">
              {capas[i] ? (
                <span className="block aspect-[2/3] h-full overflow-hidden rounded-[3px] shadow-[2px_3px_6px_-2px_rgba(59,37,27,.35)]">
                  <CapaAuto livro={capas[i]} className="h-full w-full object-cover" />
                </span>
              ) : (
                <span aria-hidden className="block aspect-[2/3] h-full rounded-[3px] border border-dashed border-bege" />
              )}
            </span>
          ))}
        </div>
      </Link>
      <div className="mt-2 flex items-start gap-1">
        <Link href={href} className="min-w-0 flex-1">
          <span className="block truncate text-[15px] leading-tight font-semibold text-ameixa">{nome}</span>
          <span className="block truncate text-[12px] text-cinza">{info}</span>
        </Link>
        {menu}
      </div>
    </li>
  );
}
