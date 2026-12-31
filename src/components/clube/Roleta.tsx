"use client";

import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { coresVivas, useCores } from "@/lib/corDaCapa";
import type { LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** as cores de quem não tem cor na capa */
const RESERVA = ["#f3c9b4", "#efd894", "#b9c6d8", "#e2a9b6", "#c5d6a0", "#a9d6ee"];
const ponto = (graus: number, r: number) => { const a = ((graus - 90) * Math.PI) / 180; return `${(150 + Math.cos(a) * r).toFixed(2)} ${(150 + Math.sin(a) * r).toFixed(2)}`; };
/** uma fatia na cor da capa do livro */
function Fatia({ capa, i, passo }: { capa?: string; i: number; passo: number }) {
  const cores = useCores(capa);
  const cor = (cores ? coresVivas(cores, true)?.base : null) ?? RESERVA[i % RESERVA.length];
  if (passo >= 360) return <circle cx="150" cy="150" r="150" fill={cor} />;
  return <path d={`M150 150L${ponto(i * passo, 150)}A150 150 0 ${passo > 180 ? 1 : 0} 1 ${ponto((i + 1) * passo, 150)}Z`} fill={cor} stroke="#fffdf8" strokeWidth="3" />;
}

/**
 * A roleta do sorteio: uma fatia por ideia, na cor da capa, e a estrela no alto como ponteiro.
 * Gira ao mesmo tempo para todo mundo e entrega o livro sorteado.
 */
export type SorteioCompartilhado = { ids: string[]; escolhido: string; inicio: number };
export const DURACAO_SORTEIO = 6000;

export function Roleta({ livros, sorteio, organizo, aoGirar, ocupado }: { livros: LivroDoClube[]; sorteio: SorteioCompartilhado | null; organizo: boolean; aoGirar: () => void; ocupado: boolean }) {
  const n = livros.length;
  const passo = 360 / Math.max(1, n);
  const [rot, setRot] = useState(0);
  const [girando, setGirando] = useState(false);
  const [duracao, setDuracao] = useState(0);
  const [saiu, setSaiu] = useState<LivroDoClube | null>(null);
  const chave = sorteio?.inicio;
  const escolhido = sorteio?.escolhido;
  const alvo = livros.findIndex(l => l.id === escolhido);
  const alvoLivro = livros[alvo];
  useEffect(() => {
    if (!chave || alvo < 0) { setRot(0); setSaiu(null); setGirando(false); return; }
    const ang = 360 - (alvo * passo + passo / 2);
    const restante = chave + DURACAO_SORTEIO - Date.now();
    if (restante <= 0) { setDuracao(0); setRot(ang); setSaiu(alvoLivro); setGirando(false); return; }
    setSaiu(null); setGirando(true);
    setDuracao(Math.max(0, restante - Math.max(50, chave - Date.now()) - 100));
    const comecar = setTimeout(() => setRot(r => r + 360 * 5 + ((ang - r % 360 + 360) % 360)), Math.max(50, chave - Date.now()));
    const terminar = setTimeout(() => { setGirando(false); setSaiu(alvoLivro); }, restante);
    return () => { clearTimeout(comecar); clearTimeout(terminar); };
    // A rodada só muda quando o organizador publica outro sorteio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, escolhido, alvo, passo]);
  // muitas ideias: as capas diminuem para não encostar umas nas outras
  const larg = Math.round(Math.max(20, Math.min(56, (2 * Math.PI * 92) / Math.max(3, n) - 10)));

  return (
    <div className="text-center">
      <div className="relative mx-auto mt-9 w-[300px] max-w-full">
        <Estrela className="absolute -top-7 left-1/2 z-20 size-10 -translate-x-1/2 text-bordo" />
        <div className="aspect-square rounded-full shadow-[0_0_0_7px_#fffdf8,0_30px_44px_-22px_rgba(12,28,56,.55)]">
          <div
            role="img"
            aria-label={`roleta com ${livros.map((l) => tituloLimpo(l.livro.titulo)).join(", ")}`}
            className="relative size-full overflow-hidden rounded-full motion-safe:transition-transform motion-safe:ease-[cubic-bezier(.15,.7,.18,1)]"
            style={{ transform: `rotate(${rot}deg)`, transitionDuration: `${duracao}ms` }}
          >
            <svg aria-hidden viewBox="0 0 300 300" className="absolute inset-0 size-full">
              {livros.map((l, i) => <Fatia key={l.id} capa={l.livro.capa} i={i} passo={passo} />)}
              <defs><radialGradient id="luz-da-roleta"><stop stopColor="#fffdf8" stopOpacity=".7" /><stop offset=".62" stopColor="#fffdf8" stopOpacity="0" /></radialGradient></defs>
              <circle cx="150" cy="150" r="150" fill="url(#luz-da-roleta)" />
            </svg>
            {livros.map((l, i) => (
              <span key={l.id} className="absolute inset-0" style={{ transform: `rotate(${i * passo + passo / 2}deg)` }}>
                <span className="absolute left-1/2 block -translate-x-1/2" style={{ width: `${larg / 3}%`, top: "4.5%" }}><CapaAuto livro={l.livro} className="w-full !rounded-[7px] shadow-[0_8px_14px_-7px_rgba(12,28,56,.6)] [&>span:last-child]:hidden" /></span>
              </span>
            ))}
          </div>
        </div>
        <span aria-hidden className="absolute top-1/2 left-1/2 z-10 grid size-[62px] -translate-1/2 place-items-center rounded-full bg-[#fffdf8] text-[#1c2c48] shadow-[0_8px_18px_-8px_rgba(12,28,56,.6)]"><Estrela className="size-8" /></span>
      </div>
      <p aria-live="polite" className="mt-6 min-h-6 text-[15px]">
        {saiu ? <>saiu <b className="font-semibold">{tituloLimpo(saiu.livro.titulo)}</b></> : girando ? "girando…" : !organizo && !sorteio ? "quando quem organiza girar, você vê aqui." : null}
      </p>
      {organizo ? <button type="button" onClick={aoGirar} disabled={girando || ocupado || !n} className={`mt-2 min-h-[54px] w-full rounded-full px-6 text-[16px] font-semibold disabled:opacity-60 ${saiu ? "bg-(--bloco)" : "bg-bordo text-creme"}`}>{girando || ocupado ? "girando…" : saiu ? "girar de novo" : "girar a roleta"}</button> : null}
    </div>
  );
}
