"use client";

import { BlocoDaEstante } from "@/components/estantes/BlocoDaEstante";
import { LidosSemMim } from "@/components/clube/LidosSemMim";
import { useAmados } from "@/components/clube/OQueAmamos";
import { CapaDoClube, useMadeiraDoClube } from "@/components/clube/PrateleirasDoClube";
import { useClube } from "@/components/clube/Contexto";
import { Titulo } from "@/components/ui/Titulo";

/** Mesmo índice de mini-prateleiras da biblioteca, com os livros coletivos. */
export default function EstantePage() {
  const { clube, lendo, lidos, sugeridos } = useClube();
  const favoritos = useAmados();
  const madeira = useMadeiraDoClube();
  const agendado = !!lendo?.iniciado_em && lendo.iniciado_em.slice(0, 10) > new Date().toLocaleDateString("sv-SE");
  const blocos = [
    { id: "lendo", nome: "estamos lendo", livros: lendo ? [lendo] : [], info: agendado ? "leitura agendada" : undefined },
    { id: "amados", nome: "mais amados", livros: favoritos, info: "maiores notas do clube" },
    { id: "lidos", nome: "já lemos", livros: lidos },
    { id: "queremos-ler", nome: "queremos ler", livros: [...sugeridos].sort((a, b) => a.criado_em.localeCompare(b.criado_em)) },
  ];
  return (
    <div className="min-w-0 px-4 pt-4 lg:px-0">
      <Titulo nivel="tela">estante do clube</Titulo>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-5">
        {blocos.map(b => <BlocoDaEstante key={b.id} b={b} href={`/clubes/${clube.id}/estante/${b.id}`} madeira={madeira} tituloEmDuasLinhas renderCapa={(livro, altura) => <CapaDoClube livro={livro} altura={altura} />} />)}
      </ul>
      <div className="mt-5 empty:hidden"><LidosSemMim /></div>
    </div>
  );
}
