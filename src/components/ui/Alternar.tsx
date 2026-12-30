import Link from "next/link";
import type { ReactNode } from "react";

/*
 * Os menus do app são três, e só três:
 *  - MenuSecoes: texto com tracinho, para mudar de página ou de seção;
 *  - Alternar: trilho com a pílula clara, para trocar o que se vê na mesma tela (de duas a quatro opções);
 *  - Filtros: pílulas soltas, para filtrar uma lista ou escolher entre muitas opções.
 */

type Opcao<T extends string> = { id: T; nome: string; /** no lugar do nome, ou ao lado dele */ icone?: ReactNode; /** contagem, cadeado… */ extra?: ReactNode; href?: string };

/** trocar o que se vê na mesma tela: o trilho com a pílula clara */
export function Alternar<T extends string>({ opcoes, valor, aoMudar, rotulo, cheio = true, soIcones = false, desligado, className = "" }: {
  opcoes: readonly Opcao<T>[];
  valor: T;
  aoMudar?: (id: T) => void;
  rotulo: string;
  /** ocupa a largura toda, com as partes iguais; sem isso, cada parte tem o tamanho do nome */
  cheio?: boolean;
  /** só o desenho; o nome fica para quem usa leitor de tela */
  soIcones?: boolean;
  desligado?: boolean;
  className?: string;
}) {
  const parte = (on: boolean) => `flex min-h-9 min-w-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors disabled:opacity-50 ${cheio ? "flex-1 px-2" : soIcones ? "w-10" : "px-4"} ${on ? "bg-creme-quente text-bordo shadow-[0_2px_6px_-2px_rgba(60,10,25,.35)]" : "text-cinza"}`;
  const dentro = (o: Opcao<T>) => <>{o.icone}{soIcones ? null : <span className="truncate">{o.nome}</span>}{o.extra}</>;
  const links = opcoes.some((o) => o.href);
  const Caixa = links ? "nav" : "div";
  return (
    <Caixa role={links ? undefined : "group"} aria-label={rotulo} className={`flex rounded-full bg-linha/60 p-1 ${cheio ? "" : "w-fit flex-none"} ${className}`}>
      {opcoes.map((o) => {
        const on = o.id === valor;
        return o.href
          ? <Link key={o.id} href={o.href} replace scroll={false} aria-current={on ? "page" : undefined} className={parte(on)}>{dentro(o)}</Link>
          : <button key={o.id} type="button" aria-pressed={on} aria-label={soIcones ? o.nome : undefined} title={soIcones ? o.nome : undefined} disabled={desligado} onClick={() => aoMudar?.(o.id)} className={parte(on)}>{dentro(o)}</button>;
      })}
    </Caixa>
  );
}

/** a pílula de filtro, para as telas que montam a fila por conta própria */
export const pilulaDeFiltro = (on: boolean) => `inline-flex min-h-10 flex-none items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-colors disabled:opacity-50 ${on ? "bg-bordo text-creme" : "bg-papel text-ameixa"}`;

/** filtrar ou escolher entre muitas opções: pílulas soltas, que quebram a linha ou rolam de lado */
export function Filtros<T extends string>({ opcoes, valor, aoMudar, rotulo, rola = false, desligado, className = "" }: {
  opcoes: readonly { id: T; nome: string }[];
  valor: T;
  aoMudar: (id: T) => void;
  rotulo: string;
  /** numa linha só, que passa de lado */
  rola?: boolean;
  desligado?: boolean;
  className?: string;
}) {
  return (
    <div role="group" aria-label={rotulo} className={`flex gap-2 ${rola ? "overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "flex-wrap"} ${className}`}>
      {opcoes.map((o) => <button key={o.id} type="button" aria-pressed={valor === o.id} disabled={desligado} onClick={() => aoMudar(o.id)} className={pilulaDeFiltro(valor === o.id)}>{o.nome}</button>)}
    </div>
  );
}

const desenho = { "aria-hidden": true, className: "size-5 flex-none", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const DesenhoLista = () => <svg {...desenho}><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>;
export const DesenhoGrade = () => <svg {...desenho}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></svg>;
