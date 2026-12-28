import css from "./cena.module.css";

export type Pose = "inicio" | "lendo" | "cafe" | "apagado";

/** Fundo liso na mesma cor das ilustrações, para a cena não ter emenda. */
export function CeuFoco({ dia = false }: { dia?: boolean }) {
  return <div aria-hidden className={`${css.ceu} ${dia ? css.ceuDia : ""}`} />;
}

/**
 * Duas ilustrações: lendo (relógio rodando) e esperando (antes de começar, pausa e fim).
 * O gato tem medida fixa, igual em qualquer celular: não acompanha a altura da tela.
 * Só encolhe quando não cabe, para a tela nunca rolar.
 */
export function CenaFoco({ pose, dia = false, grande = false }: { pose: Pose; dia?: boolean; grande?: boolean }) {
  const pasta = `/foco/sem-janela/${dia ? "dia" : "noite"}/`;
  const lendo = pose === "lendo";
  const so = (ligado: boolean) => (ligado ? "" : css.some);
  return (
    <div aria-hidden className={`${css.palco} ${grande ? css.grande : ""}`}>
      <div className={css.cena}>
        <div className={`${css.moldura} ${dia ? css.dia : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pasta + "esperando.webp?v=mascote-2"} alt="" fetchPriority="high" className={`${css.cafe} ${so(!lendo)}`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pasta + "lendo.webp?v=mascote-2"} alt="" fetchPriority="high" className={`${css.cafe} ${so(lendo)}`} />

        </div>
      </div>
    </div>
  );
}
