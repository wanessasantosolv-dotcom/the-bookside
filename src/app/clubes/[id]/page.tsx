"use client";

import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { useClube } from "@/components/clube/Contexto";
import { FaseEncontro, FaseEscolher, FaseFechar, FaseLendo, NotaPendente, Trilha } from "@/components/clube/Fases";
import { fichasDoClube, type Ficha } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

/** Primeiros passos de quem acabou de criar o clube. Some sozinho quando tudo estiver feito. */
function PrimeirosPassos() {
  const { clube, membros, livros, encontros, organizo } = useClube();
  if (!organizo) return null;
  const passos = [
    { feito: membros.length > 1, nome: "Convidar pessoas", href: `/clubes/${clube.id}/pessoas` },
    { feito: livros.length > 0, nome: "Sugerir ou escolher o primeiro livro" },
    { feito: encontros.length > 0, nome: "Marcar o primeiro encontro" },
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

function Lidos() {
  const { lidos } = useClube();
  const fichas = useConsulta(() => fichasDoClube(lidos.map((l) => l.id)), [lidos.map((l) => l.id).join()]);
  if (!lidos.length) return null;
  const mediaDe = (id: string) => {
    const ns = (fichas.dados ?? []).filter((f: Ficha) => f.clube_livro_id === id && f.nota).map((f) => f.nota as number);
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null;
  };
  return (
    <section aria-labelledby="lidos" className="mt-8">
      <h2 id="lidos" className="font-revista text-[22px] text-ameixa">
        Já lemos <span className="text-[15px] text-cinza">· {lidos.length}</span>
      </h2>
      <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5 lg:grid-cols-6">
        {lidos.map((l) => {
          const m = mediaDe(l.id);
          return (
            <li key={l.id}>
              <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} className="block">
              <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[4px] shadow-sm" />
              <p className="mt-1.5 line-clamp-2 text-[12px] font-semibold leading-snug text-tinta">{l.livro.titulo}</p>
              <p className="text-[11px] text-cinza">
                {m !== null ? `${m.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ★` : "sem notas"}
                {l.encerrado_em ? ` · ${new Date(l.encerrado_em).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", "")}` : ""}
              </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function ClubePage() {
  const { fase } = useClube();
  return (
    <div className="space-y-4 px-6 pt-5 lg:px-0">
      <Trilha fase={fase} />
      <PrimeirosPassos />
      {fase === "escolher" ? (
        <>
          <FaseEscolher />
          <NotaPendente />
        </>
      ) : fase === "lendo" ? (
        <FaseLendo />
      ) : fase === "encontro" ? (
        <FaseEncontro />
      ) : (
        <FaseFechar />
      )}
      <Lidos />
    </div>
  );
}
