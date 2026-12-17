import type { CSSProperties } from "react";
import css from "@/components/entrelinhas/carta.module.css";
import { CATALOGO, imagemDaCarta, nomeDaCarta, PROPORCAO_CARTA, type CartaId, type Forma } from "@/lib/entrelinhas";

/**
 * A carta, uma ilustração por arquétipo (a faixa vinho de baixo recebe o nome,
 * com a fonte do app). O nome aparece a partir de 100 px.
 */
export function ArteCarta({ carta, forma, largura, className = "", decorativa = false }: { carta: CartaId; forma?: Forma | null; largura: number; className?: string; decorativa?: boolean }) {
  const c = CATALOGO[carta];
  const nome = nomeDaCarta(carta, forma);
  return (
    <span
      {...(decorativa ? { "aria-hidden": true } : { role: "img", "aria-label": `${nome}. ${c.alt}` })}
      className={`${css.carta} ${className}`}
      style={{ "--w": `${largura}px`, background: "#711427" } as CSSProperties}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imagemDaCarta(c.slug)} alt="" draggable={false} className={css.arte} />
      <i className={css.luz} />
      {largura >= 100 ? (
        <span className={css.pe}>
          <span>{nome}</span>
          <small>{c.numero}</small>
        </span>
      ) : null}
    </span>
  );
}

/** o verso comum das cartas */
export function VersoCarta({ largura, className = "" }: { largura: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/nas-entrelinhas/cartas/verso.webp"
      alt=""
      aria-hidden
      draggable={false}
      width={largura}
      height={largura * PROPORCAO_CARTA}
      className={`block flex-none ${className}`}
      style={{ width: largura, height: largura * PROPORCAO_CARTA, borderRadius: largura * 0.046 }}
    />
  );
}
