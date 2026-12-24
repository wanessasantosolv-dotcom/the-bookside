import { arteDoSelo, type ColecaoDeSelos } from "@/lib/arte-selos";
import css from "./mural.module.css";

/** o selo de uma conquista; `vaga` é o selo ainda trancado */
export function Figurinha({ id, vaga = false, grande = false, colecao = "conquistas", className = "" }: { id: string; vaga?: boolean; grande?: boolean; colecao?: ColecaoDeSelos; className?: string }) {
  if (vaga) return <span aria-hidden className={`block aspect-square ${css.trancado} ${grande ? css.grande : ""} ${className}`} />;
  // eslint-disable-next-line @next/next/no-img-element -- já vem no tamanho certo
  return <img src={arteDoSelo(id, colecao, grande)} alt="" loading="lazy" decoding="async" draggable={false} className={`block aspect-square ${className}`} />;
}
