"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { dadosDoTermino, PerguntaTermino } from "@/components/PerguntaTermino";
import { buscarLivros, chaveTitulo, type LivroBusca } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { CATALOGO, type CartaId } from "@/lib/entrelinhas";
import { usePerfil, type StatusLivro } from "@/lib/perfil-store";

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** acha o registro real do catálogo: título igual e o sobrenome do autor batendo */
async function resolver(titulo: string, autor: string, signal: AbortSignal): Promise<LivroBusca | null> {
  const r = await buscarLivros(`${titulo} ${autor}`, signal);
  const t = norm(titulo);
  const sobrenome = norm(autor).split(" ").pop() ?? "";
  const certos = r.filter((l) => norm(l.titulo).startsWith(t) && norm(l.autor).includes(sobrenome));
  return certos.find((l) => l.capa) ?? certos[0] ?? null;
}

/**
 * As dicas de livros da carta, cada uma com o porquê, resolvidas no catálogo
 * de verdade (capa oficial). Quero ler e Já li usam a estante de sempre (sem duplicar).
 */
export function Recomendacoes({ carta }: { carta: CartaId }) {
  const c = CATALOGO[carta];
  const livros = usePerfil((s) => s.livros);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const [achados, setAchados] = useState<(LivroBusca | null)[] | null>(null);
  const [terminando, setTerminando] = useState<LivroBusca | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    setAchados(null);
    Promise.all(c.curadoria.map((x) => resolver(x.titulo, x.autor, ctrl.signal).catch(() => null)))
      .then((r) => !ctrl.signal.aborted && setAchados(r))
      .catch(() => {});
    return () => ctrl.abort();
  }, [c]);

  const naEstante = useMemo(() => new Map(livros.map((l) => [chaveTitulo(l.titulo), l])), [livros]);

  function marcar(l: LivroBusca, status: StatusLivro, extra = {}) {
    // se o livro já está na estante com outro registro, atualiza esse (sem duplicar)
    const existente = naEstante.get(chaveTitulo(l.titulo));
    guardarLivro({ ...(existente ?? {}), id: existente?.id ?? l.id, titulo: existente?.titulo ?? l.titulo, autor: existente?.autor ?? l.autor, capa: existente?.capa ?? l.capa, paginas: existente?.paginas ?? l.paginas, status, ...extra });
  }

  // o que a pessoa ainda não tem vem primeiro; sem registro no catálogo, a dica aparece assim mesmo
  const dicas = c.curadoria
    .map((x, i) => {
      const l = achados?.[i] ?? null;
      return { ...x, l, meu: naEstante.get(chaveTitulo(l?.titulo ?? x.titulo)) ?? naEstante.get(chaveTitulo(x.titulo)) };
    })
    .sort((a, b) => Number(!!a.meu) - Number(!!b.meu));

  return (
    <section aria-labelledby="t-livros-carta">
      <h2 id="t-livros-carta" className="mb-3.5 text-[21px] leading-tight font-medium tracking-[-.025em]">
        livros para começar
      </h2>
      <ul className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pt-1 pb-3.5 [scrollbar-width:none]">
        {dicas.map(({ titulo, autor, porque, l, meu }) => {
          const href = meu || l ? `/livro/${meu?.id ?? l!.id}` : `/buscar?q=${encodeURIComponent(`${titulo} ${autor}`)}`;
          return (
            <li key={titulo} className="w-[164px] flex-none snap-start">
              <Link href={href} aria-label={`${titulo}, de ${autor}`} className="block">
                {achados === null ? <span className="block aspect-[2/3] w-full animate-pulse rounded-[4px] bg-linha" /> : <CapaLivro titulo={titulo} cor={l?.cor ?? corDoLivro(l?.id ?? titulo)} capa={l?.capa ?? meu?.capa} className="!w-[164px]" />}
              </Link>
              <p className="mt-2.5 text-[15px] leading-tight font-semibold">{titulo}</p>
              <p className="mt-0.5 text-[13px] text-cinza">{autor}</p>
              <p className="mt-1.5 text-[14px] leading-[1.35] text-tinta-suave">{porque}</p>
              {meu ? (
                <p className="mt-2 text-[13px] font-semibold text-oliva">{meu.status === "lido" ? "Você já leu" : meu.status === "quero" ? "Já está no seu quero ler" : "Já está na sua estante"}</p>
              ) : l ? (
                <div className="mt-2 flex items-center gap-1">
                  <button type="button" onClick={() => marcar(l, "quero")} className="min-h-10 rounded-full bg-papel px-3.5 text-[14px] font-semibold hover:bg-linha">
                    + quero ler
                  </button>
                  <button type="button" onClick={() => setTerminando(l)} className="min-h-10 px-2 text-[14px] font-semibold text-cinza hover:text-bordo">
                    já li
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {terminando ? (
        <PerguntaTermino
          titulo={terminando.titulo}
          autor={terminando.autor}
          capa={terminando.capa}
          onCancelar={() => setTerminando(null)}
          onConfirmar={(t) => {
            marcar(terminando, "lido", dadosDoTermino(t));
            setTerminando(null);
          }}
        />
      ) : null}
    </section>
  );
}
