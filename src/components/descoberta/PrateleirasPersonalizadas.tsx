"use client";

import { useId, useMemo } from "react";
import { Fileira } from "@/components/descobrir/Secoes";
import { chaveTitulo } from "@/lib/catalogo";
import { livrosDaCuradoria } from "@/lib/curadoria-visual";
import { sementesPrateleiras } from "@/lib/sementes-prateleiras";
import { generosDasCategorias } from "@/lib/generos";
import { usePerfil } from "@/lib/perfil-store";
import { ordenarPrateleiras, type PrateleiraDescobrir } from "@/lib/prateleiras-descobrir";

function Prateleira({ prateleira, naEstante, explorar }: {
  prateleira: PrateleiraDescobrir;
  naEstante: Set<string>;
  explorar: (consulta: string) => void;
}) {
  const id = useId();
  const itens = useMemo(
    () => livrosDaCuradoria(sementesPrateleiras[prateleira.id], naEstante),
    [prateleira.id, naEstante],
  );
  return (
    <section aria-labelledby={id} className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 id={id} className="font-revista text-lg text-ameixa">{prateleira.nome}</h3>
        <button type="button" onClick={() => explorar(prateleira.nome)} aria-label={`Ver mais em ${prateleira.nome}`} className="min-h-11 shrink-0 text-xs font-semibold text-bordo hover:underline">Ver mais</button>
      </div>
      {itens.length ? <Fileira itens={itens} prefetch={false} /> : <p className="text-sm text-cinza">Veja mais resultados na busca.</p>}
    </section>
  );
}

export function PrateleirasPersonalizadas({ explorar }: { explorar: (consulta: string) => void }) {
  const livros = usePerfil((s) => s.livros);
  const gostos = usePerfil((s) => s.gostos);
  const [paraVoce, alem] = useMemo(() => {
    const historico = livros.flatMap((livro) => {
      if ((livro.status !== "lido" && livro.status !== "lendo") || (livro.nota && livro.nota < 3)) return [];
      const { genero, secundarios, tags } = livro.classificacao ?? {};
      const generos = genero
        ? [genero, ...(secundarios ?? [])]
        : generosDasCategorias(livro.categorias, livro.genero);
      return [{ generos: [...generos, ...(tags ?? [])], peso: livro.status === "lido" ? ((livro.nota ?? 0) >= 4 ? 3 : 2) : 1 }];
    });
    const recomendadas = ordenarPrateleiras(historico, gostos);
    return [recomendadas.slice(0, 2), recomendadas[2]] as const;
  }, [livros, gostos]);
  const naEstante = useMemo(() => new Set(livros.map((livro) => chaveTitulo(livro.titulo))), [livros]);

  return (
    <div className="space-y-7">
      <section aria-labelledby="sugestoes-descobrir">
        <div className="flex items-center justify-between gap-3">
          <h2 id="sugestoes-descobrir" className="text-lg font-semibold text-ameixa">Por onde começar</h2>
          <button type="button" onClick={() => explorar("Me surpreenda")} className="min-h-11 text-xs font-semibold text-bordo hover:underline">Me surpreenda</button>
        </div>
        <div className="mt-2 grid min-w-0 grid-cols-1 gap-5">
          {paraVoce.map((prateleira) => <Prateleira key={prateleira.id} prateleira={prateleira} naEstante={naEstante} explorar={explorar} />)}
        </div>
      </section>
      <section aria-labelledby="d-alem">
        <h2 id="d-alem" className="text-lg font-semibold text-ameixa">Além dos favoritos</h2>
        <div className="mt-2"><Prateleira key={alem.id} prateleira={alem} naEstante={naEstante} explorar={explorar} /></div>
      </section>
    </div>
  );
}
