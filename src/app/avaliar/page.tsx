"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CampoDeBusca, LinhaDeLivro } from "@/components/busca/Pecas";
import { Titulo } from "@/components/ui/Titulo";
import { EstadoBusca, LinkCadastrar } from "@/components/EstadoBusca";
import { useHidratado } from "@/components/PerfilHidratacao";
import { chaveTitulo, lembrarLivros, useBuscaLivros } from "@/lib/catalogo";
import { mesmaObra } from "@/lib/mesma-obra";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";
import { minhasReviewsDoClube, reviewDoLivro, reviewsParaTrazer, semFichaNaEstante, type ReviewDoClube } from "@/lib/review-clube";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { Topo } from "@/components/ui/Topo";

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
    return { texto: meu.resenha?.trim() ? "resenha escrita · editar" : `na sua estante · ${NOMES[meu.status ?? "lendo"]}`, destaque: false };
  }
  function abrir(l: Item) {
    const id = livros.find((x) => mesmaObra(x, l))?.id ?? l.id;
    lembrarLivros([{ ...l, id }]);
    router.push(`/livro/${id}/avaliar`);
  }
  const lista = (titulo: string, itens: Item[]) =>
    itens.length ? (
      <section className="mt-7">
        <Titulo>{titulo}</Titulo>
        <ul className="mt-1">
          {itens.map((l) => {
            const s = situacao(l);
            return <LinhaDeLivro key={l.id} livro={l} detalhe={s.destaque ? undefined : s.texto} destaque={s.destaque ? s.texto : undefined} aoEscolher={() => abrir(l)} />;
          })}
        </ul>
      </section>
    ) : null;

  return (
    <AppShell aba="estantes">
      <div data-sem-mais className="mx-auto w-full max-w-lg px-6 pt-2 pb-28 lg:pt-8">
        <Topo padrao="/perfil/resenhas">escrever uma resenha</Topo>
        <CampoDeBusca className="mt-4" codigo valor={busca} aoMudar={setBusca} rotulo="buscar o livro" />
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
            ) : null}
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
