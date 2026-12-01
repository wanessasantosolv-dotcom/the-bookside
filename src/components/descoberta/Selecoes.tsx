"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { chaveTitulo, lembrarLivros, useCapaDoLivro } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { CURADORIAS } from "@/lib/curadorias";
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

const coresSelecoes = ["bg-citacao-suave", "bg-diario-suave", "bg-descoberta-suave", "bg-creme-quente"];

function CapaDaSelecao({ titulo, autor }: { titulo: string; autor: string }) {
  const [quebrada, setQuebrada] = useState<string>();
  const capa = useCapaDoLivro({ id: `curadoria:${titulo}:${autor}`, titulo, autor }, quebrada);
  return capa ? <img src={capa} alt="" loading="lazy" onError={() => setQuebrada(capa)} className="aspect-[2/3] w-[34px] rounded-sm object-contain shadow-md" /> : null;
}

export function SelecoesEditoriais({ explorar }: { explorar: (q: string) => void }) {
  const momento = daSemana().id;
  const [todas, setTodas] = useState(false);
  const lista = CURADORIAS.filter((c) => c.id !== momento);
  return (
    <section aria-labelledby="d-selecoes" className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <h2 id="d-selecoes" className="text-[15px] font-semibold text-ameixa">Explorar por tema</h2>
        <button type="button" aria-expanded={todas} aria-controls="lista-selecoes" onClick={() => setTodas(!todas)} className="min-h-11 text-sm font-semibold text-tinta-suave hover:text-bordo">
          {todas ? "Ver menos" : "Ver todas"}
        </button>
      </div>
      <ul id="lista-selecoes" className={todas ? "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2" : "flex snap-x gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-2"}>
        {(todas ? lista : lista.slice(0, 6)).map((c, i) => (
          <li key={c.id} className={todas ? "min-w-0" : "w-[136px] shrink-0 snap-start sm:w-[150px] lg:w-auto lg:min-w-0"}>
            <button type="button" onClick={() => explorar(c.consulta)} className={`flex h-full min-h-[108px] w-full flex-col items-start justify-end gap-1.5 rounded-md p-2.5 text-left text-ameixa hover:underline ${coresSelecoes[i % coresSelecoes.length]}`}>
              <span aria-hidden="true" className="flex min-h-[55px] items-end -space-x-2 [&>img:nth-child(1)]:-rotate-12 [&>img:nth-child(3)]:rotate-12">
                {c.sementes.slice(0, 3).map((livro) => <CapaDaSelecao key={livro.titulo} {...livro} />)}
              </span>
              <span className="break-words text-[12px] font-semibold leading-tight">{c.nome}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
