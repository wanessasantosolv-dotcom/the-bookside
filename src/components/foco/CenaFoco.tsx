import css from "./cena.module.css";

export type Pose = "inicio" | "lendo" | "cafe" | "apagado";

/** Fundo liso na mesma cor das ilustrações, para a cena não ter emenda. */
export function CeuFoco({ dia = false }: { dia?: boolean }) {
  return <div aria-hidden className={`${css.ceu} ${dia ? css.ceuDia : ""}`} />;
}

// posições em % da ilustração (vapor da xícara, estrelas do livro e da xícara, estrelinhas de fundo)
const VAPOR = [{ x: 47.2, d: 0 }, { x: 48.9, d: 1.5 }, { x: 50.2, d: 3 }];
const POEIRA = [{ x: 58, y: 48, d: 0 }, { x: 64, y: 44, d: 1.6 }, { x: 70, y: 49, d: 3.1 }, { x: 62, y: 51, d: 4.4 }, { x: 74, y: 45, d: 5.6 }];
const BRILHOS_LENDO = [{ x: 56.3, y: 52.4 }, { x: 79.2, y: 52.6 }];
const BRILHOS_ESPERANDO = [{ x: 48.3, y: 52.4 }, { x: 77, y: 53.3 }];
const FUNDO = [{ x: 18, y: 30, d: 0.2 }, { x: 33, y: 23, d: 1.4 }, { x: 58, y: 21, d: 2.3 }, { x: 87, y: 32, d: 0.9 }, { x: 10, y: 50, d: 3 }, { x: 92, y: 56, d: 2 }];

/** Duas ilustrações: lendo (relógio rodando) e esperando (antes de começar, pausa e fim), com efeitos leves por cima. */
export function CenaFoco({ pose, dia = false }: { pose: Pose; dia?: boolean }) {
  const pasta = `/foco/sem-janela/${dia ? "dia" : "noite"}/`;
  const lendo = pose === "lendo";
  const so = (ligado: boolean) => (ligado ? "" : css.some);
  return (
    <div aria-hidden className={css.palco}>
      <div className={css.cena}>
        <div className={`${css.moldura} ${dia ? css.dia : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pasta + "esperando.webp?v=mascote-2"} alt="" fetchPriority="high" className={`${css.cafe} ${so(!lendo)}`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pasta + "lendo.webp?v=mascote-2"} alt="" fetchPriority="high" className={`${css.cafe} ${so(lendo)}`} />

          <div className={`${css.fx} ${css.luz} ${so(lendo)}`} />
          {POEIRA.map((p, i) => <span key={"p" + i} className={`${css.fx} ${css.poeira} ${so(lendo)}`} style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${p.d}s` }} />)}
          {VAPOR.map((v, i) => <span key={"v" + i} className={`${css.fx} ${css.vapor} ${so(!lendo)}`} style={{ left: `${v.x}%`, top: "47%", animationDelay: `${v.d}s` }} />)}
          {(lendo ? BRILHOS_LENDO : BRILHOS_ESPERANDO).map((b, i) => <span key={"b" + lendo + i} className={`${css.fx} ${css.brilho}`} style={{ left: `${b.x}%`, top: `${b.y}%`, marginLeft: "-1.7%", marginTop: "-1.7%", animationDelay: `${i * 1.3}s` }} />)}
          {FUNDO.map((b, i) => <span key={"f" + i} className={`${css.fx} ${css.brilho} ${css.brilhoPequeno}`} style={{ left: `${b.x}%`, top: `${b.y}%`, animationDelay: `${b.d}s`, animationDuration: `${3.2 + (i % 3)}s` }} />)}
        </div>
      </div>
    </div>
  );
}
