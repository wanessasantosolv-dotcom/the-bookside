import Image from "next/image";
import type { CSSProperties } from "react";
import { arteDaCelebracao, type MomentoMascote } from "@/lib/artes-celebracao";
import { pontosDaEstrela } from "@/components/cadastro/Arte";
import css from "./MascoteCelebracao.module.css";

export type { MomentoMascote };

export function MascoteCelebracao({ momento, compacto = false, variante = 0, discreto = false }: { momento: MomentoMascote; compacto?: boolean; variante?: number; discreto?: boolean }) {
  return (
    <span aria-hidden className={`${css.cena} ${compacto ? css.compacto : ""} ${discreto ? css.discreto : ""}`} data-momento={momento}>
      <Image
        src={arteDaCelebracao(momento, variante)}
        alt=""
        width={320}
        height={320}
        unoptimized
        className={css.mascote}
      />
      {!discreto && Array.from({ length: compacto ? 1 : 3 }, (_, i) => (
        <span key={i} className={css.estrela} data-posicao={i} style={{ "--i": i } as CSSProperties}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <polygon points={pontosDaEstrela(12, 12, 11)} fill="currentColor" />
          </svg>
        </span>
      ))}
    </span>
  );
}
