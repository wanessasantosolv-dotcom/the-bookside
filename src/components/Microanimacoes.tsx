"use client";

import { useEffect } from "react";

/** botões de carinho: curtir, amei, favoritar, guardar, apoiar, votar, reagir */
const CARINHO = /curt|amei|favorit|gostei|apoi|reag|guard|salv|vot/i;

/**
 * Microanimações do app inteiro, sem mexer em cada tela:
 * quando um botão de ligar/desligar (aria-pressed) acaba de ser ligado pelo toque,
 * o ícone dá um pulinho; nos botões de carinho, solta também uns pontinhos em volta.
 */
export function Microanimacoes() {
  useEffect(() => {
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");

    function estalar(botao: HTMLElement) {
      const alvo = (botao.querySelector("svg, img, [data-emoji]") as HTMLElement | null) ?? botao;
      alvo.classList.remove("estalo");
      void alvo.offsetWidth; // recomeça a animação
      alvo.classList.add("estalo");
      setTimeout(() => alvo.classList.remove("estalo"), 600);
      const rotulo = botao.getAttribute("aria-label") ?? botao.textContent ?? "";
      if (!CARINHO.test(rotulo)) return;
      navigator.vibrate?.(12); // toque leve (Android; o iPhone não deixa sites vibrarem)
      if (alvo === botao) return;
      const r = alvo.getBoundingClientRect();
      const cor = getComputedStyle(alvo).color;
      const chuva = document.createElement("span");
      chuva.className = "estalo-pontos";
      chuva.setAttribute("aria-hidden", "true");
      chuva.style.left = `${r.left + r.width / 2}px`;
      chuva.style.top = `${r.top + r.height / 2}px`;
      chuva.style.color = cor;
      for (let i = 0; i < 7; i++) {
        const p = document.createElement("i");
        const ang = (i / 7) * Math.PI * 2 - Math.PI / 2;
        const dist = Math.max(r.width, 18) * 0.95;
        p.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
        p.style.setProperty("--dy", `${Math.sin(ang) * dist}px`);
        chuva.appendChild(p);
      }
      document.body.appendChild(chuva);
      setTimeout(() => chuva.remove(), 650);
    }

    function aoTocar(e: MouseEvent) {
      if (quieto.matches) return;
      const botao = (e.target as Element | null)?.closest?.("button[aria-pressed], [role='button'][aria-pressed]") as HTMLElement | null;
      if (!botao || botao.getAttribute("aria-pressed") === "true") return;
      // espera a tela responder ao toque e confere se ligou mesmo
      let vezes = 0;
      const conferir = () => {
        if (!botao.isConnected) return;
        if (botao.getAttribute("aria-pressed") === "true") return estalar(botao);
        if (++vezes < 8) setTimeout(conferir, 60);
      };
      requestAnimationFrame(() => requestAnimationFrame(conferir));
    }

    document.addEventListener("click", aoTocar, true);
    return () => document.removeEventListener("click", aoTocar, true);
  }, []);
  return null;
}
