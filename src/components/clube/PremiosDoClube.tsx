"use client";

import { useMemo } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import type { Dados } from "@/components/clube/Conquistas";
import { DesenhoDoPremio } from "@/components/clube/DesenhoDoPremio";
import { extrasDosPremios, premiosDe } from "@/components/clube/premios";
import { Avatar } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";
import type { Membro } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

export function PremiosDoClube({ d, ano }: { d: Dados | null | undefined; ano: number | null }) {
  const { clube, membros, livros, eu } = useClube();
  const disputa = membros.length > 1;
  const extras = useConsulta(() => (disputa ? extrasDosPremios(clube.id, membros, livros, ano) : Promise.resolve(null)), [clube.id, membros.length, livros.length, ano, disputa]);
  const premios = useMemo(() => (d && disputa && extras.dados ? premiosDe(membros, livros, d, extras.dados, ano) : []), [d, disputa, extras.dados, membros, livros, ano]);
  const nome = (m: Membro) => (m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém");
  if (!premios.length) return null;
  return (
    <>
            <Titulo className="mt-8">{ano === null ? "prêmios do clube" : `prêmios de ${ano}`}</Titulo>
            <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {premios.map((p) => (
                <li key={p.id} className="flex flex-col items-center rounded-2xl border border-linha bg-creme-quente px-3 py-4 text-center">
                  <DesenhoDoPremio id={p.id} className="size-20" />
                  <p className="mt-2.5 font-revista text-[19px] leading-tight text-bordo italic">{p.nome}</p>
                  <p className="text-[12px] text-cinza">{p.porque}</p>
                  <p className="mt-2 flex -space-x-2">
                    {p.quem.slice(0, 3).map((m) => (
                      <Avatar key={m.usuario_id} pessoa={m.pessoa} tamanho={28} />
                    ))}
                  </p>
                  <p className="mt-1 text-[13px] font-semibold text-tinta">{p.quem.length > 2 ? `${nome(p.quem[0])} e +${p.quem.length - 1}` : p.quem.map(nome).join(" e ")}</p>
                  <p className="text-[12px] text-cinza">{p.detalhe}</p>
                </li>
              ))}
            </ul>
    </>
  );
}
