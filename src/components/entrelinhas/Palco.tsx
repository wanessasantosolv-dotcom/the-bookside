"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import css from "@/components/entrelinhas/carta.module.css";
import { ArteCarta, VersoCarta } from "@/components/entrelinhas/Carta";
import { Estante } from "@/components/entrelinhas/Estante";
import { nomeDaCarta, type CartaId, type Forma } from "@/lib/entrelinhas";

type Fase = "puxar" | "subindo" | "aberta";
export const movimentoReduzido = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export function vibrar(v: number | number[]) {
  try {
    navigator.vibrate?.(v);
  } catch {
    /* nem todo aparelho vibra */
  }
}
const ate100 = (v: number) => Math.max(0, Math.min(100, v));

/**
 * O palco da carta. Com `respostas` e `puxar`, ela começa escondida atrás dos
 * livros e a pessoa puxa (ou toca); depois, a luz segue o dedo e, nos aparelhos
 * que liberam o sensor sem pedir licença, a inclinação.
 */
export function Palco({ carta, forma, puxar, respostas, aoSubir, aoAbrir }: { carta: CartaId; forma?: Forma | null; puxar: boolean; respostas?: Record<string, string>; aoSubir?: () => void; aoAbrir?: () => void }) {
  const palco = useRef<HTMLDivElement>(null);
  const [fase, setFase] = useState<Fase>(puxar ? "puxar" : "aberta");
  const [solta, setSolta] = useState(true);
  const [anima] = useState(puxar);
  const [largura] = useState(() => (typeof window === "undefined" ? 250 : Math.round(Math.max(170, Math.min(290, innerWidth * 0.72, (innerHeight - 230) / 1.5)))));
  const alto = Math.max(largura * 1.5, 320);
  const inicio = alto - 262;
  const arraste = useRef<{ y: number; dy: number } | null>(null);
  const subiu = useRef(false);
  const toque = useRef(0);
  const prazos = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => prazos.current.forEach(clearTimeout), []);

  const descer = (dy: number) => palco.current?.style.setProperty("--dy", `${dy}px`);
  const luz = (x: number, y: number) => {
    palco.current?.style.setProperty("--x", x.toFixed(1));
    palco.current?.style.setProperty("--y", y.toFixed(1));
  };

  function abrir() {
    if (subiu.current) return;
    subiu.current = true;
    arraste.current = null;
    vibrar([12, 40, 24]);
    setSolta(true);
    setFase("subindo");
    descer(0);
    aoSubir?.();
    const r = movimentoReduzido();
    prazos.current.push(setTimeout(() => setFase("aberta"), r ? 0 : 620), setTimeout(() => aoAbrir?.(), r ? 60 : 1500));
  }

  function iluminar(e: PointerEvent) {
    const r = e.currentTarget.getBoundingClientRect();
    toque.current = performance.now();
    luz(ate100(((e.clientX - r.left) / r.width) * 100), ate100(((e.clientY - r.top) / r.height) * 100));
  }

  // aberta e sem ninguém mexendo: a luz passeia devagar (ou segue a inclinação do celular)
  useEffect(() => {
    if (fase !== "aberta" || movimentoReduzido()) return;
    let quadro = 0;
    let base: number | null = null;
    let sensor = 0;
    const passo = (t: number) => {
      if (t - toque.current > 1500 && t - sensor > 1500) luz(50 + 34 * Math.sin(t / 1400), 42 + 26 * Math.cos(t / 1900));
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    const inclinar = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      base ??= e.beta;
      sensor = performance.now();
      if (sensor - toque.current > 600) luz(ate100(50 + e.gamma * 1.8), ate100(45 + (e.beta - base) * 1.8));
    };
    window.addEventListener("deviceorientation", inclinar);
    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener("deviceorientation", inclinar);
    };
  }, [fase]);

  const eventos = {
    onPointerDown: (e: PointerEvent) => {
      if (fase === "aberta") return iluminar(e);
      if (fase !== "puxar") return;
      arraste.current = { y: e.clientY, dy: inicio };
      setSolta(false);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => {
      if (fase === "aberta") return iluminar(e);
      if (!arraste.current) return;
      const dy = Math.max(0, Math.min(inicio + 14, inicio + e.clientY - arraste.current.y));
      descer(dy);
      if (inicio - dy > Math.min(120, inicio * 0.8)) abrir();
    },
    onPointerUp: () => {
      if (!arraste.current) return;
      arraste.current = null;
      setSolta(true);
      descer(inicio);
    },
  };

  const gira = (
    <span className={css.gira}>
      <span className={css.lado}>
        <VersoCarta largura={largura} />
      </span>
      <span className={`${css.lado} ${css.virado}`}>
        <span className={css.inclina}>
          <ArteCarta carta={carta} forma={forma} largura={largura} decorativa={fase !== "aberta"} />
        </span>
      </span>
    </span>
  );

  return (
    <div
      ref={palco}
      data-fase={fase}
      data-solta={solta ? "sim" : "nao"}
      data-anima={anima ? "sim" : "nao"}
      className={`${css.palco} w-full max-w-[360px]`}
      style={{ "--w": `${largura}px`, "--alto": `${alto}px`, ...(puxar ? { "--dy": `${fase === "puxar" ? inicio : 0}px` } : {}) } as CSSProperties}
    >
      {/* o mesmo elemento antes e depois, para a carta não ser remontada no meio da virada */}
      <div
        {...eventos}
        onPointerCancel={eventos.onPointerUp}
        className={css.puxa}
        {...(fase === "puxar"
          ? {
              role: "button",
              tabIndex: 0,
              "aria-label": "Puxar a carta",
              onClick: abrir,
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  abrir();
                }
              },
            }
          : { title: fase === "aberta" ? nomeDaCarta(carta, forma) : undefined })}
      >
        {gira}
      </div>
      {puxar && respostas ? <Estante respostas={respostas} className={css.naFrente} /> : null}
    </div>
  );
}
