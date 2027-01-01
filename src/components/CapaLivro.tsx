"use client";

import { CapaTecido } from "@/components/CapaTecido";
import { urlCapaCache, useImagemDaCapa } from "@/lib/capas-prontas";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { SEM_NOME } from "@/lib/ocultos";

export { urlCapaCache };

/** o cadeado no canto da capa de um livro "só eu vejo" */
export function SeloOculto() {
  return (
    <span data-cadeado className="absolute right-[6%] top-[4%] grid aspect-square w-[34%] min-w-3 max-w-6 place-items-center rounded-full bg-[#fee8d6] text-[#711427]">
      <svg viewBox="0 0 24 24" className="size-[65%]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
    </span>
  );
}

/**
 * Capa do livro. Com `capa` (URL da Open Library) mostra a capa real;
 * sem capa, ou se a imagem falhar, mostra a lombada colorida com o título.
 */
export function CapaLivro({
  titulo,
  autor,
  cor,
  capa,
  className = "",
  onFalha,
  carregarLogo = false,
  tentarDiretaEmParalelo = false,
  oculto = false,
}: {
  titulo: string;
  autor?: string;
  cor: string;
  capa?: string;
  className?: string;
  /** a imagem da capa não carregou */
  onFalha?: (capa: string) => void;
  carregarLogo?: boolean;
  /** Testa também a URL original, sem esperar o proxy falhar. */
  tentarDiretaEmParalelo?: boolean;
  /** marcado como "só eu vejo": ganha um cadeado (só aparece para quem é dono) */
  oculto?: boolean;
}) {
  const { src, pronta, img } = useImagemDaCapa(capa, { onFalha, logo: carregarLogo, emParalelo: tentarDiretaEmParalelo });
  const comImagem = !!src;
  // livro oculto de outra pessoa: capa lisa com cadeado, sem imagem nem título
  if (titulo === SEM_NOME) {
    return (
      <div aria-hidden data-capa data-sem-nome className={`relative flex aspect-[2/3] flex-none items-center justify-center overflow-hidden rounded-[2px_4px_4px_2px] bg-[#711427] text-[#fbdb91] shadow-[2px_4px_8px_-3px_rgba(43,20,32,.3)] ${className}`}>
        <svg viewBox="0 0 24 24" className="w-[42%] max-w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
      </div>
    );
  }
  return (
    <div
      aria-hidden
      data-capa
      className={`relative flex aspect-[2/3] flex-none items-end overflow-hidden rounded-[2px_4px_4px_2px] p-2 shadow-[inset_2px_0_0_rgba(0,0,0,.08),2px_4px_8px_-3px_rgba(43,20,32,.3)] ${className}`}
      style={{ background: comImagem && !pronta ? `color-mix(in srgb, ${cor} 28%, var(--color-papel))` : cor }}
    >
      {comImagem ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img {...img} alt="" className={`absolute inset-0 size-full object-cover transition-opacity duration-150 motion-reduce:transition-none ${pronta ? "opacity-100" : "opacity-0"}`} />
      ) : null}
      {comImagem ? (
        <span className="absolute inset-y-0 left-0 w-[4%] bg-gradient-to-r from-black/10 to-transparent" />
      ) : null}
      {comImagem ? (
        // o nome só aparece se a imagem demorar: nada de piscar uma lombada antes da capa
        <span className={`line-clamp-3 font-display text-[8px] leading-[1.15] font-semibold italic text-texto-post ${pronta ? "sr-only" : "capa-espera"}`}>{tituloLimpo(titulo)}</span>
      ) : (
        <CapaTecido chave={tituloLimpo(titulo)} titulo={titulo} autor={autor} />
      )}
      {oculto ? <SeloOculto /> : null}
    </div>
  );
}
