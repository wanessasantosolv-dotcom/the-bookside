"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { dadosDoTermino, PerguntaTermino } from "@/components/PerguntaTermino";
import { buscarLivros, chaveTitulo, type LivroBusca } from "@/lib/catalogo";
import { type CartaId } from "@/lib/entrelinhas";
import { curadoriaDaCarta } from "@/lib/entrelinhas-conteudo";
import { usePerfil, type StatusLivro } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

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
 * de verdade. Quero ler e Já li usam a estante de sempre (sem duplicar).
 */
export function Recomendacoes({ carta }: { carta: CartaId }) {
  const curadoria = useMemo(() => curadoriaDaCarta(carta), [carta]);
  const livros = usePerfil((s) => s.livros);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const [achados, setAchados] = useState<(LivroBusca | null)[] | null>(null);
  const [terminando, setTerminando] = useState<LivroBusca | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    setAchados(null);
    Promise.all(curadoria.map((x) => resolver(x.titulo, x.autor, ctrl.signal).catch(() => null)))
      .then((r) => !ctrl.signal.aborted && setAchados(r))
      .catch(() => {});
    return () => ctrl.abort();
  }, [curadoria]);

  const naEstante = useMemo(() => new Map(livros.map((l) => [chaveTitulo(l.titulo), l])), [livros]);

  function marcar(l: LivroBusca, status: StatusLivro, extra = {}) {
    // se o livro já está na estante com outro registro, atualiza esse (sem duplicar)
    const existente = naEstante.get(chaveTitulo(l.titulo));
    guardarLivro({ ...(existente ?? {}), id: existente?.id ?? l.id, titulo: existente?.titulo ?? l.titulo, autor: existente?.autor ?? l.autor, capa: existente?.capa ?? l.capa, paginas: existente?.paginas ?? l.paginas, status, ...extra });
  }

  // mantém a ordem das três indicações, também no template; sem registro, a dica continua disponível
  const dicas = curadoria
    .map((x, i) => {
      const l = achados?.[i] ?? null;
      return { ...x, l, meu: naEstante.get(chaveTitulo(l?.titulo ?? x.titulo)) ?? naEstante.get(chaveTitulo(x.titulo)) };
    });

  return (
    <section aria-labelledby="t-livros-carta">
      <h2 id="t-livros-carta" className="mb-3 font-revista text-[24px] leading-tight text-bordo">livros que combinam com você</h2>
      <ul className="divide-y divide-linha border-y border-linha">
        {dicas.map(({ titulo, autor, porque, l, meu }) => {
          const href = meu || l ? `/livro/${meu?.id ?? l!.id}` : `/buscar?q=${encodeURIComponent(`${titulo} ${autor}`)}`;
          return (
            <li key={titulo} className="grid gap-2 py-3 sm:grid-cols-2 sm:items-start sm:gap-5">
              <div className="min-w-0">
                <Link href={href} className="block text-[15px] leading-snug font-semibold hover:text-bordo">{titulo}</Link>
                <p className="mt-0.5 text-[13px] text-cinza">{autor}</p>
                {meu ? <p className="mt-1 text-[12px] font-semibold text-oliva">{meu.status === "lido" ? "você já leu" : meu.status === "quero" ? "no seu quero ler" : "na sua estante"}</p> : l ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={() => marcar(l, "quero")} className="min-h-10 text-[13px] font-semibold text-bordo">+ quero ler</button>
                    <button type="button" onClick={() => setTerminando(l)} className="min-h-10 text-[13px] font-semibold text-cinza">já li</button>
                  </div>
                ) : null}
              </div>
              <p className="font-revista text-[15px] leading-relaxed italic text-cinza">{porque}</p>
            </li>
          );
        })}
      </ul>
      {terminando ? (
        <PerguntaTermino
          titulo={tituloLimpo(terminando.titulo)}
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
