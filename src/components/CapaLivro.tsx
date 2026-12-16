"use client";

import { tituloLimpo } from "@/lib/titulo-limpo";
import { useState } from "react";

/**
 * Capa do livro. Com `capa` (URL da Open Library) mostra a capa real;
 * sem capa, ou se a imagem falhar, mostra a lombada colorida com o título.
 */
export function CapaLivro({
  titulo,
  cor,
  capa,
  className = "",
  onFalha,
  carregarLogo = false,
}: {
  titulo: string;
  cor: string;
  capa?: string;
  className?: string;
  /** a imagem da capa não carregou */
  onFalha?: (capa: string) => void;
  carregarLogo?: boolean;
}) {
  // guarda qual endereço falhou: quando a capa muda, tenta de novo
  const [falhou, setFalhou] = useState<string>();
  const comImagem = !!capa && falhou !== capa;
  return (
    <div
      aria-hidden
      className={`relative flex aspect-[2/3] flex-none items-end overflow-hidden rounded-[2px_4px_4px_2px] p-1.5 shadow-[inset_2px_0_0_rgba(0,0,0,.08),2px_4px_8px_-3px_rgba(43,20,32,.3)] ${className}`}
      style={{ background: cor }}
    >
      {comImagem ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={capa}
          alt=""
          loading={carregarLogo ? "eager" : "lazy"}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth < 20 || e.currentTarget.naturalHeight < 20) {
              setFalhou(capa);
              if (capa) onFalha?.(capa);
            }
          }}
          onError={() => {
            setFalhou(capa);
            if (capa) onFalha?.(capa);
          }}
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
      {comImagem ? (
        <span className="absolute inset-y-0 left-0 w-[4%] bg-gradient-to-r from-black/10 to-transparent" />
      ) : (
        <span className="absolute inset-x-1.5 top-2 h-px bg-ouro/70" />
      )}
      <span
        className={`line-clamp-3 font-display text-[8px] leading-[1.15] font-semibold italic text-creme ${comImagem ? "sr-only" : ""}`}
      >
        {tituloLimpo(titulo)}
      </span>
    </div>
  );
}
