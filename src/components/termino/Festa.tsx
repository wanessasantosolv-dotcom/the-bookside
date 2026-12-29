import type { CSSProperties } from "react";
import { pontosDaEstrela } from "@/components/cadastro/Arte";
import css from "./TelaViva.module.css";

// [esquerda %, alto px, tamanho, giro]: em volta da cena, nunca por cima do botão de fechar
const ESTRELAS = [[24, 30, 12, 10], [36, 58, 8, 30], [57, 22, 18, 12], [70, 46, 10, 40], [86, 24, 13, 20], [92, 84, 8, 0], [80, 108, 18, 25], [95, 150, 11, 8], [84, 186, 9, 35], [77, 238, 14, 15], [93, 262, 17, 28], [5, 104, 10, 14], [16, 134, 15, 32], [7, 182, 8, 5], [19, 212, 12, 22], [6, 258, 18, 18], [20, 292, 9, 40], [88, 316, 10, 12]];
const CORES = ["var(--realce)", "var(--papelzinho)", "var(--festa)"];

/** as estrelinhas que caem em volta da cena, em toda comemoração */
export function Festa() {
  return (
    <span aria-hidden className={css.festa}>
      {ESTRELAS.map(([x, y, t, r], i) => (
        <svg key={i} viewBox="0 0 24 24" style={{ "--x": `${x}%`, "--y": `${y}px`, "--t": `${t}px`, "--r": `${r}deg`, "--d": `${(i * 53) % 480}ms` } as CSSProperties}>
          <polygon points={pontosDaEstrela(12, 12, 11)} fill={CORES[i % 3]} />
        </svg>
      ))}
    </span>
  );
}
