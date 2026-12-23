import Link from "next/link";
import type { ReactNode } from "react";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export const MADEIRAS = [
  ["Nogueira", "#AC805C", "#80563C", "#573723"],
  ["Carvalho", "#E6C9A5", "#C6A17A", "#98734E"],
  ["Bordô", "#A65560", "#711427", "#410C17"],
  ["Oliva", "#A0A77B", "#68704B", "#454B32"],
  ["Creme", "#FFF2DC", "#DCCDB6", "#AC9A80"],
  ["Azul", "#B6D3EB", "#7195B1", "#4D708D"],
  ["Rosa", "#E5B3BE", "#C77D7C", "#96545C"],
  ["Ébano", "#64605C", "#3B3633", "#211D1B"],
] as const;

export function Madeira({ indice }: { indice: number }) {
  const [, topo, frente, sombra] = MADEIRAS[indice] ?? MADEIRAS[0];
  return <div aria-hidden className="relative">
    <div className="h-[6px]" style={{ background: topo, clipPath: "polygon(4% 0,96% 0,100% 100%,0 100%)" }} />
    <div className="h-[11px] rounded-b-[2px]" style={{ background: `repeating-linear-gradient(2deg, transparent 0 3px, ${sombra}55 4px, transparent 5px), linear-gradient(${frente},${sombra})`, borderTop: `1px solid ${topo}`, boxShadow: "0 5px 7px -4px #38251b66" }} />
  </div>;
}

/** uma estante no índice: mini prateleira de madeira com as primeiras capas, nome e quantidade (celular e computador) */
export function BlocoDaEstante<T extends { id: string }>({ b, href, menu, madeira, renderCapa, tituloEmDuasLinhas = false }: { b: { id: string; nome: string; livros: T[]; info?: string }; href: string; menu?: ReactNode; madeira: number; renderCapa: (livro: T, altura: number) => ReactNode; tituloEmDuasLinhas?: boolean }) {
  const capas = b.livros.slice(0, 4);
  return (
    <li id={b.id} className="group min-w-0 rounded-lg p-2.5 sm:p-4">
      <div className={`mb-2 flex items-start justify-between gap-1 overflow-hidden ${tituloEmDuasLinhas ? "h-[90px] sm:h-[60px]" : "h-[60px] sm:h-[52px]"}`}>
        <Link href={href} className="min-w-0 flex-1">
          <span className={`block text-[17px] leading-tight font-medium min-[400px]:text-[19px] tracking-[-.025em] text-ameixa decoration-1 underline-offset-4 group-hover:underline sm:text-[20px] ${tituloEmDuasLinhas ? "line-clamp-2" : "truncate"}`}>
            {b.nome}
          </span>
          <span className="line-clamp-3 text-[11px] leading-tight text-cinza sm:line-clamp-2 sm:text-[13px]">
            {plural(b.livros.length, "livro", "livros")}
            {b.info ? ` · ${b.info}` : ""}
          </span>
        </Link>
        <div className="-mt-1 -mr-2 shrink-0">{menu}</div>
      </div>
      <Link href={href} className="block outline-offset-4" aria-label={`${b.nome}, ${plural(b.livros.length, "livro", "livros")}`}>
        <div className="flex h-[84px] items-end gap-1 overflow-hidden px-1 sm:h-[112px] sm:gap-2">
          {capas.length ? (
            capas.map((l, i) => (
              <span
                key={l.id}
                className={`flex-none transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none ${i >= 2 ? "hidden min-[400px]:block" : ""}`}
                style={{ transitionDelay: `${i * 30}ms` }}
              >
                <span className="sm:hidden">
                  {renderCapa(l, 72)}
                </span>
                <span className="hidden sm:block">
                  {renderCapa(l, 100)}
                </span>
              </span>
            ))
          ) : (
            <span className="mb-3 text-[13px] text-cinza">ainda sem livros</span>
          )}
        </div>
        <Madeira indice={madeira} />
      </Link>
    </li>
  );
}
