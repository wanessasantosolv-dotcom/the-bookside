import Image from "next/image";
import type { CSSProperties } from "react";
import css from "./MascoteCelebracao.module.css";

export type MomentoMascote = "inicio" | "progresso" | "livro" | "desafio" | "sequencia" | "meta" | "conquista";

// Ilustrações aprovadas do Bookside, exportadas individualmente da prancha.
const artes: Record<MomentoMascote, { arquivo: string; width: number; height: number }> = {
  inicio: { arquivo: "inicio", width: 427, height: 387 },
  progresso: { arquivo: "progresso", width: 416, height: 387 },
  livro: { arquivo: "livro", width: 456, height: 388 },
  desafio: { arquivo: "desafio", width: 433, height: 432 },
  sequencia: { arquivo: "sequencia", width: 500, height: 403 },
  meta: { arquivo: "meta", width: 457, height: 456 },
  // Os demais selos compartilham a celebração de desafio.
  conquista: { arquivo: "desafio", width: 433, height: 432 },
};

export function MascoteCelebracao({ momento, compacto = false }: { momento: MomentoMascote; compacto?: boolean }) {
  const arte = artes[momento];
  return (
    <div aria-hidden className={`${css.cena} ${compacto ? css.compacto : ""}`} data-momento={momento}>
      <span className={css.halo} />
      <Image
        src={`/celebracoes/${arte.arquivo}.webp`}
        alt=""
        width={arte.width}
        height={arte.height}
        unoptimized
        className={css.mascote}
      />
      {Array.from({ length: compacto ? 3 : 5 }, (_, i) => (
        <span key={i} className={css.estrela} data-posicao={i} style={{ "--i": i } as CSSProperties}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M12 1.5c.6 4.9 2.6 8.2 10.5 10.5-7.9 2.3-9.9 5.6-10.5 10.5-.6-4.9-2.6-8.2-10.5-10.5C9.4 9.7 11.4 6.4 12 1.5z" fill="currentColor" />
          </svg>
        </span>
      ))}
    </div>
  );
}
