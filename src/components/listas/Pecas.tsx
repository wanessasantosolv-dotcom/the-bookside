import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import type { LivroSalvo } from "@/lib/perfil-store";

/** fundos que se revezam, para as listas não ficarem todas iguais */
export const FUNDOS = ["bg-rosa-fundo", "bg-manteiga", "bg-creme-quente"];

/** as capas de uma lista, umas sobre as outras */
export function Pilha({ livros, largura }: { livros: LivroSalvo[]; largura: number }) {
  return (
    <span aria-hidden className="flex" style={{ height: largura * 1.5 }}>
      {livros.slice(0, 4).map((l, i) => (
        <span key={l.id} className="relative block flex-none drop-shadow-md" style={{ width: largura, marginLeft: i ? -largura / 3 : 0, zIndex: 9 - i }}>
          <CapaAuto livro={l} className="h-full w-full [&>span:last-child]:hidden" />
        </span>
      ))}
      {livros.length ? null : <span className="block rounded-md border border-dashed border-bege" style={{ width: largura }} />}
    </span>
  );
}

/** a lista em destaque, de ponta a ponta */
export function ListaGrande({ href, nome, info, livros }: { href: string; nome: string; info: string; livros: LivroSalvo[] }) {
  return (
    <Link href={href} className="block rounded-[24px] bg-rosa-fundo p-4">
      <Pilha livros={livros} largura={76} />
      <span className="mt-3 block truncate font-revista text-[21px]">{nome}</span>
      <span className="block truncate text-[12px] text-cinza">{info}</span>
    </Link>
  );
}

export function GradeDeListas({ itens }: { itens: { chave: string; href: string; nome: string; info: string; livros: LivroSalvo[] }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
      {itens.map((x) => (
        <li key={x.chave} className="min-w-0">
          <Link href={x.href} className="block">
            <span className="block overflow-hidden rounded-[18px] border border-linha bg-creme-quente p-3"><Pilha livros={x.livros} largura={52} /></span>
            <span className="mt-1.5 block truncate font-revista text-[16px] leading-tight">{x.nome}</span>
            <span className="block truncate text-[12px] text-cinza">{x.info}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
