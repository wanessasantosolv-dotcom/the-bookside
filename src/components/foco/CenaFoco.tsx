import css from "./cena.module.css";

export type Pose = "inicio" | "lendo" | "cafe" | "apagado";

/** Fundo neutro, sem os efeitos da janela antiga. */
export function CeuFoco({ dia = false }: { dia?: boolean }) {
  return <div aria-hidden className={`${css.ceu} ${dia ? css.ceuDia : ""}`} />;
}

/** As poses usam a mesma moldura para evitar saltos de tamanho. */
export function CenaFoco({ pose, dia = false }: { pose: Pose; dia?: boolean }) {
  const pasta = `/foco/sem-janela/${dia ? "dia" : "noite"}/`;
  return (
    <div aria-hidden className={css.palco}>
      <div className={css.cena}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pasta + "lendo.webp?v=granulado-1"} alt="" fetchPriority="high" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pasta + "pisca.webp?v=granulado-1"} alt="" className={pose === "lendo" ? css.pisca : css.some} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pasta + "inicio.webp?v=granulado-1"} alt="" className={pose === "inicio" ? "" : css.some} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pasta + "cafe.webp?v=granulado-1"} alt="" className={`${css.cafe} ${pose === "cafe" ? "" : css.some}`} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pasta + "apagado.webp?v=granulado-1"} alt="" className={pose === "apagado" ? "" : css.some} />
      </div>
    </div>
  );
}
