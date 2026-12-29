import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";

/** o fundo de uma lista vem da cor da primeira capa: cada lista ganha o seu tom, sempre o mesmo */
export function fundoDaLista(livros: LivroSalvo[]): string {
  const cor = livros[0] ? corDoLivro(livros[0].id) : null;
  return cor ? `color-mix(in srgb, ${cor} 24%, var(--color-creme))` : "var(--color-rosa-fundo)";
}

export { FundoDesfocado } from "./FundoDesfocado";
import { FundoDesfocado } from "./FundoDesfocado";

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
    <Link href={href} className="relative isolate flex items-center gap-4 overflow-hidden rounded-3xl p-3 lg:items-end lg:gap-8 lg:p-6">
      <FundoDesfocado livros={livros} />
      {/* no celular, baixinho: três capas ao lado do texto. o resto fica para dentro da lista */}
      <span className="relative block flex-none lg:hidden"><Pilha livros={livros.slice(0, 3)} largura={48} /></span>
      <span className="relative hidden flex-none lg:block"><Pilha livros={livros} largura={76} /></span>
      <span className="relative block min-w-0 flex-1">
        <span className="line-clamp-2 font-revista text-[15px] leading-tight font-semibold lg:text-[28px] lg:font-normal">{nome}</span>
        <span className="mt-1 block truncate text-[12px] text-ameixa/80 lg:text-[13px]">{info}</span>
        {detalhes?.descricao ? <span className="mt-2 line-clamp-2 max-w-[62ch] max-lg:hidden text-[13.5px] leading-snug text-ameixa/90">{detalhes.descricao}</span> : null}
        {detalhes?.autores ? <span className="mt-2 hidden truncate text-[13px] text-ameixa/80 lg:block">{detalhes.autores}</span> : null}
        {detalhes?.total ? (
          <span className="mt-2 flex max-w-[420px] items-center gap-2 lg:mt-3">
            <span aria-label={`você leu ${detalhes.lidos ?? 0} de ${detalhes.total}`} className="flex-none text-[12px] font-semibold text-bordo tabular-nums">{detalhes.lidos ?? 0}/{detalhes.total} lidos</span>
            <span aria-hidden className="block h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-ameixa/15"><span className="block h-full rounded-full bg-bordo" style={{ width: `${Math.max(detalhes.lidos ? 4 : 0, Math.round(((detalhes.lidos ?? 0) / detalhes.total) * 100))}%` }} /></span>
          </span>
        ) : null}
        {chips.length ? <span className="mt-3 hidden flex-wrap gap-2 lg:flex">{chips.map((c) => <span key={c} className="rounded-full bg-creme/70 px-3 py-1 text-[12px] font-bold text-bordo">{c}</span>)}</span> : null}
      </span>
    </Link>
  );
}

export function GradeDeListas({ itens, duas = false }: { /** só duas por fileira, para caber em meia tela */ duas?: boolean; itens: { chave: string; href: string; nome: string; info: string; livros: LivroSalvo[] }[] }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-3 gap-y-4 ${duas ? "" : "sm:grid-cols-3 lg:grid-cols-4"}`}>
      {itens.map((x) => (
        <li key={x.chave} className="min-w-0">
          <Link href={x.href} className="block">
            <span className="relative isolate block overflow-hidden rounded-[16px] border border-linha bg-creme-quente p-3"><FundoDesfocado livros={x.livros} /><span className="relative block"><Pilha livros={x.livros} largura={52} /></span></span>
            <span className="mt-2 block truncate font-revista text-[16px] leading-tight">{x.nome}</span>
            <span className="block truncate text-[12px] text-cinza">{x.info}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
