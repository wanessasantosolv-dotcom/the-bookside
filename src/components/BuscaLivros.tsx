"use client";

import { useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { EstadoBusca, LinkCadastrar } from "@/components/EstadoBusca";
import { livroNaEstante } from "@/lib/identidade-livro";
import { useBuscaLivros } from "@/lib/catalogo";
import { usePerfil, type StatusLivro } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/**
 * Campo de busca + lista de livros com botão "adicionar".
 * Busca no catálogo apenas quando é digitado um termo válido.
 */
export function BuscaLivros({
  status,
  volta,
}: {
  status: StatusLivro;
  volta?: string;
}) {
  const livros = usePerfil((s) => s.livros);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const [busca, setBusca] = useState("");

  const { estado, resultados } = useBuscaLivros(busca, { sugerir: false });
  const digitou = busca.trim().length >= 2;
  const adicionados = livros.filter((l) => l.status === status);

  return (
    <>
      <label className="relative block">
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
          placeholder="título, autor ou isbn"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="h-12 w-full rounded-pill border border-bege bg-creme-quente pr-3.5 pl-[42px] text-[15px] text-ameixa outline-none placeholder:text-cinza focus:border-bordo focus:ring-1 focus:ring-bordo"
        />
      </label>

      {!digitou ? (
        <div className="mt-4 rounded-[18px] border border-dashed border-linha bg-creme-quente/60 p-4">
          <p className="font-revista text-[17px] text-ameixa">qual livro está aberto hoje?</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-cinza">digite ao menos duas letras do título ou da autoria. Se não estiver lendo nada, pode continuar sem adicionar.</p>
        </div>
      ) : (
        <p className="mt-5 mb-1 text-[12px] font-bold text-cinza">resultados da busca</p>
      )}
      {adicionados.length ? (
        <div className="mt-3 rounded-[14px] bg-manteiga/25 px-3 py-2.5 text-[13px] text-ameixa" role="status">
          <span className="font-semibold">{adicionados.length} {adicionados.length === 1 ? "livro adicionado" : "livros adicionados"}</span>
          <span className="ml-1 text-cinza">· {adicionados.map((l) => l.titulo).join(", ")}</span>
        </div>
      ) : null}
      {digitou ? <EstadoBusca estado={estado} vazio={!resultados.length} termo={busca} volta={volta} /> : null}
      <ul>
        {(!digitou || estado === "carregando" || estado === "sugestoes" ? [] : resultados).map((l) => {
          const naEstante = !!livroNaEstante(livros, l);
          return (
            <li
              key={l.id}
              className="flex items-center gap-3 border-b border-linha py-2.5"
            >
              <CapaLivro
                titulo={tituloLimpo(l.titulo)}
                capa={l.capa}
                cor={l.cor}
                className="w-10"
              />
              <div className="min-w-0">
                <h3 className="font-revista text-[15px] leading-tight font-semibold text-ameixa">
                  {tituloLimpo(l.titulo)}
                </h3>
                <small className="mt-1 block text-xs text-cinza">
                  {l.autor}
                  {l.ano ? ` · ${l.ano}` : ""}
                </small>
              </div>
              <button
                type="button"
                disabled={naEstante}
                onClick={() =>
                  guardarLivro({
                    id: l.id,
                    titulo: l.titulo,
                    autor: l.autor,
                    capa: l.capa,
                    genero: l.genero,
                    paginas: l.paginas,
                    ano: l.ano,
                    status,
                  })
                }
                className={`ml-auto flex h-11 flex-none items-center rounded-pill border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  naEstante
                    ? "border-linha bg-linha/70 text-cinza"
                    : "border-bordo text-bordo hover:bg-rosa-fundo"
                }`}
              >
                {naEstante ? "na estante" : "adicionar"}
              </button>
            </li>
          );
        })}
      </ul>
      {!digitou || (estado === "pronto" && resultados.length) || estado === "erro" ? (
        <LinkCadastrar termo={busca} volta={volta} />
      ) : null}
    </>
  );
}
