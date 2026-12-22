"use client";

import Link from "next/link";
import { useClube } from "@/components/clube/Contexto";
import { NotaPendente } from "@/components/clube/Fases";
import { ABRIR_MEMBROS } from "@/components/clube/MembrosDoClube";
import { Mural } from "@/components/clube/Mural";

/** Primeiros passos de quem acabou de criar o clube. Some sozinho quando tudo estiver feito. */
function PrimeirosPassos() {
  const { clube, membros, livros, encontros, organizo, modoEncontro } = useClube();
  if (!organizo) return null;
  // os livros de antes do app não contam como a primeira leitura daqui
  const daqui = livros.filter((l) => !l.livro.historico);
  const passos: { feito: boolean; nome: string; href?: string; abrir?: () => void }[] = [
    { feito: (clube.metas as { sugestoesConfiguradas?: boolean } | null)?.sugestoesConfiguradas === true, nome: "Definir quantas sugestões cada pessoa pode fazer por mês", href: `/clubes/${clube.id}/ajustes#sugestoes-mensais` },
    { feito: membros.length > 1, nome: "Convidar pessoas", abrir: () => window.dispatchEvent(new Event(ABRIR_MEMBROS)) },
    { feito: daqui.length > 0, nome: "Sugerir ou escolher o primeiro livro", href: `/clubes/${clube.id}/escolhas` },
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
              <Link href={p.href} className="inline-flex min-h-9 items-center font-semibold text-bordo underline-offset-4 hover:underline">
                {p.nome}
              </Link>
            ) : p.abrir && !p.feito ? (
              <button type="button" onClick={p.abrir} className="min-h-9 font-semibold text-bordo underline-offset-4 hover:underline">
                {p.nome}
              </button>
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
    <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 pt-2 lg:max-w-none lg:px-0 lg:pt-0">
      <Mural>
        <NotaPendente />
        <PrimeirosPassos />
      </Mural>
    </div>
  );
}
