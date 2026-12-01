"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { chaveTitulo, lembrarLivros } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { Fileira } from "@/components/descobrir/Secoes";
import { CURADORIAS, type Curadoria } from "@/lib/curadorias";
import { buscarDescoberta, type Resultado } from "@/lib/descoberta";
import { usePerfil } from "@/lib/perfil-store";

/** a curadoria da semana (troca toda segunda; sempre real, vinda da busca) */
const daSemana = () => {
  const semana = Math.floor((Date.now() / 864e5 + 3) / 7);
  const ordem = ["delicadeza-do-cotidiano", "uma-tarde-chuvosa", "pequenos-refugios", "o-que-permanece", "alem-do-possivel", "literatura-sem-fronteiras"];
  return CURADORIAS.find((c) => c.id === ordem[semana % ordem.length])!;
};

/**
 * Seleção literária do momento: fundo azul suave, capas em destaque.
 * Os livros vêm da busca de verdade; sem resultados, o módulo não aparece.
 */
export function SelecaoDoMomento({ explorar }: { explorar: (q: string) => void }) {
  const [c] = useState(daSemana);
  const livros = usePerfil((s) => s.livros);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const [itens, setItens] = useState<Resultado[] | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    const lidos = usePerfil.getState().livros.filter((l) => l.status === "lido").map((l) => l.titulo);
    buscarDescoberta({ consulta: `${c.consulta} (critérios: ${c.criterios.join(", ")})`, excluir: lidos, sementes: c.sementes }, ctrl.signal)
      .then((r) => {
        if (ctrl.signal.aborted) return;
        const comCapa = r.resultados.filter((x) => x.livro.capa).slice(0, 5);
        lembrarLivros(comCapa.map((x) => x.livro));
        setItens(comCapa);
      })
      .catch(() => !ctrl.signal.aborted && setItens([]));
    return () => ctrl.abort();
  }, [c]);

  const meus = new Set(livros.map((l) => chaveTitulo(l.titulo)));

  return (
    <section aria-labelledby="d-momento" className="min-w-0 overflow-hidden rounded-xl bg-[#dfe4d2] p-3.5 text-[#354331] sm:p-4">
      <p className="text-[11px] font-semibold text-[#46543d]">Seleção do momento</p>
      <h2 id="d-momento" className="mt-1 font-revista text-[21px] leading-tight text-[#354331] lg:text-[23px]">
        {c.nome}
      </h2>
      
      {itens === null ? (
        <div className="mt-5 flex gap-4">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="block aspect-[2/3] w-[96px] animate-pulse rounded-[3px] bg-creme/70" />
          ))}
        </div>
      ) : itens.length === 0 ? (
        <p className="mt-4 text-sm text-tinta-suave">Explore os livros desta seleção pela busca.</p>
      ) : (
        <ul className="mt-3 flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {itens.map((r) => {
            const l = r.livro;
            const ja = meus.has(chaveTitulo(l.titulo));
            return (
              <li key={l.id} className="flex w-[88px] shrink-0 snap-start flex-col gap-1.5 sm:w-[100px]">
                <Link href={`/livro/${l.id}`} aria-label={l.titulo} className="group block">
                  <span className="block aspect-[2/3] overflow-hidden rounded-[3px] shadow-[0_8px_16px_-10px_rgba(56,37,44,.5)] transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none">
                    <CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor ?? corDoLivro(l.id)} className="!h-full !w-full [&>span:last-child]:hidden" />
                  </span>
                </Link>
                <div className="min-w-0">
                  <Link href={`/livro/${l.id}`} className="line-clamp-2 text-[12px] font-medium leading-snug text-[#354331] hover:underline">{l.titulo}</Link>
                  <p className="line-clamp-1 text-[11px] text-[#46543d]">{l.autor}</p>
                </div>
                <div className="flex flex-wrap items-center gap-x-2">
                  {ja ? (
                    <span className="text-[11px] text-[#46543d]">na estante</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        guardarLivro({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas, genero: l.genero, categorias: l.categorias, status: "quero" });
                        setAviso("Livro adicionado ao seu quero ler.");
                      }}
                      className="min-h-10 text-xs font-semibold text-[#354331] hover:underline"
                    >
                      Quero ler
                    </button>
                  )}
                  <AdicionarALista livro={l} onFeito={setAviso} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-3 flex items-center justify-between gap-3">
        {aviso ? (
          <p role="status" className="text-[12px] text-progresso">
            {aviso}
          </p>
        ) : (
          <span />
        )}
        <button type="button" onClick={() => explorar(c.consulta)} className="min-h-10 text-[13px] font-semibold text-[#354331] hover:underline">
          Ver a seleção completa →
        </button>
      </div>
    </section>
  );
}

