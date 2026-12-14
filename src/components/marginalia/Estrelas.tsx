"use client";

import { useId } from "react";

// Mesmo desenho da estrela de sete pontas da assinatura visual (Pecas.tsx).
const PONTOS_MARCA = "12,.5 14.73,6.32 20.99,4.83 18.14,10.6 23.21,14.56 16.93,15.93 16.99,22.36 12,18.3 7.01,22.36 7.07,15.93 .79,14.56 5.86,10.6 3.01,4.83 9.27,6.32";

/** uma estrela em SVG, cheia, meia ou vazia (nas cores do tema) */
export function Estrela({ cheio, tamanho }: { cheio: 0 | 0.5 | 1; tamanho: number }) {
  const id = useId();
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 24 24">
      <defs>
        <clipPath id={id}>
          <rect x="0" y="0" width={24 * cheio} height="24" />
        </clipPath>
      </defs>
      <polygon
        points={PONTOS_MARCA}
        fill="var(--color-bordo)"
        fillOpacity=".13"
        stroke="var(--color-bordo)"
        strokeOpacity=".38"
        strokeWidth=".55"
        strokeLinejoin="round"
      />
      <polygon
        clipPath={`url(#${id})`}
        points={PONTOS_MARCA}
        fill="var(--color-bordo)"
        stroke="var(--color-bordo)"
        strokeWidth=".55"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EstrelasFixas({ valor, tamanho = 14 }: { valor: number; tamanho?: number }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${String(valor).replace(".", ",")} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Estrela key={n} tamanho={tamanho} cheio={valor >= n ? 1 : valor >= n - 0.5 ? 0.5 : 0} />
      ))}
    </span>
  );
}

/**
 * Escolher a nota em meias estrelas: cada estrela tem duas metades clicáveis
 * (a esquerda vale meia). Setas mudam de meia em meia; Home/End vão aos extremos.
 * Tocar de novo na mesma nota não apaga: para limpar há um botão próprio.
 */
export function EstrelasEscolha({
  valor,
  onMudar,
  rotulo,
  tamanho = 30,
  limpavel,
}: {
  valor: number;
  onMudar: (n: number) => void;
  rotulo: string;
  tamanho?: number;
  /** tocar de novo na mesma nota apaga (para notas pequenas, sem botão próprio) */
  limpavel?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={rotulo}
      className="inline-flex"
      onKeyDown={(e) => {
        const mapa: Record<string, number> = {
          ArrowRight: Math.min(5, valor + 0.5),
          ArrowUp: Math.min(5, valor + 0.5),
          ArrowLeft: Math.max(0.5, valor - 0.5),
          ArrowDown: Math.max(0.5, valor - 0.5),
          Home: 0.5,
          End: 5,
        };
        if (e.key in mapa) {
          e.preventDefault();
          onMudar(mapa[e.key]);
          const alvo = e.currentTarget.querySelector<HTMLButtonElement>(`[data-valor="${mapa[e.key]}"]`);
          alvo?.focus();
        }
      }}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className="relative flex items-center justify-center" style={{ width: tamanho + 6, height: Math.max(44, tamanho + 6) }}>
          <Estrela tamanho={tamanho} cheio={valor >= n ? 1 : valor >= n - 0.5 ? 0.5 : 0} />
          {[n - 0.5, n].map((v, i) => (
            <button
              key={v}
              type="button"
              role="radio"
              data-valor={v}
              aria-checked={valor === v}
              aria-label={`${String(v).replace(".", ",")} ${v <= 1 ? "estrela" : "estrelas"}`}
              tabIndex={valor === v || (!valor && v === 0.5) ? 0 : -1}
              onClick={() => onMudar(limpavel && v === valor ? 0 : v)}
              className={`absolute inset-y-0 ${i ? "right-0" : "left-0"} w-1/2 rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-[-2px]`}
            />
          ))}
        </span>
      ))}
    </div>
  );
}
