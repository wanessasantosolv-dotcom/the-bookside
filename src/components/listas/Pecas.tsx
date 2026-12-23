import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";

/** o fundo de uma lista vem da cor da primeira capa: cada lista ganha o seu tom, sempre o mesmo */
export function fundoDaLista(livros: LivroSalvo[]): string {
  const cor = livros[0] ? corDoLivro(livros[0].id) : null;
  return cor ? `color-mix(in srgb, ${cor} 24%, var(--color-creme))` : "var(--color-rosa-fundo)";
}

/** as capas da lista bem desfocadas por trás do card: o card ganha as cores dos livros */
export function FundoDesfocado({ livros }: { livros: LivroSalvo[] }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] [transform:translateZ(0)] [-webkit-mask-image:-webkit-radial-gradient(white,black)]">
      <span className="absolute inset-0 bg-creme-quente" />
      {livros.slice(0, 3).map((l, i) => (
        <span key={l.id} className="absolute block h-[130%] w-[60%] opacity-60 blur-3xl" style={{ left: `${i * 32 - 8}%`, top: i % 2 ? "-10%" : "-25%" }}>
          <CapaAuto livro={l} className="h-full w-full [&>span:last-child]:hidden" />
        </span>
      ))}
      <span className="absolute inset-0 bg-creme/45" />
    </span>
  );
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

/** as capas abertas em leque, no alto de uma lista */
export function Leque({ livros }: { livros: LivroSalvo[] }) {
  const giro = [-9, -3, 4, 11];
  const lado = [-118, -72, -20, 36];
  const larg = [86, 92, 98, 86];
  return (
    <span aria-hidden className="relative mx-auto mt-1 block h-[172px] w-[260px]">
      {livros.slice(0, 4).map((l, i) => (
        <span key={l.id} className="absolute block drop-shadow-lg" style={{ left: `calc(50% + ${lado[i]}px)`, top: i === 2 ? 0 : 8 + (i % 2) * 4, width: larg[i], transform: `rotate(${giro[i]}deg)`, zIndex: 5 - Math.abs(i - 2) }}>
          <CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" />
        </span>
      ))}
    </span>
  );
}

/** a lista em destaque, de ponta a ponta */
export function ListaGrande({ href, nome, info, livros }: { href: string; nome: string; info: string; livros: LivroSalvo[] }) {
  return (
    <Link href={href} className="relative isolate block overflow-hidden rounded-[24px] p-4">
      <FundoDesfocado livros={livros} />
      <span className="relative block"><Pilha livros={livros} largura={76} /></span>
      <span className="relative mt-3 block truncate font-revista text-[21px]">{nome}</span>
      <span className="relative block truncate text-[12px] text-ameixa/80">{info}</span>
    </Link>
  );
}

export function GradeDeListas({ itens }: { itens: { chave: string; href: string; nome: string; info: string; livros: LivroSalvo[] }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
      {itens.map((x) => (
        <li key={x.chave} className="min-w-0">
          <Link href={x.href} className="block">
            <span className="relative isolate block overflow-hidden rounded-[18px] border border-linha bg-creme-quente p-3"><FundoDesfocado livros={x.livros} /><span className="relative block"><Pilha livros={x.livros} largura={52} /></span></span>
            <span className="mt-1.5 block truncate font-revista text-[16px] leading-tight">{x.nome}</span>
            <span className="block truncate text-[12px] text-cinza">{x.info}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
