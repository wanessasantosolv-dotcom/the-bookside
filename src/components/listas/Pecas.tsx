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
export type DetalhesDaLista = { descricao?: string; autores?: string; paginas?: number; lidos?: number; total?: number; queroLer?: number };

export function ListaGrande({ href, nome, info, livros, detalhes }: { href: string; nome: string; info: string; livros: LivroSalvo[]; detalhes?: DetalhesDaLista }) {
  const chips = [
    detalhes?.queroLer ? `${detalhes.queroLer} no seu quero ler` : null,
    detalhes?.paginas ? `${detalhes.paginas.toLocaleString("pt-BR")} páginas` : null,
  ].filter(Boolean) as string[];
  return (
    <Link href={href} className="relative isolate block overflow-hidden rounded-[24px] p-4 lg:flex lg:items-end lg:gap-7 lg:p-6">
      <FundoDesfocado livros={livros} />
      <span className="relative block flex-none"><Pilha livros={livros} largura={76} /></span>
      <span className="relative mt-3 block min-w-0 lg:mt-0 lg:flex-1">
        <span className="block font-revista text-[21px] leading-tight lg:text-[26px]">{nome}</span>
        <span className="block text-[12px] text-ameixa/80 lg:text-[13px]">{info}</span>
        {detalhes?.descricao ? <span className="mt-2 line-clamp-2 block max-w-[62ch] text-[13.5px] leading-snug text-ameixa/90">{detalhes.descricao}</span> : null}
        {detalhes?.autores ? <span className="mt-1.5 block truncate text-[12.5px] text-ameixa/80">{detalhes.autores}</span> : null}
        {detalhes?.total ? (
          <span className="mt-2.5 block max-w-[420px]">
            <span className="block text-[12px] font-bold text-bordo">{detalhes.lidos ? `${detalhes.lidos} de ${detalhes.total} lidos por você` : `você ainda não leu nenhum dos ${detalhes.total}`}</span>
            <span aria-hidden className="mt-1 block h-2 overflow-hidden rounded-full bg-creme/70"><span className="block h-full rounded-full bg-bordo" style={{ width: `${Math.max(detalhes.lidos ? 4 : 0, Math.round(((detalhes.lidos ?? 0) / detalhes.total) * 100))}%` }} /></span>
          </span>
        ) : null}
        {chips.length ? <span className="mt-2.5 flex flex-wrap gap-1.5">{chips.map((c) => <span key={c} className="rounded-full bg-creme/70 px-2.5 py-1 text-[11.5px] font-bold text-bordo">{c}</span>)}</span> : null}
      </span>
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