function EstanteTematica({ c, explorar }: { c: Curadoria; explorar: (q: string) => void }) {
  const secao = useRef<HTMLElement>(null);
  const [visivel, setVisivel] = useState(false);
  const [itens, setItens] = useState<Resultado[] | null>(null);
  useEffect(() => {
    const el = secao.current;
    if (!el || visivel) return;
    const observer = new IntersectionObserver((entradas) => {
      if (entradas.some((entrada) => entrada.isIntersecting)) setVisivel(true);
    }, { rootMargin: "180px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [visivel]);
  useEffect(() => {
    if (!visivel) return;
    const ctrl = new AbortController();
    const lidos = usePerfil.getState().livros.filter((l) => l.status === "lido").map((l) => l.titulo);
    buscarDescoberta({ consulta: `${c.consulta} (critérios: ${c.criterios.join(", ")})`, excluir: lidos, sementes: c.sementes }, ctrl.signal)
      .then((r) => {
        if (ctrl.signal.aborted) return;
        const vistos = new Set<string>();
        const livros = r.resultados.filter(({ livro }) => {
          const chave = chaveTitulo(livro.titulo);
          if (!livro.capa || vistos.has(chave)) return false;
          vistos.add(chave);
          return true;
        }).slice(0, 10);
        lembrarLivros(livros.map((x) => x.livro));
        setItens(livros);
      })
      .catch(() => { if (!ctrl.signal.aborted) setItens([]); });
    return () => ctrl.abort();
  }, [c, visivel]);
  return (
    <section ref={secao} aria-labelledby={`tema-${c.id}`} className="min-w-0 border-t border-linha pt-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 id={`tema-${c.id}`} className="font-revista text-lg text-ameixa">{c.nome}</h3>
        <button type="button" onClick={() => explorar(c.consulta)} className="min-h-10 shrink-0 text-xs font-semibold text-bordo hover:underline">Ver mais</button>
      </div>
      {itens === null ? <div role="status" aria-label="Carregando livros" className="flex gap-3.5 overflow-hidden">
        {[0, 1, 2, 3, 4, 5].map((n) => <span key={n} className="aspect-[2/3] w-[92px] flex-none animate-pulse rounded-sm bg-linha sm:w-[108px] lg:w-[118px]" />)}
      </div> : itens.length ? <Fileira itens={itens.map((x) => x.livro)} /> : <p className="text-sm text-cinza">Veja os livros desta seleção pela busca.</p>}
    </section>
  );
}

export function SelecoesEditoriais({ explorar }: { explorar: (q: string) => void }) {
  const [momento] = useState(() => daSemana().id);
  const [todas, setTodas] = useState(false);
  const lista = CURADORIAS.filter((c) => c.id !== momento);
  return (
    <section aria-labelledby="d-selecoes" className="min-w-0">
      <h2 id="d-selecoes" className="mb-3 text-[16px] font-semibold text-ameixa">Explorar por tema</h2>
      <div id="lista-selecoes" className="space-y-5">
        {(todas ? lista : lista.slice(0, 4)).map((c) => <EstanteTematica key={c.id} c={c} explorar={explorar} />)}
      </div>
      <button type="button" aria-expanded={todas} aria-controls="lista-selecoes" onClick={() => setTodas(!todas)} className="mt-4 min-h-11 rounded-full border border-linha px-5 text-sm font-semibold text-bordo hover:bg-creme-quente">{todas ? "Ver menos temas" : "Ver mais temas"}</button>
    </section>
  );
}
