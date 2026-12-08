"use client";

import Link from "next/link";
import { useClube } from "@/components/clube/Contexto";
import { LidosSemMim } from "@/components/clube/LidosSemMim";
import { BlocoDaFase } from "@/components/clube/BlocoDaFase";
import { CartaoEncontro, FaseEncontro, FaseEscolher, FaseFechar, NotaPendente } from "@/components/clube/Fases";

/** Primeiros passos de quem acabou de criar o clube. Some sozinho quando tudo estiver feito. */
function PrimeirosPassos() {
  const { clube, membros, livros, encontros, organizo, modoEncontro } = useClube();
  if (!organizo) return null;
  const passos = [
    { feito: membros.length > 1, nome: "Convidar pessoas", href: `/clubes/${clube.id}/pessoas` },
    { feito: livros.length > 0, nome: "Sugerir ou escolher o primeiro livro" },
    ...(modoEncontro === "sempre" ? [{ feito: encontros.length > 0, nome: "Marcar o primeiro encontro" }] : []),
  ];
  if (passos.every((p) => p.feito) || livros.some((l) => l.estado === "lido")) return null;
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
  const { fase, encontro } = useClube();
  return (
    <div className="space-y-4 px-6 pt-5 lg:px-0">
      <BlocoDaFase key={fase} />
      <PrimeirosPassos />
      {fase === "escolher" ? (
        <>
          <div id="minha-acao" className="scroll-mt-24">
            <FaseEscolher />
          </div>
          <NotaPendente />
        </>
      ) : fase === "lendo" || fase === "encontro" ? (
        // o livro sempre em cima; se há encontro marcado, o cartãozinho dele vem embaixo
        <FaseEncontro />
      ) : (
        <>
          <FaseFechar />
          {/* no fechamento ainda dá para marcar a conversa, num cartão à parte */}
          {!encontro ? <CartaoEncontro /> : null}
        </>
      )}
      <LidosSemMim />
    </div>
  );
}
