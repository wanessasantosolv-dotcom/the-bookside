"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Fileira } from "@/components/descobrir/Secoes";
import { chaveTitulo, lembrarLivros, type LivroBusca } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { generosDasCategorias } from "@/lib/generos";
import { usePerfil } from "@/lib/perfil-store";
import { ordenarPrateleiras, type PrateleiraDescobrir } from "@/lib/prateleiras-descobrir";

type Livro = Omit<LivroBusca, "cor">;
const cache = new Map<string, Livro[]>();

function Prateleira({ prateleira, naEstante, explorar }: {
  prateleira: PrateleiraDescobrir;
  naEstante: Set<string>;
  explorar: (consulta: string) => void;
}) {
  const id = useId();
  const secao = useRef<HTMLElement>(null);
  const [visivel, setVisivel] = useState(false);
  const [resposta, setResposta] = useState<Livro[] | null>(() => cache.get(prateleira.id) ?? null);

  useEffect(() => {
    const alvo = secao.current;
    if (!alvo || visivel) return;
    const observador = new IntersectionObserver((entradas) => {
      if (entradas.some((entrada) => entrada.isIntersecting)) setVisivel(true);
    }, { rootMargin: "260px" });
    observador.observe(alvo);
    return () => observador.disconnect();
  }, [visivel]);

  useEffect(() => {
    if (!visivel || resposta !== null) return;
    const controle = new AbortController();
    fetch(`/api/descobrir/prateleira/${prateleira.id}`, { signal: controle.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error("Prateleira indisponível");
        const { livros }: { livros: Livro[] } = await r.json();
        if (controle.signal.aborted) return;
        if (livros.length >= 5) cache.set(prateleira.id, livros);
        lembrarLivros(livros.map((livro) => ({ ...livro, cor: corDoLivro(livro.id) })));
        setResposta(livros);
      })
      .catch(() => { if (!controle.signal.aborted) setResposta([]); });
    return () => controle.abort();
  }, [prateleira.id, resposta, visivel]);

  const itens = (resposta ?? []).filter((livro) => !naEstante.has(chaveTitulo(livro.titulo))).slice(0, 5);
  return (
    <section ref={secao} aria-labelledby={id} className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 id={id} className="font-revista text-lg text-ameixa">{prateleira.nome}</h3>
        <button type="button" onClick={() => explorar(prateleira.nome)} aria-label={`Ver mais em ${prateleira.nome}`} className="min-h-11 shrink-0 text-xs font-semibold text-bordo hover:underline">Ver mais</button>
      </div>
      {itens.length ? <Fileira itens={itens} /> : resposta === null ? (
        <div role="status" aria-label="Carregando capas" className="flex gap-3.5 overflow-hidden">
          {[0, 1, 2, 3, 4].map((n) => <span key={n} className="aspect-[2/3] w-[104px] flex-none rounded-sm bg-linha sm:w-[118px]" />)}
        </div>
      ) : <p className="text-sm text-cinza">Veja mais resultados na busca.</p>}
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
