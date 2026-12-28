"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { daSemana } from "@/components/descoberta/Selecoes";
import { chaveTitulo } from "@/lib/catalogo";
import { useSinopseEmPortugues } from "@/lib/sinopse";
import { CURADORIAS } from "@/lib/curadorias";
import { livrosDaCuradoria } from "@/lib/curadoria-visual";
import { pistaDe } from "@/lib/livreiro-acervo";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** Prioriza a sinopse em português. A pista editorial fica como último recurso. */
export function TextoDoLivro({ livro, grande = false }: { livro: { id: string; titulo: string; autor: string; isbn?: string; sinopse?: string }; grande?: boolean }) {
  const pista = pistaDe(livro.titulo);
  const {texto: sinopse, buscando} = useSinopseEmPortugues(livro);
  const [aberta, setAberta] = useState(false);
  if (!sinopse) {
    if (buscando) return <Carregamento texto="buscando sinopse…"/>;
    return pista ? <div><p className="mb-1 text-[11px] font-semibold text-cinza">pista do livreiro</p><p className={`font-revista text-ameixa ${grande ? "text-[20px] leading-[1.35] lg:text-[16px]" : "text-[16px] leading-[1.4]"}`}>{pista}</p></div> : <p className="text-[12px] text-cinza">sinopse ainda não disponível</p>;
  }
  return (
    <div>
      <p className="mb-1 text-[11px] font-semibold text-cinza">sinopse</p>
      <p className={`text-[15px] leading-[1.6] text-tinta-suave ${aberta ? "" : "line-clamp-4"}`}>{sinopse}</p>
      {sinopse.length > 200 ? (
        <button type="button" aria-expanded={aberta} onClick={() => setAberta(!aberta)} className="min-h-9 text-[13px] font-semibold text-bordo">
          {aberta ? "ler menos" : "ler mais"}
        </button>
      ) : null}
    </div>
  );
}


/**
 * Escolher pelo clima: os climas em etiquetas e, embaixo, as capas do escolhido
 * numa fileira que se arrasta. "ver todos" abre a grade com os detalhes.
 */
export function PeloClima({ explorar }: { explorar: (q: string) => void }) {
  const [semana] = useState(daSemana);
  const climas = useMemo(() => [semana, ...CURADORIAS.filter((c) => c.id !== semana.id)], [semana]);
  const [atual, setAtual] = useState(0);
  const [lista, setLista] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const livros = usePerfil((s) => s.livros);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const meus = useMemo(() => new Set(livros.map((l) => chaveTitulo(l.titulo))), [livros]);
  const daVez = useMemo(() => climas.map((c) => livrosDaCuradoria(c.sementes, meus)), [climas, meus]);
  const clima = climas[atual];
  const itens = daVez[atual];
  const livro = itens.find((l) => l.id === aberto) ?? null;

  return (
    <section aria-labelledby="d-clima" className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <h2 id="d-clima" className="text-[19px] font-bold text-ameixa">pelo clima</h2>
        <button type="button" aria-expanded={lista} onClick={() => { setLista((v) => !v); setAberto(null); }} className="min-h-10 text-[13px] font-semibold text-bordo">
          {lista ? "fechar" : "ver todos"}
        </button>
      </div>
      <div role="group" aria-label="Climas" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {climas.map((c, i) => (
          <button key={c.id} type="button" aria-pressed={i === atual} onClick={() => { setAtual(i); setAberto(null); setAviso(null); }} className={`min-h-9 flex-none rounded-full border px-3.5 text-[13px] font-semibold ${i === atual ? "border-ameixa bg-ameixa text-creme" : "border-linha text-ameixa"}`}>
            {c.nome.toLowerCase()}
          </button>
        ))}
      </div>
      {!lista ? (
        <ul key={clima.id} aria-label={`Os livros de ${clima.nome.toLowerCase()}`} className="-mx-5 mt-2 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
          {itens.map((l) => (
            <li key={l.id} className="w-[96px] flex-none">
              <Link href={`/livro/${l.id}`} prefetch={false} aria-label={tituloLimpo(l.titulo)} className="block aspect-[2/3] overflow-hidden rounded-[8px]">
                <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={l.cor} className="!h-full !w-full" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {lista ? (
        <div className="mt-4 animate-subir">
          <ul aria-label={`Os livros de ${clima.nome.toLowerCase()}`} className="grid grid-cols-4 gap-3 sm:grid-cols-5">
            {itens.map((l) => (
              <li key={l.id}>
                <button type="button" aria-expanded={aberto === l.id} aria-label={tituloLimpo(l.titulo)} onClick={() => setAberto(aberto === l.id ? null : l.id)} className={`block w-full overflow-hidden rounded-[4px] ${aberto === l.id ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`}>
                  <span className="block aspect-[2/3]">
                    <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={l.cor} className="!h-full !w-full" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {livro ? (
            <div className="mt-4 animate-subir rounded-2xl bg-creme-quente p-4">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/livro/${livro.id}`} prefetch={false} className="min-w-0 font-revista text-[20px] leading-tight text-bordo">
                  {tituloLimpo(livro.titulo)}
                </Link>
                <button type="button" aria-label="Fechar" onClick={() => setAberto(null)} className="-mt-1 -mr-2 grid size-9 flex-none place-items-center text-[17px] text-cinza">
                  ×
                </button>
              </div>
              <p className="mb-2 text-[13px] text-cinza">{livro.autor}</p>
              <TextoDoLivro key={livro.id} livro={livro} />
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  onClick={() => {
                    guardarLivro({ id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa, paginas: livro.paginas, genero: livro.genero, status: "quero" });
                    setAviso(`${tituloLimpo(livro.titulo)} está no seu quero ler.`);
                    setAberto(null);
                  }}
                  className="min-h-11 rounded-pill bg-bordo px-6 text-[15px] font-semibold text-creme"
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
            <p className="mt-2 text-[12px] text-cinza">Toque numa capa para ver o livro.</p>
          )}
          <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
            <p role="status" className="text-[12px] text-progresso">{aviso}</p>
            <button type="button" onClick={() => explorar(clima.consulta)} className="min-h-11 flex-none text-[13px] font-semibold text-bordo">
              procurar mais deste clima →
            </button>
          </div>
        </div>
      ) : aviso ? (
        <p role="status" className="mt-2 text-[12px] text-progresso">{aviso}</p>
      ) : null}
    </section>
  );
}
