"use client";

import { dadosDoTermino, PerguntaTermino, type Termino } from "@/components/PerguntaTermino";
import { livroNaEstante } from "@/lib/identidade-livro";
import { Voltar } from "@/components/Voltar";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { EstadoBusca, LinkCadastrar } from "@/components/EstadoBusca";
import { useBuscaLivros, type LivroBusca } from "@/lib/catalogo";
import { todasAsEstantes } from "@/lib/estantes";
import { usePerfil } from "@/lib/perfil-store";

function Busca() {
  const params = useSearchParams();
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const proprias = usePerfil((s) => s.estantesProprias);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const [busca, setBusca] = useState(() => params.get("q") ?? "");

  const estante =
    todasAsEstantes(proprias ?? []).find(
      (e) => e.id === params.get("estante"),
    ) ?? todasAsEstantes([])[2];
  const { estado, resultados } = useBuscaLivros(busca);

  const [concluir, setConcluir] = useState<LivroBusca | null>(null);

  function estaNaEstante(obra: LivroBusca) {
    const l = livroNaEstante(livros, obra);
    if (!l) return false;
    if (!params.get("estante")) return true;
    return estante.status
      ? (l.status ?? "lendo") === estante.status
      : !!l.estantes?.includes(estante.id);
  }

  function adicionar(l: LivroBusca, termino?: Termino) {
    if (estante.status === "lido" && !termino) return setConcluir(l);
    const base = {
      id: l.id,
      titulo: l.titulo,
      autor: l.autor,
      capa: l.capa,
      genero: l.genero,
    };
    const atual = livroNaEstante(livros, l);
    if (estante.status) {
      const agora = new Date().toISOString();
      editarLivro(base, {
        status: estante.status,
        paginas: atual?.paginas ?? l.paginas,
        ...(estante.status === "lendo"
          ? { iniciadoEm: atual?.iniciadoEm ?? agora }
          : {}),
        ...(termino ? dadosDoTermino(termino) : {}),
      });
    } else {
      editarLivro(base, {
        status: atual?.status ?? "quero",
        paginas: atual?.paginas ?? l.paginas,
        estantes: [...new Set([...(atual?.estantes ?? []), estante.id])],
      });
    }
  }

  return (
    <div className="flex flex-1 flex-col px-6 pb-8 lg:max-w-[760px] lg:px-14 lg:pt-8">
      <header className="flex items-center justify-between pt-2">
        <Voltar
          padrao={`/estantes/${estante.id}`}
          rotulo={estante.nome}
          className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo"
        />
        <span className="eyebrow !text-[10px] text-cinza">buscar</span>
      </header>
      <h1 className="mt-3 animate-subir font-display text-[32px] leading-[1.1] font-semibold italic text-bordo">
        buscar livro
      </h1>
      <p className="mt-1.5 text-[13px] text-cinza">
        adicionando em <b className="text-bordo">{estante.nome}</b>
      </p>

      <label className="relative mt-5 block">
        <span className="sr-only">buscar um livro</span>
        <svg
          aria-hidden
          className="absolute top-1/2 left-4 -translate-y-1/2"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#715F65"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <input
          type="search"
          autoFocus
          placeholder="título, autora ou isbn"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="h-12 w-full rounded-pill border border-bege bg-creme-quente pr-3.5 pl-[42px] text-[15px] outline-none placeholder:text-cinza focus:border-bordo focus:ring-1 focus:ring-bordo"
        />
      </label>

      {/* antes de digitar: nada de lista fixa de sugestões (aqui se procura um livro específico) */}
      {estado === "sugestoes" ? (
        <p className="mt-6 text-[13px] text-tinta-suave">
          Digite o título, a autoria ou o ISBN do livro.{" "}
          <Link href="/descobrir" className="font-semibold text-bordo hover:underline">
            Procurando ideias? Descobrir →
          </Link>
        </p>
      ) : (
        <p className="eyebrow mt-6 mb-1 !text-[10px] text-bordo">resultados</p>
      )}
      <EstadoBusca
        estado={estado}
        vazio={!resultados.length}
        termo={busca}
        volta="/buscar"
      />
      <ul>
        {(estado === "carregando" || estado === "sugestoes" ? [] : resultados).map((l) => {
          const ok = hidratado && estaNaEstante(l);
          return (
            <li
              key={l.id}
              className="flex items-center gap-3.5 border-t border-linha py-[13px]"
            >
              <Link
                href={`/livro/${livroNaEstante(livros, l)?.id ?? l.id}`}
                className="flex min-w-0 flex-1 items-center gap-3.5"
              >
                <CapaLivro
                  titulo={l.titulo}
                  capa={l.capa}
                  cor={l.cor}
                  className="w-[52px] [&>span:last-child]:hidden"
                />
                <span className="min-w-0">
                  <h3 className="font-display text-[17px] leading-[1.2] font-semibold italic">
                    {l.titulo}
                  </h3>
                  <small className="mt-1 block text-xs text-cinza">
                    {l.autor}
                    {l.ano ? ` · ${l.ano}` : ""}
                    {l.paginas ? ` · ${l.paginas} págs` : ""}
                  </small>
                </span>
              </Link>
              <button
                type="button"
                disabled={ok}
                onClick={() => adicionar(l)}
                className={`flex h-11 flex-none items-center rounded-pill border px-3 text-[11px] font-semibold whitespace-nowrap ${
                  ok
                    ? "border-linha bg-linha/70 text-cinza"
                    : "border-bordo text-bordo hover:bg-rosa-fundo"
                }`}
              >
                {ok ? "na estante" : "+ estante"}
              </button>
            </li>
          );
        })}
      </ul>
      {estado === "pronto" && resultados.length ? (
        <LinkCadastrar termo={busca} volta="/buscar" />
      ) : null}
      {estado === "sugestoes" ? (
        <LinkCadastrar termo="" volta="/buscar" />
      ) : null}
      {concluir ? (
        <PerguntaTermino
          titulo={concluir.titulo} autor={concluir.autor} capa={concluir.capa}
          anterior={livroNaEstante(livros, concluir)}
          onCancelar={() => setConcluir(null)}
          onConfirmar={(termino) => { adicionar(concluir, termino); setConcluir(null); }}
        />
      ) : null}
      <p className="mt-6 text-center text-[11px] text-cinza">
        busca e capas: Google Books e Open Library
      </p>
    </div>
  );
}

export default function BuscarPage() {
  return (
    <AppShell aba="estantes">
      <Suspense>
        <Busca />
      </Suspense>
    </AppShell>
  );
}
