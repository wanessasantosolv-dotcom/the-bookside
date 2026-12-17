"use client";

import { useEffect, useState } from "react";
import { useHidratado } from "@/components/PerfilHidratacao";
import { useNuvem } from "@/lib/nuvem";
import css from "./AberturaApp.module.css";

// A estrela termina em 710 ms; evita outra espera longa depois da abertura nativa.
const MINIMO = 760;
const MAXIMO = 4200;
const LIMITE_ARTES = 700;
const SAIDA = 240;
const ARTES = ["/brand/wordmark-creme-base.png", "/brand/wordmark-creme-estrela.png"];

function prepararArte(src: string) {
  const img = new Image();
  return new Promise<void>((resolve) => {
    img.onload = () => {
      if (typeof img.decode === "function") img.decode().then(() => resolve(), () => resolve());
      else resolve();
    };
    img.onerror = () => resolve();
    img.src = src;
  });
}

/** Uma vez por abertura do documento. O layout raiz permanece montado na navegação interna. */
export function AberturaApp() {
  const hidratado = useHidratado();
  const estado = useNuvem(s => s.estado);
  const [animando, setAnimando] = useState(false);
  const [esperaMinima, setEsperaMinima] = useState(false);
  const [limite, setLimite] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [terminou, setTerminou] = useState(false);

  useEffect(() => {
    if (document.documentElement.dataset.aberturaNativa === "1") {
      setTerminou(true);
      return;
    }
    let ativo = true;
    let iniciou = false;
    let quadro1 = 0;
    let quadro2 = 0;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const maximo = window.setTimeout(() => setLimite(true), MAXIMO);

    const iniciar = () => {
      if (!ativo || iniciou) return;
      iniciou = true;
      // Dá ao navegador um quadro para pintar o estado inicial antes de animar.
      quadro1 = window.requestAnimationFrame(() => {
        quadro2 = window.requestAnimationFrame(() => {
          if (ativo) setAnimando(true);
        });
      });
    };
    const artes = window.setTimeout(iniciar, LIMITE_ARTES);
    if (reduzido) {
      setAnimando(true);
      setEsperaMinima(true);
    } else {
      void Promise.all(ARTES.map(prepararArte)).then(iniciar, iniciar);
    }
    return () => {
      ativo = false;
      window.clearTimeout(artes);
      window.clearTimeout(maximo);
      window.cancelAnimationFrame(quadro1);
      window.cancelAnimationFrame(quadro2);
    };
  }, []);

  // Só conta o tempo mínimo quando a animação foi efetivamente disparada.
  useEffect(() => {
    if (!animando) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minimo = window.setTimeout(() => setEsperaMinima(true), reduzido ? 0 : MINIMO);
    return () => window.clearTimeout(minimo);
  }, [animando]);

  useEffect(() => {
    if (limite || (esperaMinima && hidratado && estado !== "carregando")) setSaindo(true);
  }, [limite, esperaMinima, hidratado, estado]);
  useEffect(() => {
    if (!saindo) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setTerminou(true), reduzido ? 0 : SAIDA);
    return () => window.clearTimeout(timer);
  }, [saindo]);

  useEffect(() => {
    if (terminou) {
      delete document.documentElement.dataset.aberturaAtiva;
      window.dispatchEvent(new Event("bookside:abertura-fim"));
    }
  }, [terminou]);

  if (terminou) return null;
  return (
    <div data-abertura-app role="status" aria-live="polite" className={`${css.tela} ${saindo ? css.saindo : ""}`}>
      <div className={css.conteudo}>
        <span aria-hidden className={`${css.marca} ${animando ? "" : css.aguardando}`}/>
        <span className={css.sr}>Abrindo o Bookside…</span>
      </div>
    </div>
  );
}
