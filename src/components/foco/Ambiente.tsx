"use client";

import { useState } from "react";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";
import css from "./ambiente.module.css";

/** o fundo do foco: as cores da capa, movendo devagar enquanto a pessoa lê */
export function Ambiente({ livro, andando }: { livro?: LivroSalvo; andando: boolean }) {
  const [falhou, setFalhou] = useState<string | null>(null);
  const cor = livro ? corDoLivro(livro.id) : "#54202f";
  const capa = livro?.capa && livro.capa !== falhou ? livro.capa : null;
  return (
    <div aria-hidden className={`${css.fundo} ${andando ? css.andando : ""}`}>
      <div className={css.manchas}>
        {[0, 1].map((i) => capa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={capa} alt="" onError={() => setFalhou(capa)} className={css.camada} />
        ) : <span key={i} className={css.camada} style={{ background: `linear-gradient(${i ? 30 : 200}deg, ${cor} 35%, color-mix(in srgb, ${cor} 55%, ${i ? "#e39a5b" : "#1d1416"}))` }} />)}
      </div>
      <div className={css.sombra} />
    </div>
  );
}
