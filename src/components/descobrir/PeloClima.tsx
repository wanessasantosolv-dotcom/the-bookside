"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { daSemana } from "@/components/descoberta/Selecoes";
import { chaveTitulo, livrosDoGoogle, sinopseDaObra } from "@/lib/catalogo";
import { CURADORIAS } from "@/lib/curadorias";
import { livrosDaCuradoria } from "@/lib/curadoria-visual";
import { pistaDe } from "@/lib/livreiro-acervo";
import { usePerfil } from "@/lib/perfil-store";

const limpar = (t?: string) => (t ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

/**
 * O que contar sobre um livro: a frase do livreiro, quando ele conhece o livro,
 * ou a sinopse. Sem nenhuma das duas, não mostra nada (nada de "indisponível").
 */
export function TextoDoLivro({ livro, grande = false }: { livro: { id: string; titulo: string; autor: string; sinopse?: string }; grande?: boolean }) {
  const pista = pistaDe(livro.titulo);
  const [buscada, setBuscada] = useState<string | null>(null);
  const [aberta, setAberta] = useState(false);
  const original = limpar(livro.sinopse);
  useEffect(() => {
    if (pista || original) return;
    const c = new AbortController();
    (async () => {
      const daObra = await sinopseDaObra(livro.id, c.signal).catch(() => undefined);
      if (daObra) return setBuscada(limpar(daObra));
      const titulo = livro.titulo.replace(/"/g, "");
      const autor = livro.autor.split(" ").pop()?.replace(/"/g, "") ?? "";
      const lista = await livrosDoGoogle(`intitle:"${titulo}" inauthor:"${autor}"`, "pt").catch(() => []);
      const achado = lista.find((l) => chaveTitulo(l.titulo) === chaveTitulo(livro.titulo) && l.sinopse?.trim() && l.idioma === "pt");
      if (!c.signal.aborted) setBuscada(limpar(achado?.sinopse));
    })();
    return () => c.abort();
  }, [pista, original, livro.id, livro.titulo, livro.autor]);
  if (pista) return <p className={`font-revista text-ameixa ${grande ? "text-[19px] leading-[1.35]" : "text-[16px] leading-[1.4]"}`}>{pista}</p>;
  const sinopse = original || buscada;
  if (!sinopse) return null;
  return (
    <div>
      <p className={`text-[14px] leading-[1.6] text-tinta-suave ${aberta ? "" : "line-clamp-4"}`}>{sinopse}</p>
      {sinopse.length > 200 ? (
        <button type="button" aria-expanded={aberta} onClick={() => setAberta(!aberta)} className="min-h-9 text-[13px] font-semibold text-bordo">
          {aberta ? "ler menos" : "ler mais"}
        </button>
      ) : null}
    </div>
  );
}

/** quantas capas cabem numa fileira da grade */
function useColunas() {
  const [n, setN] = useState(3);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 1024px)");
    const medir = () => setN(m.matches ? 5 : 3);
    medir();
    m.addEventListener("change", medir);
    return () => m.removeEventListener("change", medir);
  }, []);
  return n;
}

/** Escolher pelo clima: uma estante só, que troca ao tocar num clima. A capa abre ali mesmo. */
export function PeloClima({ explorar }: { explorar: (q: string) => void }) {
  const [semana] = useState(daSemana);
  const climas = useMemo(() => [semana, ...CURADORIAS.filter((c) => c.id !== semana.id)], [semana]);
  const [atual, setAtual] = useState(semana.id);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const colunas = useColunas();
  const livros = usePerfil((s) => s.livros);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const meus = useMemo(() => new Set(livros.map((l) => chaveTitulo(l.titulo))), [livros]);
  const clima = climas.find((c) => c.id === atual)!;
  const itens = useMemo(() => livrosDaCuradoria(clima.sementes).filter((l) => !meus.has(chaveTitulo(l.titulo))).slice(0, colunas * 2), [clima, meus, colunas]);
  const i = itens.findIndex((l) => l.id === aberto);
  const fimDaFileira = i < 0 ? -1 : Math.min(itens.length - 1, Math.floor(i / colunas) * colunas + colunas - 1);
  const livro = i < 0 ? null : itens[i];

  return (
    <section aria-labelledby="d-clima" className="min-w-0">
      <h2 id="d-clima" className="text-[18px] font-semibold text-ameixa">escolha pelo clima</h2>
      <div role="group" aria-label="Climas" className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {climas.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === atual}
            onClick={() => {
              setAtual(c.id);
              setAberto(null);
            }}
            className={`min-h-10 flex-none rounded-pill px-4 text-[13px] ${c.id === atual ? "bg-bordo font-semibold text-creme" : "bg-creme-quente text-tinta"}`}
          >
            {c.nome.toLowerCase()}
          </button>
        ))}
      </div>
      <p className="mt-2.5 text-[13px] text-cinza">
        {clima.descricao}
        {clima.id === semana.id ? " A seleção desta semana." : ""}
      </p>
      <ul className="mt-4 grid grid-cols-3 gap-3 lg:grid-cols-5">
        {itens.map((l, k) => (
          <Fragment key={l.id}>
            <li>
              <button type="button" aria-expanded={aberto === l.id} aria-label={l.titulo} onClick={() => setAberto(aberto === l.id ? null : l.id)} className={`block w-full overflow-hidden rounded-[4px] transition-transform active:scale-[.98] ${aberto === l.id ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`}>
                <span className="block aspect-[2/3]">
                  <CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor} carregarLogo={k < 3} className="!h-full !w-full" />
                </span>
              </button>
            </li>
            {k === fimDaFileira && livro ? (
              <li className="col-span-full animate-subir rounded-2xl bg-creme-quente p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <Link href={`/livro/${livro.id}`} prefetch={false} className="min-w-0 font-revista text-[19px] leading-tight text-bordo">
                    {livro.titulo}
                  </Link>
                  <button type="button" aria-label="Fechar" onClick={() => setAberto(null)} className="-mr-2 grid size-9 flex-none place-items-center text-[18px] text-cinza">
                    ×
                  </button>
                </div>
                <p className="mb-3 text-[13px] text-cinza">{livro.autor}</p>
                <TextoDoLivro key={livro.id} livro={livro} />
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      guardarLivro({ id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa, paginas: livro.paginas, genero: livro.genero, status: "quero" });
                      setAviso(`${livro.titulo} está no seu quero ler.`);
                      setAberto(null);
                    }}
                    className="min-h-11 rounded-pill bg-bordo px-6 text-[14px] font-semibold text-creme"
                  >
                    Quero ler
                  </button>
                  <Link href={`/livro/${livro.id}`} prefetch={false} className="text-[13px] font-semibold text-bordo">
                    ver o livro
                  </Link>
                  <AdicionarALista livro={livro} onFeito={setAviso} />
                </div>
              </li>
            ) : null}
          </Fragment>
        ))}
      </ul>
      <div className="mt-3 flex min-h-11 items-center justify-between gap-3">
        <p role="status" className="text-[12px] text-progresso">{aviso}</p>
        <button type="button" onClick={() => explorar(clima.consulta)} className="min-h-11 flex-none text-[13px] font-semibold text-bordo">
          ver mais deste clima →
        </button>
      </div>
    </section>
  );
}
