import type { CSSProperties } from "react";
import css from "@/components/entrelinhas/carta.module.css";
import { DESENHOS, estrela } from "@/components/entrelinhas/desenhos";
import { CARTAS, CATALOGO, nomeDaCarta, type CartaId, type Forma } from "@/lib/entrelinhas";

const MASCARAS = Object.fromEntries(
  CARTAS.map((c) => [c, `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450" fill="#fff">${DESENHOS[c].f}</svg>`)}")`]),
) as Record<CartaId, string>;

const Camada = ({ svg, className }: { svg: string; className: string }) => <svg aria-hidden viewBox="0 0 300 450" className={className} dangerouslySetInnerHTML={{ __html: svg }} />;

/**
 * A carta, desenhada em vetor (nítida em qualquer tamanho). O nome aparece a
 * partir de 100 px; a frase escondida no fundo, nas grandes. As cores nunca
 * mudam com o tema.
 */
export function ArteCarta({ carta, forma, largura, className = "", decorativa = false }: { carta: CartaId; forma?: Forma | null; largura: number; className?: string; decorativa?: boolean }) {
  const c = CATALOGO[carta];
  const d = DESENHOS[carta];
  const nome = nomeDaCarta(carta, forma);
  const brilho = <i className={`${css.brilho} ${d.atras ? css.fundo : css.frente} ${d.forte ? css.forte : ""}`} style={{ "--mascara": MASCARAS[carta] } as CSSProperties} />;
  return (
    <span
      {...(decorativa ? { "aria-hidden": true } : { role: "img", "aria-label": `${nome}. ${c.alt}` })}
      className={`${css.carta} ${className}`}
      style={{ "--w": `${largura}px`, background: d.g, color: d.k } as CSSProperties}
    >
      {largura >= 180 ? <span className={css.frase}>{`${c.assinatura} `.repeat(14)}</span> : null}
      <Camada svg={d.m} className={css.fundo} />
      {d.atras ? brilho : null}
      <Camada svg={d.t} className={css.frente} />
      {d.atras ? null : brilho}
      <i className={css.luz} />
      {largura >= 100 ? (
        <span className={css.pe} style={{ color: d.n }}>
          <span>{nome}</span>
          <small>{c.numero}</small>
        </span>
      ) : null}
    </span>
  );
}

const LINHAS = [266, 240, 266, 252, 206, 266, 0, 0, 0, 266, 246, 266, 228, 266, 150];
const VERSO =
  `<rect width="300" height="450" fill="#75132c"/><g stroke="#8f2440" stroke-width="5" stroke-linecap="round">${LINHAS.map((x, i) => (x ? `<path d="M34 ${44 + i * 26}H${x}"/>` : "")).join("")}</g>` +
  `<g fill="#ecaabb">${estrela(150, 226, 44)}</g>`;

/** o verso comum das cartas: linhas de texto e a estrela no meio */
export function VersoCarta({ largura, className = "" }: { largura: number; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 450"
      width={largura}
      height={largura * 1.5}
      className={`block flex-none ${className}`}
      style={{ width: largura, height: largura * 1.5, borderRadius: largura * 0.085 }}
      dangerouslySetInnerHTML={{ __html: VERSO }}
    />
  );
}
