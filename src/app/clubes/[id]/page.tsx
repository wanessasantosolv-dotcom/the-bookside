"use client";

import Link from "next/link";
import { useClube } from "@/components/clube/Contexto";
import { NotaPendente } from "@/components/clube/Fases";
import { Mural } from "@/components/clube/Mural";

/** Primeiros passos de quem acabou de criar o clube. Some sozinho quando tudo estiver feito. */
function PrimeirosPassos() {
  const { clube, membros, livros, encontros, organizo, modoEncontro } = useClube();
  if (!organizo) return null;
  // os livros de antes do app não contam como a primeira leitura daqui
  const daqui = livros.filter((l) => !l.livro.historico);
  const passos = [
    { feito: membros.length > 1, nome: "Convidar pessoas", href: `/clubes/${clube.id}/jornada#membros` },
    { feito: daqui.length > 0, nome: "Sugerir ou escolher o primeiro livro" },
    ...(modoEncontro === "sempre" ? [{ feito: encontros.length > 0, nome: "Marcar o primeiro encontro" }] : []),
  ];
  if (passos.every((p) => p.feito) || daqui.some((l) => l.estado === "lido")) return null;
  return (
    <section aria-label="Primeiros passos" className="rounded-2xl bg-rosa-fundo/60 p-5">
      <p className="font-revista text-[20px] text-ameixa">Primeiros passos</p>
      <ol className="mt-3 space-y-2">
        {passos.map((p, i) => (
          <li key={p.nome} className="flex items-center gap-3 text-[14px]">
            <span className={`grid size-6 flex-none place-items-center rounded-full text-[12px] font-semibold ${p.feito ? "bg-bordo text-creme" : "border border-bordo/40 text-bordo"}`}>
              {p.feito ? "✓" : i + 1}
            </span>
            {p.href && !p.feito ? (
              <Link href={p.href} className="font-semibold text-bordo underline-offset-4 hover:underline">
                {p.nome}
              </Link>
            ) : (
              <span className={p.feito ? "text-cinza line-through" : "text-tinta"}>{p.nome}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function ClubePage() {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 pt-4 lg:max-w-none lg:px-0">
      <div className="space-y-3 empty:hidden">
        <NotaPendente />
        <PrimeirosPassos />
      </div>
      <Mural />
    </div>
  );
}
