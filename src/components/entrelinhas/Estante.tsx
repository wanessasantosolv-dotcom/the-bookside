import type { CSSProperties } from "react";
import css from "@/components/entrelinhas/carta.module.css";
import { DESENHOS } from "@/components/entrelinhas/desenhos";
import { PERGUNTAS, type CartaId } from "@/lib/entrelinhas";

/** cada resposta é um livro: as duas cores são as das duas cartas que ela pontua */
export function livroDaResposta(q: number, alternativa: string) {
  const n = PERGUNTAS[q].alternativas.findIndex((a) => a.id === alternativa);
  if (n < 0) return null;
  const cartas = Object.keys(PERGUNTAS[q].alternativas[n].pontos) as CartaId[];
  const principal = cartas[(q + n) % cartas.length];
  return {
    principal,
    cartas,
    texto: PERGUNTAS[q].alternativas[n].texto,
    estilo: { "--c": DESENHOS[principal].g, "--d": DESENHOS[cartas[(q + n + 1) % cartas.length]].g, "--h": `${66 + ((q * 37 + n * 23) % 35)}%` } as CSSProperties,
  };
}

/** a estante com as respostas até `ate` (só desenho) */
export function Estante({ respostas, ate = PERGUNTAS.length, className = "" }: { respostas: Record<string, string>; ate?: number; className?: string }) {
  return (
    <div aria-hidden className={`${css.estante} ${className}`}>
      {PERGUNTAS.slice(0, ate).map((p, q) => {
        const l = livroDaResposta(q, respostas[p.id]);
        return l ? <i key={p.id} className={css.livro} style={l.estilo} /> : null;
      })}
    </div>
  );
}

/** no resultado: os livros que pontuaram para a carta ficam acesos, e cada um mostra a resposta */
export function LivrosDaCarta({ carta, respostas, aberto, abrir }: { carta: CartaId; respostas: Record<string, string>; aberto: number | null; abrir: (q: number) => void }) {
  const livros = PERGUNTAS.map((p, q) => livroDaResposta(q, respostas[p.id]));
  const valem = livros.map((l) => !!l?.cartas.includes(carta));
  const total = valem.filter(Boolean).length;
  const atual = aberto ?? Math.max(0, valem.indexOf(true));
  return (
    <section>
      <h2 className="text-[20px] font-medium tracking-[-.025em]">{total === 0 ? "nenhum livro levou a esta carta" : total === 1 ? "1 livro levou a esta carta" : `${total} livros levaram a esta carta`}</h2>
      <div className={`${css.estante} mt-4 h-[118px] max-w-[430px]`}>
        {livros.map((l, q) =>
          l ? (
            <button
              key={q}
              type="button"
              aria-label={PERGUNTAS[q].titulo}
              aria-pressed={atual === q}
              onClick={() => abrir(q)}
              className={`${css.livro} transition-[opacity,transform] ${valem[q] ? "" : "opacity-30"} ${atual === q ? "-translate-y-2.5" : ""}`}
              style={l.estilo}
            />
          ) : null,
        )}
      </div>
      <p aria-live="polite" className="mt-3.5 min-h-[78px] rounded-[20px] bg-creme-quente px-[18px] py-3.5 text-[15px] leading-snug">
        <span className="mb-0.5 block text-[13px] text-cinza">{PERGUNTAS[atual].titulo.toLowerCase()}</span>
        {livros[atual]?.texto}
      </p>
    </section>
  );
}
