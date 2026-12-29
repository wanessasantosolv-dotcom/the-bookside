"use client";

import { useEffect, useState } from "react";
import { AdicionarLido } from "@/components/clube/Estante";
import { LidosSemMim } from "@/components/clube/LidosSemMim";
import { useAmados } from "@/components/clube/OQueAmamos";
import { OProximo } from "@/components/clube/OProximo";
import { useClube } from "@/components/clube/Contexto";
import { CartaoDaEstante } from "@/components/estantes/CartaoDaEstante";
import type { LivroSalvo } from "@/lib/perfil-store";
import { Titulo } from "@/components/ui/Titulo";

/** A aba "livros": o que vem depois e as pastas do que o clube já leu e quer ler. */
export default function LivrosPage() {
  const [versao, setVersao] = useState("junto");
  const [aba, setAba] = useState<"proximo" | "estante">("proximo");
  useEffect(() => { const q = new URLSearchParams(window.location.search); setVersao(q.get("v") ?? "junto"); if (q.get("a") === "estante") setAba("estante"); }, []);
  if (versao === "junto") return <div className="min-w-0 space-y-10 px-4 pt-4 lg:px-0"><OProximo /><Pastas /></div>;
  return (
    <div className="min-w-0 px-4 pt-3 lg:px-0">
      <div role="group" aria-label="o que ver" className="mx-auto mb-4 flex max-w-[360px] rounded-full bg-papel p-1">
        {([["proximo", "o próximo"], ["estante", "a estante"]] as const).map(([id, nome]) => (
          <button key={id} type="button" aria-pressed={aba === id} onClick={() => setAba(id)} className={`min-h-10 flex-1 rounded-full text-[13px] font-semibold ${aba === id ? "bg-creme-quente text-ameixa shadow-sm" : "text-cinza"}`}>{nome}</button>
        ))}
      </div>
      {aba === "proximo" ? <OProximo /> : <Pastas />}
    </div>
  );
}

function Pastas() {
  const { clube, lendo, lidos, sugeridos, organizo } = useClube();
  const amados = useAmados();
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const agendado = !!lendo?.iniciado_em && lendo.iniciado_em.slice(0, 10) > new Date().toLocaleDateString("sv-SE");
  const blocos = [
    { id: "lidos", nome: "já lemos", livros: lidos },
    { id: "amados", nome: "mais amados", livros: amados },
    { id: "lendo", nome: agendado ? "leitura agendada" : "estamos lendo", livros: lendo ? [lendo] : [] },
    { id: "queremos-ler", nome: "queremos ler", livros: [...sugeridos].sort((a, b) => a.criado_em.localeCompare(b.criado_em)) },
  ];
  return (
    <section aria-label="a estante do clube">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Titulo>a estante</Titulo>
        {lidos.length ? <p className="text-[13px] text-cinza">{lidos.length} {lidos.length === 1 ? "livro" : "livros"} juntos{paginas ? ` · ${paginas.toLocaleString("pt-BR")} páginas` : ""}</p> : null}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {blocos.map((b) => <CartaoDaEstante key={b.id} id={b.id} nome={b.nome} livros={b.livros.map((l) => l.livro as LivroSalvo)} href={`/clubes/${clube.id}/estante/${b.id}`} />)}
      </ul>
      {organizo && !lidos.length ? <div className="mt-3"><AdicionarLido /></div> : null}
      <div className="mt-5 empty:hidden"><LidosSemMim /></div>
    </section>
  );
}
