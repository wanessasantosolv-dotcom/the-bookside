import css from "./cena.module.css";

export type Pose = "inicio" | "lendo" | "cafe";

/** Fundo neutro, sem os efeitos da janela antiga. */
export function CeuFoco({ dia = false }: { dia?: boolean }) {
  return <div aria-hidden className={`${css.ceu} ${dia ? css.ceuDia : ""}`} />;
}

/** As poses usam a mesma moldura para evitar saltos de tamanho. */
export function CenaFoco({ pose, dia = false }: { pose: Pose; dia?: boolean }) {
  const pasta = `/foco/sem-janela/${dia ? "dia" : "noite"}/`;
  return (
    <div aria-hidden className={`${css.palco} ${dia ? css.dia : ""}`}>
      <div className={css.cena}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pasta + "lendo.webp"} alt="" fetchPriority="high" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pasta + "pisca.webp"} alt="" className={pose === "lendo" ? css.pisca : css.some} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pasta + "inicio.webp"} alt="" className={pose === "inicio" ? "" : css.some} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pasta + "cafe.webp"} alt="" className={`${css.cafe} ${pose === "cafe" ? "" : css.some}`} />
      </div>
    </div>
  );
}
