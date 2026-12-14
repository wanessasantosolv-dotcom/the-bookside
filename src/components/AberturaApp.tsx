"use client";

import { useEffect, useState } from "react";
import { useHidratado } from "@/components/PerfilHidratacao";
import { useNuvem } from "@/lib/nuvem";
import css from "./AberturaApp.module.css";

const MINIMO = 700;
const MAXIMO = 2800;
const SAIDA = 240;

/** Uma vez por abertura do documento. O layout raiz permanece montado na navegação interna. */
export function AberturaApp() {
  const hidratado = useHidratado();
  const estado = useNuvem(s => s.estado);
  const [esperaMinima, setEsperaMinima] = useState(false);
  const [limite, setLimite] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [terminou, setTerminou] = useState(false);
  useEffect(() => {
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minimo = window.setTimeout(() => setEsperaMinima(true), reduzido ? 0 : MINIMO);
    const maximo = window.setTimeout(() => setLimite(true), MAXIMO);
    return () => { window.clearTimeout(minimo); window.clearTimeout(maximo); };
  }, []);
  useEffect(() => {
    if (limite || (esperaMinima && hidratado && estado !== "carregando")) setSaindo(true);
  }, [limite, esperaMinima, hidratado, estado]);
  useEffect(() => {
    if (!saindo) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setTerminou(true), reduzido ? 0 : SAIDA);
    return () => window.clearTimeout(timer);
  }, [saindo]);

  if (terminou) return null;
  return (
    <div data-abertura-app role="status" aria-live="polite" className={`${css.tela} ${saindo ? css.saindo : ""}`}>
      <div className={css.conteudo}>
        <div aria-hidden className={css.cena}>
          <span className={css.estrela}/>
          <span className={css.livro}>
            <span className={css.capa}/>
            <span className={css.esquerda}><i/><i/><i/></span>
            <span className={css.direita}><i/><i/><i/></span>
            <span className={css.folha}><i/><i/></span>
            <span className={css.marcador}/>
          </span>
          <span className={css.brilho}/>
        </div>
        <span aria-hidden className={css.marca}/>
        <span className={css.sr}>Abrindo o Bookside…</span>
        <span aria-hidden className={css.pontos}><i/><i/><i/></span>
      </div>
    </div>
  );
}
