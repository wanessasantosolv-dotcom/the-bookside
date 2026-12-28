"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CapaDoLivro } from "@/components/estantes/Biblioteca";
import { corDoLivro } from "@/lib/cores";
import { croma, useCorDaCapa } from "@/lib/corDaCapa";
import type { LivroSalvo } from "@/lib/perfil-store";

const LARGURA = 64;
/** o leque: a primeira capa fica no meio e na frente, inteira; as outras duas aparecem atrás */
const LUGAR = [
  { x: 0, y: 0, giro: 0 },
  { x: -36, y: 7, giro: -10 },
  { x: 36, y: 7, giro: 10 },
];
const EM_DUPLA = [
  { x: 19, y: 3, giro: 6 },
  { x: -19, y: 3, giro: -6 },
];

/** cada estante pega as cores das próprias capas; o véu claro (ou escuro) mantém o nome legível */
function Aura({ livros }: { livros: LivroSalvo[] }) {
  const [a, b, c] = livros;
  const corA = useCorDaCapa(a?.capa), corB = useCorDaCapa(b?.capa), corC = useCorDaCapa(c?.capa);
  if (!a) return <span aria-hidden className="absolute inset-0 rounded-3xl bg-papel" />;
  // a capa mais colorida pinta o fundo: uma capa branca na frente deixaria o cartão sumir na página
  const cores = [corA ?? corDoLivro(a.id), b ? (corB ?? corDoLivro(b.id)) : null, c ? (corC ?? corDoLivro(c.id)) : null].filter((x): x is string => !!x).sort((x, y) => croma(y) - croma(x));
  if (croma(cores[0]) < 0.1) return <span aria-hidden className="absolute inset-0 rounded-3xl bg-linha" />;
  const [um, dois = um, tres = um] = cores.filter((x) => croma(x) >= 0.1);
  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden rounded-3xl">
      <span
        className="absolute inset-0 saturate-150"
        style={{ background: `radial-gradient(85% 75% at 8% 8%, ${dois}, transparent 75%), radial-gradient(85% 75% at 95% 15%, ${tres}, transparent 75%), ${um}` }}
      />
      <span className="absolute inset-0 bg-creme-quente/65" />
    </span>
  );
}

/** uma estante no índice: as primeiras capas em leque, o nome e quantos livros tem */
export function CartaoDaEstante({ id, nome, livros, href, menu }: { id: string; nome: string; livros: LivroSalvo[]; href: string; menu?: ReactNode }) {
  const capas = livros.slice(0, 3);
  const lugares = capas.length === 2 ? EM_DUPLA : LUGAR;
  const quantos = `${livros.length} ${livros.length === 1 ? "livro" : "livros"}`;
  return (
    <li id={id} className="group relative min-w-0">
      <Aura livros={capas} />
      <Link href={href} aria-label={`${nome}, ${quantos}`} className="relative block rounded-3xl px-3 pt-5 pb-3 transition-transform duration-200 active:scale-[.97] motion-reduce:transition-none">
        <span className="relative block h-[108px]">
          {capas.length ? capas.map((l, i) => (
            <span
              key={l.id}
              className="absolute top-0 left-1/2 transition-transform duration-300 motion-reduce:transition-none"
              style={{ zIndex: capas.length - i, marginLeft: -LARGURA / 2, transform: `translate(${lugares[i].x}px, ${lugares[i].y}px) rotate(${lugares[i].giro}deg)` }}
            >
              <CapaDoLivro livro={l} altura={LARGURA * 1.5} className="!block !rounded-md" />
            </span>
          )) : <span className="grid h-full place-items-center text-[13px] text-cinza">ainda sem livros</span>}
        </span>
        <span className="flex items-center justify-between gap-2 pt-2 pl-1">
          <span className="min-w-0 truncate text-[15px] font-semibold text-ameixa">{nome}</span>
          <span className="flex-none rounded-full bg-creme-quente/85 px-2 text-[13px] leading-6 font-semibold text-ameixa tabular-nums">{livros.length}</span>
        </span>
      </Link>
      {menu ? <div className="absolute top-1 right-0">{menu}</div> : null}
    </li>
  );
}
