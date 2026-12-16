"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { chaveTitulo } from "@/lib/catalogo";
import { Fileira } from "@/components/descobrir/Secoes";
import { CURADORIAS, type Curadoria } from "@/lib/curadorias";
import { livrosDaCuradoria } from "@/lib/curadoria-visual";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** A seleção troca toda segunda. */
export const daSemana = () => {
  const semana = Math.floor((Date.now() / 864e5 + 3) / 7);
  const ordem = ["delicadeza-do-cotidiano", "uma-tarde-chuvosa", "pequenos-refugios", "o-que-permanece", "alem-do-possivel", "literatura-sem-fronteiras"];
  return CURADORIAS.find((c) => c.id === ordem[semana % ordem.length])!;
};

export function SelecaoDoMomento({ explorar }: { explorar: (q: string) => void }) {
  const [c] = useState(daSemana);
  const livros = usePerfil((s) => s.livros);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const [aviso, setAviso] = useState<string | null>(null);
  const itens = useMemo(() => livrosDaCuradoria(c.sementes), [c]);
  const meus = new Set(livros.map((l) => chaveTitulo(l.titulo)));

  return (
    <section aria-labelledby="d-momento" className="min-w-0 overflow-hidden rounded-xl bg-[#dfe4d2] p-3.5 text-[#354331] sm:p-4">
      <p className="text-[11px] font-semibold text-[#46543d]">Seleção da semana</p>
      <h2 id="d-momento" className="mt-1 font-revista text-[21px] leading-tight text-[#354331] lg:text-[23px]">
        {c.nome}
      </h2>

      <ul className="mt-3 flex snap-x gap-3 overflow-x-auto pb-2">
        {itens.map((l, indice) => {
          const ja = meus.has(chaveTitulo(l.titulo));
          return (
            <li key={l.id} className="flex w-[88px] shrink-0 snap-start flex-col gap-1.5 sm:w-[100px]">
              <Link href={`/livro/${l.id}`} prefetch={false} aria-label={tituloLimpo(l.titulo)} className="group block">
                <span className="block aspect-[2/3] overflow-hidden rounded-[3px] shadow-[0_8px_16px_-10px_rgba(56,37,44,.5)] transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none">
                  <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={l.cor} carregarLogo={indice < 3} className="!h-full !w-full" />
                </span>
              </Link>
              <div className="min-w-0">
                <Link href={`/livro/${l.id}`} prefetch={false} className="line-clamp-2 text-[12px] font-medium leading-snug text-[#354331] hover:underline">{tituloLimpo(l.titulo)}</Link>
                <p className="line-clamp-1 text-[11px] text-[#46543d]">{l.autor}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-2">
                {ja ? (
                  <span className="text-[11px] text-[#46543d]">na estante</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      guardarLivro({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas, genero: l.genero, status: "quero" });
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
  const itens = useMemo(() => livrosDaCuradoria(c.sementes), [c]);
  return (
    <section aria-labelledby={`tema-${c.id}`} className="min-w-0 border-t border-linha pt-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 id={`tema-${c.id}`} className="font-revista text-lg text-ameixa">{c.nome}</h3>
        <button type="button" onClick={() => explorar(c.consulta)} className="min-h-10 shrink-0 text-xs font-semibold text-bordo hover:underline">Ver mais</button>
      </div>
      <Fileira itens={itens} prefetch={false} />
    </section>
  );
}

export function SelecoesEditoriais({ explorar }: { explorar: (q: string) => void }) {
  const [momento] = useState(() => daSemana().id);
  const [todas, setTodas] = useState(false);
  const lista = CURADORIAS.filter((c) => c.id !== momento);
  return (
    <section aria-labelledby="d-selecoes" className="min-w-0">
      <Titulo id="d-selecoes" className="mb-3">explorar por tema</Titulo>
      <div id="lista-selecoes" className="space-y-5">
        {(todas ? lista : lista.slice(0, 4)).map((c) => <EstanteTematica key={c.id} c={c} explorar={explorar} />)}
      </div>
      <button type="button" aria-expanded={todas} aria-controls="lista-selecoes" onClick={() => setTodas(!todas)} className="mt-4 min-h-11 rounded-full border border-linha px-5 text-sm font-semibold text-bordo hover:bg-creme-quente">{todas ? "Ver menos temas" : "Ver mais temas"}</button>
    </section>
  );
}
