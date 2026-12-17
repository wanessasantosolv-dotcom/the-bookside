"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import carta from "@/components/entrelinhas/carta.module.css";
import css from "@/components/entrelinhas/jogo.module.css";
import { ArteCarta, VersoCarta } from "@/components/entrelinhas/Carta";
import { DESENHOS, estrela } from "@/components/entrelinhas/desenhos";
import type { CartaId, Forma } from "@/lib/entrelinhas";

export type FaseBaralho = "embaralhando" | "pronta" | "aberta";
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
 * A carta no baralho. Com `revelar`, as oito cartas se embaralham e a do topo
 * espera ser virada: girando com o dedo para o lado (passando da metade, ela
 * termina sozinha) ou com um toque. Aberta, a luz segue o dedo e, nos
 * aparelhos que liberam o sensor sem pedir, a inclinação.
 */
export function Baralho({ carta: k, forma, revelar, aoMudar }: { carta: CartaId; forma?: Forma | null; revelar: boolean; aoMudar?: (f: FaseBaralho) => void }) {
  const mesa = useRef<HTMLDivElement>(null);
  const gira = useRef<HTMLSpanElement>(null);
  const leque = useRef<(HTMLDivElement | null)[]>([]);
  const [fase, setFaseLocal] = useState<FaseBaralho>(revelar ? (movimentoReduzido() ? "pronta" : "embaralhando") : "aberta");
  const [lado, setLado] = useState<"dir" | "esq">("dir");
  const [faiscas, setFaiscas] = useState(false);
  const [largura] = useState(() => (typeof window === "undefined" ? 240 : Math.round(Math.max(170, Math.min(270, innerWidth * 0.68, (innerHeight - 250) / 1.72)))));
  const arraste = useRef<{ x: number; mexeu: boolean } | null>(null);
  const toque = useRef(0);
  const prazos = useRef<ReturnType<typeof setTimeout>[]>([]);
  const faseRef = useRef(fase);
  const setFase = (f: FaseBaralho) => {
    faseRef.current = f;
    setFaseLocal(f);
    aoMudar?.(f);
  };
  useEffect(() => () => prazos.current.forEach(clearTimeout), []);
  // No modo de movimento reduzido a carta nasce pronta, sem embaralhar.
  useEffect(() => {
    if (faseRef.current === "pronta") aoMudar?.("pronta");
    // apenas a montagem, para sincronizar o título da revelação
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const luz = (x: number, y: number) => {
    mesa.current?.style.setProperty("--x", x.toFixed(1));
    mesa.current?.style.setProperty("--y", y.toFixed(1));
  };

  // embaralhar: abre em leque, corta e junta
  useEffect(() => {
    if (fase !== "embaralhando") return;
    const animacoes = leque.current.filter((d): d is HTMLDivElement => !!d).map((d, n) => {
      const a = (n - 3.5) * 8.8;
      const x = (n - 3.5) * 9.8;
      return d.animate(
        [
          { transform: "none" },
          { transform: `translateX(${x}px) rotate(${a}deg)`, offset: 0.3 },
          { transform: `translateX(${x}px) rotate(${a}deg)`, offset: 0.45 },
          { transform: `translateX(${n % 2 ? 44 : -44}px) rotate(${n % 2 ? 7 : -7}deg)`, offset: 0.62 },
          { transform: "none", offset: 0.78 },
          { transform: `translateY(${-n * 1.5}px) scale(1.515)` },
        ],
        { duration: 1900, easing: "cubic-bezier(.45,.05,.3,1)", delay: n * 25, fill: "forwards" },
      );
    });
    let vivo = true;
    Promise.all(animacoes.map((a) => a.finished))
      .catch(() => {})
      .then(() => vivo && setFase("pronta"));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase]);

  function abrir(angulo = 0) {
    if (faseRef.current !== "pronta") return;
    arraste.current = null;
    vibrar([12, 40, 24]);
    const l = angulo < 0 ? -1 : 1;
    setLado(l < 0 ? "esq" : "dir");
    const g = gira.current;
    if (g && !movimentoReduzido()) {
      g.style.transition = "none";
      g.style.transform = "";
      const meio = angulo ? 150 : 400;
      const quase = angulo ? 172 : 532;
      const fim = angulo ? 180 : 540;
      g.animate(
        [
          { transform: `translateY(${-Math.abs(angulo) * 0.25}px) rotateY(${angulo}deg) scale(1)` },
          { transform: `translateY(-40px) rotateY(${l * meio}deg) scale(1.1)`, offset: 0.5 },
          { transform: `translateY(4px) rotateY(${l * quase}deg) scale(.98)`, offset: 0.82 },
          { transform: `translateY(0) rotateY(${l * fim}deg) scale(1)` },
        ],
        { duration: angulo ? 900 : 1200, easing: "cubic-bezier(.3,.7,.3,1)" },
      );
      prazos.current.push(setTimeout(() => setFaiscas(true), 780), setTimeout(() => setFaiscas(false), 2300));
    }
    setFase("aberta");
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

  function iluminar(e: PointerEvent) {
    const r = e.currentTarget.getBoundingClientRect();
    toque.current = performance.now();
    luz(ate100(((e.clientX - r.left) / r.width) * 100), ate100(((e.clientY - r.top) / r.height) * 100));
  }

  const eventos = {
    onPointerDown: (e: PointerEvent) => {
      if (fase === "aberta") return iluminar(e);
      if (fase !== "pronta") return;
      arraste.current = { x: e.clientX, mexeu: false };
      if (gira.current) gira.current.style.transition = "none";
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => {
      if (fase === "aberta") return iluminar(e);
      const a = arraste.current;
      if (!a || !gira.current) return;
      const dx = e.clientX - a.x;
      if (Math.abs(dx) > 6) a.mexeu = true;
      const ang = Math.max(-100, Math.min(100, dx * 0.75));
      gira.current.style.transform = `rotateY(${ang}deg) translateY(${-Math.abs(ang) * 0.25}px)`;
      if (Math.abs(ang) >= 80) abrir(ang);
    },
    onPointerUp: () => {
      const a = arraste.current;
      if (!a) return;
      arraste.current = null;
      if (!a.mexeu) return abrir(0);
      if (gira.current) {
        gira.current.style.transition = "transform .5s cubic-bezier(.3,1.5,.5,1)";
        gira.current.style.transform = "";
      }
    },
  };

  return (
    <div
      ref={mesa}
      data-fase={fase}
      data-lado={lado}
      data-espia={arraste.current ? "nao" : "sim"}
      className={`${css.mesa} w-full max-w-[360px]`}
      style={{ "--w": `${largura}px` } as CSSProperties}
    >
      <i className={css.raios} style={{ "--cor": DESENHOS[k].g } as CSSProperties} />
      {[3, 2, 1].map((n) => (
        <div key={n} className={css.monte} style={{ transform: `translate(${n * 5}px,${n * 5}px) rotate(${n * 2.5}deg)`, visibility: fase === "embaralhando" ? "hidden" : undefined }}>
          <VersoCarta largura={largura} />
        </div>
      ))}
      {fase === "embaralhando"
        ? [...Array(8)].map((_, n) => (
            <div key={n} ref={(d) => void (leque.current[n] = d)} className={css.leque}>
              <VersoCarta largura={Math.round(largura * 0.66)} />
            </div>
          ))
        : null}
      <div
        {...eventos}
        onPointerCancel={eventos.onPointerUp}
        className={css.topo}
        style={{ visibility: fase === "embaralhando" ? "hidden" : undefined }}
        {...(fase === "pronta"
          ? {
              role: "button",
              tabIndex: 0,
              "aria-label": "Virar a carta",
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  abrir(0);
                }
              },
            }
          : {})}
      >
        <span ref={gira} className={css.gira}>
          <span className={css.lado}>
            <VersoCarta largura={largura} />
          </span>
          <span className={`${css.lado} ${css.virado}`}>
            <span className={carta.inclina}>
              <ArteCarta carta={k} forma={forma} largura={largura} decorativa={fase !== "aberta"} />
              {fase === "aberta" && revelar ? <i className={css.reflexo} /> : null}
            </span>
          </span>
        </span>
      </div>
      {faiscas
        ? [...Array(18)].map((_, n) => {
            const a = (n / 18) * Math.PI * 2;
            const d = 150 + ((n * 37) % 90);
            return (
              <svg
                key={n}
                aria-hidden
                viewBox="0 0 24 24"
                className={css.faisca}
                style={{ "--dx": `${Math.cos(a) * d}px`, "--dy": `${Math.sin(a) * d}px`, "--e": 0.5 + ((n * 13) % 9) / 10 } as CSSProperties}
                dangerouslySetInnerHTML={{ __html: `<g fill="${n % 3 ? DESENHOS[k].g : "#f1dfa0"}">${estrela(12, 12, 12)}</g>` }}
              />
            );
          })
        : null}
    </div>
  );
}
