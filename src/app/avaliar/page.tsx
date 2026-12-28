"use client";

import { Titulo } from "@/components/ui/Titulo";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { EstadoBusca, LinkCadastrar } from "@/components/EstadoBusca";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { chaveTitulo, lembrarLivros, useBuscaLivros } from "@/lib/catalogo";
import { mesmaObra } from "@/lib/mesma-obra";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";
import { minhasReviewsDoClube, reviewDoLivro, reviewsParaTrazer, semFichaNaEstante, type ReviewDoClube } from "@/lib/review-clube";
import { tituloLimpo } from "@/lib/titulo-limpo";

type Item = { id: string; titulo: string; autor: string; capa?: string; paginas?: number; genero?: string };
const NOMES: Record<NonNullable<LivroSalvo["status"]>, string> = { lido: "lido", lendo: "lendo", quero: "quero ler", pausado: "pausado", abandonado: "abandonado", tenho: "em meus livros" };

/** Escrever uma review: escolhe o livro e o app já diz se está na estante ou se foi avaliado no clube. */
export default function EscolherLivroParaAvaliar() {
  const router = useRouter();
  const hidratado = useHidratado();
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const [busca, setBusca] = useState("");
  const [reviews, setReviews] = useState<ReviewDoClube[]>([]);
  const { estado, resultados } = useBuscaLivros(busca);
  const termo = chaveTitulo(busca);
  const procurando = termo.length >= 2;

  useEffect(() => {
    if (hidratado && eu) void minhasReviewsDoClube().then(setReviews);
  }, [hidratado, eu]);

  const daEstante = useMemo(() => {
    const contem = (l: Item) => chaveTitulo(`${tituloLimpo(l.titulo)} ${l.autor}`).includes(termo);
    return procurando
      ? livros.filter(contem).slice(0, 8)
      : livros
          .filter((l) => l.status === "lido" && !l.resenha?.trim())
          .sort((a, b) => (b.lidoEm ?? b.adicionadoEm ?? "").localeCompare(a.lidoEm ?? a.adicionadoEm ?? ""))
          .slice(0, 12);
  }, [livros, termo, procurando]);
  const doClube = useMemo(() => {
    const faltam: Item[] = reviewsParaTrazer(reviews, livros).map((r) => livros.find((l) => mesmaObra(l, r.livro)) ?? r.livro);
    return procurando ? faltam.filter((l) => chaveTitulo(`${tituloLimpo(l.titulo)} ${l.autor}`).includes(termo)) : faltam;
  }, [reviews, livros, termo, procurando]);
  const semRepetir = (lista: Item[], vistos: Item[]) => lista.filter((l) => !vistos.some((v) => mesmaObra(v, l)));
  const estante = semRepetir(daEstante, doClube);
  const catalogo = procurando && estado !== "carregando" && estado !== "sugestoes" ? semRepetir(resultados, [...doClube, ...daEstante]) : [];

  function situacao(l: Item) {
    const meu = livros.find((x) => mesmaObra(x, l));
    const r = semFichaNaEstante(meu) ? reviewDoLivro(reviews, l) : undefined;
    if (r) return { texto: `você já avaliou no ${r.clube}${r.nota ? ` · ${r.nota.toLocaleString("pt-BR")} ★` : ""}`, destaque: true };
    if (!meu) return { texto: "fora da sua estante", destaque: false };
    return { texto: meu.resenha?.trim() ? "review escrita · editar" : `na sua estante · ${NOMES[meu.status ?? "lendo"]}`, destaque: false };
  }
  function abrir(l: Item) {
    const id = livros.find((x) => mesmaObra(x, l))?.id ?? l.id;
    lembrarLivros([{ ...l, id }]);
    router.push(`/livro/${id}/avaliar`);
  }
  const lista = (titulo: string, itens: Item[]) =>
    itens.length ? (
      <section className="mt-6">
        <h2 className="text-[13px] font-semibold text-cinza">{titulo}</h2>
        <ul className="mt-1 divide-y divide-linha">
          {itens.map((l) => {
            const s = situacao(l);
            return (
              <li key={l.id}>
                <button type="button" onClick={() => abrir(l)} className="flex w-full items-center gap-4 py-3 text-left">
                  <CapaAuto livro={l} className="h-[66px] w-11 flex-none rounded-[4px]" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[15px] leading-snug text-ameixa">{tituloLimpo(l.titulo)}</span>
                    <span className="block truncate text-[12px] text-cinza">{l.autor}</span>
                    <span className={`block text-[12px] ${s.destaque ? "font-semibold text-bordo" : "text-cinza"}`}>{s.texto}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    ) : null;

  return (
    <AppShell aba="estantes">
      <div data-sem-mais className="mx-auto w-full max-w-lg px-6 pt-2 pb-28 lg:pt-8">
        <Voltar padrao="/perfil/resenhas" rotulo="voltar" className="-ml-2 inline-flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo" />
        <Titulo nivel="tela" className="mt-2">escrever uma review</Titulo>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="De qual livro? Título ou autoria"
          aria-label="Buscar o livro"
          className="mt-4 h-12 w-full rounded-pill border border-linha bg-creme-quente px-5 text-[16px] outline-none placeholder:text-cinza focus:border-bordo"
        />
        {hidratado ? (
          <>
            {lista("já avaliados no clube", doClube)}
            {lista(procurando ? "na sua estante" : "lidos sem resenha", estante)}
            {procurando ? (
              <>
                {!doClube.length && !estante.length ? <EstadoBusca estado={estado} vazio={!resultados.length} termo={busca} volta="/avaliar" /> : null}
                {lista("outros livros", catalogo)}
                {estado === "pronto" && resultados.length ? <LinkCadastrar termo={busca} volta="/avaliar" /> : null}
              </>
            ) : !doClube.length && !estante.length ? (
              <p className="mt-6 text-[14px] text-cinza">Busque o livro que você quer avaliar.</p>
            ) : null}
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
