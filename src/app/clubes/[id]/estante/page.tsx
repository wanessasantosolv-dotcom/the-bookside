"use client";

import { AdicionarLido } from "@/components/clube/Estante";
import { LidosSemMim } from "@/components/clube/LidosSemMim";
import { useAmados } from "@/components/clube/OQueAmamos";
import { useClube } from "@/components/clube/Contexto";
import { CartaoDaEstante } from "@/components/estantes/CartaoDaEstante";
import type { LivroSalvo } from "@/lib/perfil-store";
import { Titulo } from "@/components/ui/Titulo";

/** A estante do clube: os mesmos cartões da estante pessoal, com os livros de todo mundo. */
export default function EstantePage() {
  const { clube, lendo, lidos, sugeridos, organizo } = useClube();
  const amados = useAmados();
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const agendado = !!lendo?.iniciado_em && lendo.iniciado_em.slice(0, 10) > new Date().toLocaleDateString("sv-SE");
  const blocos = [
    { id: "lendo", nome: agendado ? "leitura agendada" : "estamos lendo", livros: lendo ? [lendo] : [] },
    { id: "amados", nome: "mais amados", livros: amados },
    { id: "lidos", nome: "já lemos", livros: lidos },
    { id: "queremos-ler", nome: "queremos ler", livros: [...sugeridos].sort((a, b) => a.criado_em.localeCompare(b.criado_em)) },
  ];
  return (
    <div className="min-w-0 px-4 pt-4 lg:px-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Titulo nivel="tela">estante</Titulo>
        {lidos.length ? <p className="text-[13px] text-cinza">{lidos.length} {lidos.length === 1 ? "livro" : "livros"} juntos{paginas ? ` · ${paginas.toLocaleString("pt-BR")} páginas` : ""}</p> : null}
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {blocos.map((b) => <CartaoDaEstante key={b.id} id={b.id} nome={b.nome} livros={b.livros.map((l) => l.livro as LivroSalvo)} href={`/clubes/${clube.id}/estante/${b.id}`} />)}
      </ul>
      {organizo && !lidos.length ? <div className="mt-3"><AdicionarLido /></div> : null}
      <div className="mt-5 empty:hidden"><LidosSemMim /></div>
    </div>
  );
}
