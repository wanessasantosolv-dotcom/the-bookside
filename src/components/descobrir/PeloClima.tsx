"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { daSemana } from "@/components/descoberta/Selecoes";
import { chaveTitulo, livrosDoGoogle, sinopseDaObra } from "@/lib/catalogo";
import { CURADORIAS } from "@/lib/curadorias";
import { livrosDaCuradoria } from "@/lib/curadoria-visual";
import { pistaDe } from "@/lib/livreiro-acervo";
import { usePerfil } from "@/lib/perfil-store";
import { Fileira } from "@/components/descobrir/Secoes";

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


/** Escolher pelo clima: uma estante de lombadas que troca ao tocar num clima. O livro abre ali mesmo. */
export function PeloClima({ explorar }: { explorar: (q: string) => void }) {
  const [semana] = useState(daSemana);
  const climas = useMemo(() => [semana, ...CURADORIAS.filter((c) => c.id !== semana.id)], [semana]);
  const [atual, setAtual] = useState(semana.id);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const livros = usePerfil((s) => s.livros);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const meus = useMemo(() => new Set(livros.map((l) => chaveTitulo(l.titulo))), [livros]);
  const clima = climas.find((c) => c.id === atual)!;
  const itens = useMemo(() => livrosDaCuradoria(clima.sementes).filter((l) => !meus.has(chaveTitulo(l.titulo))).slice(0, 10), [clima, meus]);
  const livro = itens.find((l) => l.id === aberto) ?? null;

  return (
    <section aria-labelledby="d-clima" className="min-w-0">
      <h2 id="d-clima" className="text-[18px] font-semibold text-ameixa">a estante do clima</h2>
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
      {/* a estante do clima: lombadas em pé; tocar puxa o livro e abre ele embaixo */}
      <div className="-mx-5 mt-4 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
        <ul aria-label={`Livros de ${clima.nome.toLowerCase()}`} className="flex min-w-max items-end gap-1 border-b-[7px] border-[#c9b39a] px-2 pt-4">
          {itens.map((l, k) => {
            const on = aberto === l.id;
            const altura = 150 + ((k * 37) % 5) * 9;
            const largura = 34 + ((k * 53) % 4) * 5;
            return (
              <li key={l.id}>
                <button
                  type="button"
                  aria-expanded={on}
                  aria-label={`${l.titulo}, ${l.autor}`}
                  onClick={() => setAberto(on ? null : l.id)}
                  style={{ height: altura, width: largura, background: l.cor }}
                  className={`relative flex flex-col items-center justify-between overflow-hidden rounded-t-[3px] py-2 text-[#F6F0E5] shadow-[inset_-3px_0_0_rgba(0,0,0,.18),inset_2px_0_0_rgba(255,255,255,.12)] transition-transform duration-200 motion-reduce:transition-none ${on ? "-translate-y-3" : "hover:-translate-y-1"}`}
                >
                  <span aria-hidden className="h-[2px] w-[60%] rounded bg-[#F6F0E5]/40" />
                  <span aria-hidden className="line-clamp-1 max-h-[78%] text-[11.5px] leading-none font-semibold [writing-mode:vertical-rl] rotate-180">{l.titulo}</span>
                  <span aria-hidden className="h-[2px] w-[60%] rounded bg-[#F6F0E5]/40" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {livro ? (
        <div className="mt-4 animate-subir rounded-2xl bg-creme-quente p-4">
          <div className="grid grid-cols-[84px_minmax(0,1fr)] gap-4 sm:grid-cols-[104px_minmax(0,1fr)]">
            <Link href={`/livro/${livro.id}`} prefetch={false} className="block">
              <span className="block aspect-[2/3]">
                <CapaLivro titulo={livro.titulo} capa={livro.capa} cor={livro.cor} carregarLogo className="!h-full !w-full" />
              </span>
            </Link>
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/livro/${livro.id}`} prefetch={false} className="min-w-0 font-revista text-[20px] leading-tight text-bordo">
                  {livro.titulo}
                </Link>
                <button type="button" aria-label="Fechar" onClick={() => setAberto(null)} className="-mt-1 -mr-2 grid size-9 flex-none place-items-center text-[18px] text-cinza">
                  ×
                </button>
              </div>
              <p className="mb-2 text-[13px] text-cinza">{livro.autor}</p>
              <TextoDoLivro key={livro.id} livro={livro} />
            </div>
          </div>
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
        </div>
      ) : (
        <p className="mt-2 text-[12px] text-cinza">Toque numa lombada para ver o livro.</p>
      )}
      <div className="mt-3 flex min-h-11 items-center justify-between gap-3">
        <p role="status" className="text-[12px] text-progresso">{aviso}</p>
        <button type="button" onClick={() => explorar(clima.consulta)} className="min-h-11 flex-none text-[13px] font-semibold text-bordo">
          ver mais deste clima →
        </button>
      </div>
    </section>
  );
}

/**
 * Mais climas para ir rolando: cada um vira uma fileira de capas. Usa a mesma
 * curadoria local (rápida, sem depender de busca) e tira o que já está na estante.
 */
export function FileirasDeClimas({ quantas = 6 }: { quantas?: number }) {
  const [semana] = useState(daSemana);
  const livros = usePerfil((s) => s.livros);
  const meus = useMemo(() => new Set(livros.map((l) => chaveTitulo(l.titulo))), [livros]);
  const fileiras = useMemo(
    () =>
      CURADORIAS.filter((c) => c.id !== semana.id)
        .map((c) => ({ c, itens: livrosDaCuradoria(c.sementes, meus) }))
        .filter((f) => f.itens.length >= 4)
        .slice(0, quantas),
    [semana, meus, quantas],
  );
  return (
    <>
      {fileiras.map(({ c, itens }) => (
        <section key={c.id} aria-labelledby={`f-${c.id}`} className="min-w-0">
          <div className="mb-2.5 flex items-baseline justify-between gap-3">
            <h2 id={`f-${c.id}`} className="text-[17px] font-semibold text-ameixa">{c.nome.toLowerCase()}</h2>
            <Link href={`/buscar?q=${encodeURIComponent(c.consulta)}`} prefetch={false} className="flex-none text-[12px] font-semibold text-bordo">
              ver mais
            </Link>
          </div>
          <Fileira itens={itens.map((l) => ({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, cor: l.cor }))} prefetch={false} />
        </section>
      ))}
    </>
  );
}
