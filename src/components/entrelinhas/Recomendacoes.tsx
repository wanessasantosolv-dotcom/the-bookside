"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { Titulo } from "@/components/ui/Titulo";
import { dadosDoTermino, PerguntaTermino } from "@/components/PerguntaTermino";
import { buscarLivros, chaveTitulo, type LivroBusca } from "@/lib/catalogo";
import { type CartaId } from "@/lib/entrelinhas";
import { curadoriaDaCarta } from "@/lib/entrelinhas-conteudo";
import { usePerfil, type StatusLivro } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const LOMBADAS = ["#75132c", "#3f5179", "#5d6b3a", "#a2475e", "#8a6a2f"];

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
export function Recomendacoes({ carta, extra }: { carta: CartaId; extra?: ReactNode }) {
  const curadoria = useMemo(() => curadoriaDaCarta(carta, 5), [carta]);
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
      <Titulo id="t-livros-carta">para ler agora</Titulo>
      <ul aria-label="Livros da sua carta, deslize para ver todos" className="-mx-5 mt-3 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto overscroll-x-contain px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {dicas.map(({ titulo, autor, l, meu }, i) => {
          const href = meu || l ? `/livro/${meu?.id ?? l!.id}` : `/buscar?q=${encodeURIComponent(`${titulo} ${autor}`)}`;
          return (
            <li key={titulo} className="w-[124px] flex-none snap-start">
              <Link href={href} className="block">
                <CapaLivro titulo={titulo} capa={meu?.capa ?? l?.capa} cor={LOMBADAS[i % LOMBADAS.length]} className="w-full" />
                <span className="mt-2 line-clamp-2 block text-[13px] leading-snug font-semibold">{tituloLimpo(titulo)}</span>
                <span className="mt-0.5 line-clamp-1 block text-[12px] text-cinza">{autor}</span>
              </Link>
              {meu ? <p className="mt-1.5 text-[12px] font-semibold text-oliva">{meu.status === "lido" ? "você já leu" : meu.status === "quero" ? "no quero ler" : "na estante"}</p> : l ? (
                <div className="mt-1 flex items-center gap-3">
                  <button type="button" onClick={() => marcar(l, "quero")} className="min-h-9 text-[12px] font-semibold text-bordo">+ quero ler</button>
                  <button type="button" onClick={() => setTerminando(l)} className="min-h-9 text-[12px] font-semibold text-cinza">já li</button>
                </div>
              ) : null}
            </li>
          );
        })}
        {extra ? <li className="w-[200px] flex-none snap-start">{extra}</li> : null}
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
