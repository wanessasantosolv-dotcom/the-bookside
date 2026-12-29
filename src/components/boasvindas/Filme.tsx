"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import css from "./BoasVindas.module.css";
import { imagemDaTela, telasDoFilme, type Entrada, type Quadro } from "./filmes";

const LARGURA = 390;
const ALTURA = 640;
/** o cartão da indicação, para ele sair voando sozinho: x, y, largura, altura */
const CARTAO = [20, 232, 338, 226];
const SUAVE = "cubic-bezier(.3,.1,.2,1)";
const PONTAS = "12,.5 14.73,6.32 20.99,4.83 18.14,10.6 23.21,14.56 16.93,15.93 16.99,22.36 12,18.3 7.01,22.36 7.07,15.93 .79,14.56 5.86,10.6 3.01,4.83 9.27,6.32";

/** um celular com o app sendo usado, como um vídeo que se repete. Quem prefere menos movimento vê a última tela parada */
export function Filme({ filme, descricao }: { filme: Quadro[]; descricao: string }) {
  const espaco = useRef<HTMLDivElement>(null);
  const celular = useRef<HTMLDivElement>(null);
  const dedo = useRef<HTMLSpanElement>(null);
  const [k, setK] = useState(0);
  const telas = useMemo(() => telasDoFilme(filme), [filme]);

  useLayoutEffect(() => {
    const el = espaco.current;
    if (!el) return;
    const medir = () => setK(Math.max(0.2, Math.min((el.clientWidth - 14) / LARGURA, (el.clientHeight - 14) / ALTURA, 1.05)));
    medir();
    const olho = new ResizeObserver(medir);
    olho.observe(el);
    return () => olho.disconnect();
  }, []);

  useEffect(() => {
    const caixa = celular.current, ponta = dedo.current;
    if (!caixa || !ponta || !k) return;
    let vivo = true;
    const relogios = new Set<ReturnType<typeof setTimeout>>();
    const espera = (ms: number) => new Promise<boolean>((ok) => { const r = setTimeout(() => { relogios.delete(r); ok(vivo); }, ms); relogios.add(r); });
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const imagem = (tela: string) => caixa.querySelector<HTMLImageElement>(`[data-quadro="${tela}"]`)!;
    caixa.querySelectorAll<HTMLImageElement>("[data-quadro]").forEach((g) => { g.style.visibility = "hidden"; });
    const d = 46 * k + 8;
    let z = 1;
    let naTela: HTMLImageElement | null = null;

    const poeDedo = (x: number, y: number) => { ponta.style.left = `${x * k - d / 2}px`; ponta.style.top = `${y * k - d / 2}px`; };
    const limparFesta = () => caixa.querySelectorAll("[data-papel]").forEach((e) => { e.animate([{ opacity: 1 }, { opacity: 0 }], 250).onfinish = () => e.remove(); });
    function festa() {
      for (let i = 0; i < 22; i++) {
        const e = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        e.setAttribute("viewBox", "0 0 24 24");
        e.setAttribute("data-papel", "");
        e.setAttribute("class", css.papel);
        e.setAttribute("fill", ["#75132c", "#e0a63a", "#ecaabb"][i % 3]);
        const p = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        p.setAttribute("points", PONTAS);
        e.append(p);
        e.style.cssText = `left:${(i * 43) % 97}%;width:${(9 + ((i * 7) % 13)) * k + 2}px;--q:${(150 + ((i * 53) % 430)) * k}px;animation-duration:${2.4 + (i % 5) * 0.3}s;animation-delay:${0.15 + i * 0.06}s`;
        e.addEventListener("animationend", () => e.remove());
        caixa!.append(e);
      }
    }
    function entrar(tela: string, modo: Entrada) {
      const nova = imagem(tela), antes = naTela;
      nova.style.zIndex = String(++z);
      nova.style.visibility = "visible";
      naTela = nova;
      if (antes === nova) return;
      const esconder = () => { if (antes && antes !== naTela) antes.style.visibility = "hidden"; };
      const mover = (passos: Keyframe[], duration: number, easing = SUAVE) => { nova.animate(passos, { duration, easing }).onfinish = esconder; };
      if (calmo || modo === "corte") return void requestAnimationFrame(() => requestAnimationFrame(esconder));
      if (modo === "lado") {
        antes?.animate([{ transform: "none" }, { transform: "translateX(-28%)" }], { duration: 620, easing: SUAVE });
        mover([{ transform: "translateX(100%)" }, { transform: "none" }], 620);
      } else if (modo === "sobe") mover([{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0)" }], 620);
      else if ((modo === "voa" || modo === "volta") && antes) {
        const [x, y, l, a] = CARTAO, lado = modo === "voa" ? 1 : -1;
        const solto = antes.cloneNode() as HTMLImageElement;
        solto.removeAttribute("data-quadro");
        solto.setAttribute("data-solto", "");
        solto.style.cssText = `visibility:visible;z-index:${++z};clip-path:inset(${y * k}px ${(LARGURA - x - l) * k}px ${(ALTURA - y - a) * k}px ${x * k}px round ${24 * k}px)`;
        caixa!.append(solto);
        solto.animate([{ transform: "none", opacity: 1 }, { transform: `translateX(${lado * 112}%) rotate(${lado * 13}deg)`, opacity: 0.7 }], { duration: 850, easing: "cubic-bezier(.5,0,.6,1)", fill: "forwards" }).onfinish = () => solto.remove();
        esconder();
      } else mover([{ opacity: 0 }, { opacity: 1 }], modo === "festa" ? 750 : 480, "ease");
      limparFesta();
      if (modo === "festa") festa();
    }

    async function passar() {
      await Promise.all(telas.map((t) => imagem(t).decode().catch(() => {})));
      if (!vivo) return;
      if (calmo) return entrar(filme[filme.length - 1].tela, "corte");
      for (let volta = 0; vivo; volta++) for (const [i, x] of filme.entries()) {
        if (x.puxa) {
          const { telas: todas, y, de, ate } = x.puxa, total = x.tempo / 0.76, anda = (ate - de) * k;
          poeDedo(de, y);
          ponta!.animate([
            { opacity: 0, transform: `translateY(${40 * k}px)` }, { opacity: 1, transform: "none", offset: 0.12 }, { opacity: 1, transform: "scale(.8)", offset: 0.18 },
            { opacity: 1, transform: `translateX(${anda}px) scale(.8)`, offset: 0.94 }, { opacity: 0, transform: `translateX(${anda}px) scale(1.2)` },
          ], { duration: total, easing: "linear" });
          if (!(await espera(total * 0.18))) return;
          for (const t of todas) { entrar(t, "corte"); if (!(await espera(x.tempo / todas.length))) return; }
          continue;
        }
        entrar(x.tela, volta || i ? x.entrada : "corte");
        if (x.toque) {
          if (!(await espera(Math.max(250, x.tempo - 860)))) return;
          poeDedo(...x.toque);
          ponta!.animate([
            { opacity: 0, transform: `translate(${26 * k}px,${44 * k}px)` }, { opacity: 1, transform: "none", offset: 0.5 }, { opacity: 1, transform: "scale(.68)", offset: 0.66 },
            { opacity: 1, transform: "scale(1.08)", offset: 0.8 }, { opacity: 0, transform: "scale(1.35)" },
          ], { duration: 1150, easing: "ease-in-out" });
          if (!(await espera(860))) return;
        } else if (x.desliza) {
          if (!(await espera(x.tempo - 900))) return;
          poeDedo(250, 330);
          ponta!.animate([
            { opacity: 0, transform: "none" }, { opacity: 1, transform: "scale(.8)", offset: 0.35 },
            { opacity: 1, transform: `translateX(${-150 * k}px) scale(.8)`, offset: 0.85 }, { opacity: 0, transform: `translateX(${-190 * k}px)` },
          ], { duration: 950, easing: "ease-in-out" });
          if (!(await espera(560))) return;
        } else if (!(await espera(x.tempo))) return;
      }
    }
    void passar();
    return () => {
      vivo = false;
      relogios.forEach(clearTimeout);
      caixa.querySelectorAll("[data-papel],[data-solto]").forEach((e) => e.remove());
    };
  }, [filme, k, telas]);

  return (
    <div ref={espaco} className={css.espaco}>
      <div ref={celular} role="img" aria-label={descricao} className={css.celular} style={{ width: LARGURA * k, height: ALTURA * k, borderRadius: 30 * k + 4, opacity: k ? undefined : 0 }}>
        {telas.map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={t} data-quadro={t} src={imagemDaTela(t)} alt="" draggable={false} />
        ))}
        <span ref={dedo} aria-hidden className={css.dedo} style={{ width: 46 * k + 8, height: 46 * k + 8 }} />
      </div>
    </div>
  );
}
