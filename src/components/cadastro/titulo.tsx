import type { ReactNode } from "react";

/** a palavra entre *asteriscos* vira o destaque em itálico serifado, como nos títulos do app */
export function comDestaque(texto: ReactNode): ReactNode {
  if (typeof texto !== "string") return texto;
  return texto.split(/(\*[^*]+\*)/g).map((parte, i) =>
    parte.startsWith("*") ? (
      <em key={i} className="font-accent font-semibold text-bordo italic">
        {parte.slice(1, -1)}
      </em>
    ) : (
      parte
    ),
  );
}
