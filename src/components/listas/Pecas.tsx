import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { corDoLivro } from "@/lib/cores";
import { fundoDoTom } from "@/lib/cores-de-lista";
import type { LivroSalvo } from "@/lib/perfil-store";

/** o fundo de uma lista: a cor que a pessoa escolheu ou, sem ela, a da primeira capa */
export function fundoDaLista(livros: LivroSalvo[], tom?: string): string {
  const escolhido = fundoDoTom(tom);
  if (escolhido) return escolhido;
  const cor = livros[0] ? corDoLivro(livros[0].id) : null;
  return cor ? `color-mix(in srgb, ${cor} 24%, var(--color-creme))` : "var(--color-rosa-fundo)";
}

/** as capas de uma lista, umas sobre as outras */
export function Pilha({ livros, largura }: { livros: LivroSalvo[]; largura: number }) {
  return (
    <span aria-hidden className="flex" style={{ height: largura * 1.5 }}>
      {livros.slice(0, 4).map((l, i) => (
        <span key={l.id} className="relative block flex-none drop-shadow-md" style={{ width: largura, marginLeft: i ? -largura / 4 : 0, zIndex: 9 - i }}>
          <CapaAuto livro={l} className="h-full w-full [&>span:last-child]:hidden" />
        </span>
      ))}
      {livros.length ? null : <span className="block rounded-md border border-dashed border-bege" style={{ width: largura }} />}
    </span>
  );
}

/** a lista em destaque, de ponta a ponta */
export function ListaGrande({ href, nome, info, livros, tom }: { href: string; nome: string; info: string; livros: LivroSalvo[]; tom?: string }) {
  return (
    <Link href={href} className="block rounded-[24px] p-4" style={{ background: fundoDaLista(livros, tom) }}>
      <Pilha livros={livros} largura={76} />
      <span className="mt-3 block truncate font-revista text-[21px]">{nome}</span>
      <span className="block truncate text-[12px] text-cinza">{info}</span>
    </Link>
  );
}

export function GradeDeListas({ itens }: { itens: { chave: string; href: string; nome: string; info: string; livros: LivroSalvo[]; tom?: string }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
      {itens.map((x) => (
        <li key={x.chave} className="min-w-0">
          <Link href={x.href} className="block">
            <span className="block overflow-hidden rounded-[18px] border border-linha bg-creme-quente p-3" style={fundoDoTom(x.tom) ? { background: fundoDoTom(x.tom), borderColor: "transparent" } : undefined}><Pilha livros={x.livros} largura={52} /></span>
            <span className="mt-1.5 block truncate font-revista text-[16px] leading-tight">{x.nome}</span>
            <span className="block truncate text-[12px] text-cinza">{x.info}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
