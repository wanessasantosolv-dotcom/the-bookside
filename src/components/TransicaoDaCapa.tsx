"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PrefetchKind } from "next/dist/client/components/router-reducer/router-reducer-types";

/** O dedo encostou no link: a tela já começa a vir, e quando ele solta ela abre sem passar pelo vazio. */
export function AdiantarTelas() {
  const router = useRouter();
  const tela = usePathname();
  // chegou: some a linha de "abrindo"
  useEffect(() => { delete document.documentElement.dataset.abrindo; }, [tela]);
  useEffect(() => {
    // a tela atual fica no lugar até a próxima estar pronta; se passar de 1/4 de segundo, uma linha no topo avisa
    let espera: ReturnType<typeof setTimeout> | undefined, desiste: ReturnType<typeof setTimeout> | undefined;
    function aoTocar(e: MouseEvent) {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || !e.defaultPrevented || link.origin !== location.origin || link.pathname === location.pathname) return;
      const de = location.pathname;
      clearTimeout(espera); clearTimeout(desiste);
      espera = setTimeout(() => { if (location.pathname === de && !document.querySelector('[role="dialog"]')) document.documentElement.dataset.abrindo = ""; }, 250);
      desiste = setTimeout(() => { delete document.documentElement.dataset.abrindo; }, 12_000);
    }
    window.addEventListener("click", aoTocar);
    return () => { clearTimeout(espera); clearTimeout(desiste); window.removeEventListener("click", aoTocar); };
  }, []);
  // com o app parado, deixa pronta a página de livro: o primeiro toque não espera baixar nada
  const adiantou = useRef(false);
  useEffect(() => {
    if (adiantou.current) return;
    const poupar = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (poupar) return;
    const t = setTimeout(() => {
      const livro = document.querySelector<HTMLAnchorElement>('a[href^="/livro/"]');
      if (!livro || !/^\/livro\/[^/]+$/.test(livro.pathname)) return;
      adiantou.current = true;
      router.prefetch(livro.pathname, { kind: PrefetchKind.FULL });
    }, 2500);
    return () => clearTimeout(t);
  }, [router, tela]);
  useEffect(() => {
    const feitas = new Set<string>();
    function aoEncostar(e: PointerEvent) {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.origin !== location.origin || link.target === "_blank" || link.pathname.startsWith("/api/") || link.hasAttribute("download")) return;
      const destino = link.pathname + link.search;
      if (feitas.has(destino) || link.pathname === location.pathname) return;
      feitas.add(destino);
      setTimeout(() => feitas.delete(destino), 240_000);
      router.prefetch(destino, { kind: PrefetchKind.FULL });
    }
    window.addEventListener("pointerdown", aoEncostar, { capture: true, passive: true });
    return () => window.removeEventListener("pointerdown", aoEncostar, { capture: true });
  }, [router]);
  return null;
}

/**
 * Tocou num livro: a capa sai da estante e pousa no lugar dela na página do livro.
 * Quem navega é o próprio link. Quando a página chega, uma cópia da capa parte de onde o dedo tocou;
 * nada espera por ela, e com menos movimento a página só abre.
 */
export function TransicaoDaCapa() {
  useEffect(() => {
    let parar = () => {};
    function aoTocar(e: MouseEvent) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.origin !== location.origin || !/^\/livro\/[^/]+$/.test(link.pathname) || link.pathname === location.pathname) return;
      // o link do app já cuidou do toque; se foi "segurar a capa", quem abriu foi o menu
      if (!e.defaultPrevented || document.querySelector('[role="dialog"]')) return;
      const origem = link.querySelector<HTMLElement>("[data-capa]");
      if (!origem) return;
      const de = origem.getBoundingClientRect();
      if (de.width < 20 || de.bottom < 0 || de.top > innerHeight) return;
      const copia = origem.cloneNode(true) as HTMLElement;
      const destino = link.pathname;
      parar();
      const olho = new MutationObserver(() => {
        if (location.pathname !== destino) return;
        const nova = document.querySelector<HTMLElement>("[data-capa-principal] [data-capa]");
        if (nova) { parar(); pousar(copia, de, nova); }
      });
      const limite = setTimeout(() => parar(), 4000);
      parar = () => { olho.disconnect(); clearTimeout(limite); parar = () => {}; };
      olho.observe(document.body, { childList: true, subtree: true });
    }

    function pousar(copia: HTMLElement, de: DOMRect, nova: HTMLElement) {
      const raiz = document.documentElement;
      raiz.dataset.viajando = "";
      const ate = nova.getBoundingClientRect();
      if (!ate.width || ate.top > innerHeight) { delete raiz.dataset.viajando; return; }
      const voo = document.createElement("div");
      voo.setAttribute("aria-hidden", "true");
      // já no tamanho final: só transform anima, que o celular faz sem esforço
      voo.style.cssText = `position:fixed;z-index:60;left:${ate.left}px;top:${ate.top}px;width:${ate.width}px;height:${ate.height}px;transform-origin:0 0;pointer-events:none;will-change:transform`;
      Object.assign(copia.style, { position: "absolute", inset: "0", width: "100%", height: "100%", maxWidth: "none", margin: "0" });
      voo.appendChild(copia);
      document.body.appendChild(voo);
      nova.style.visibility = "hidden";
      const fim = () => { nova.style.visibility = ""; voo.remove(); delete raiz.dataset.viajando; };
      const anima = voo.animate(
        [{ transform: `translate(${de.left - ate.left}px, ${de.top - ate.top}px) scale(${de.width / ate.width}, ${de.height / ate.height})` }, { transform: "none" }],
        { duration: 440, easing: "cubic-bezier(.22,.9,.25,1)", fill: "both" },
      );
      anima.onfinish = () => {
        nova.style.visibility = "";
        voo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "both" }).onfinish = fim;
      };
      anima.oncancel = fim;
    }

    // depois dos cliques do React
    window.addEventListener("click", aoTocar);
    return () => { parar(); window.removeEventListener("click", aoTocar); };
  }, []);
  return null;
}
