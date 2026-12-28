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
      if (!link || !e.defaultPrevented || link.origin !== location.origin || link.pathname === location.pathname || link.pathname.endsWith("/progresso")) return;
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

/** termina na hora as animações de entrada; desligar por CSS faria todas recomeçarem ao religar */
function concluirEntradas(dentroDe: string) {
  for (const a of document.getAnimations()) {
    const alvo = a.effect instanceof KeyframeEffect ? a.effect.target : null;
    if (!alvo?.closest(dentroDe) || a.effect?.getComputedTiming().iterations === Infinity) continue;
    a.finish();
  }
}

/** onde a pessoa estava em cada tela, para a seta de voltar devolver ao mesmo lugar */
const CHAVE_ALTURAS = "bookside-alturas";
function alturas(): Record<string, number> {
  try { return JSON.parse(sessionStorage.getItem(CHAVE_ALTURAS) ?? "{}") as Record<string, number>; } catch { return {}; }
}
function guardarAltura(tela: string, y: number) {
  try {
    const { [tela]: _antiga, ...outras } = alturas();
    void _antiga;
    sessionStorage.setItem(CHAVE_ALTURAS, JSON.stringify(Object.fromEntries([...Object.entries(outras).slice(-30), [tela, Math.round(y)]])));
  } catch { /* sem sessionStorage: volta para o topo */ }
}

/**
 * Tocou num livro: a capa sai da estante e pousa no lugar dela na página do livro.
 * Voltou pela seta: a tela anterior abre na altura em que estava e a capa faz o caminho de volta.
 * Quem navega é o próprio link. Quando a página chega, uma cópia da capa parte de onde o dedo tocou;
 * nada espera por ela, e com menos movimento a página só abre.
 */
export function TransicaoDaCapa() {
  useEffect(() => {
    let parar = () => {};
    /** espera a tela de destino aparecer; tudo acontece antes de ela ser pintada */
    function quandoChegar(destino: string, tentar: () => boolean, prazo: number) {
      parar();
      const olho = new MutationObserver(() => { if (location.pathname === destino && tentar()) parar(); });
      const limite = setTimeout(() => parar(), prazo);
      parar = () => { olho.disconnect(); clearTimeout(limite); parar = () => {}; };
      olho.observe(document.body, { childList: true, subtree: true });
    }
    const naTela = (r: DOMRect) => r.width >= 20 && r.bottom > 0 && r.top < innerHeight;

    function aoTocar(e: MouseEvent) {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.origin !== location.origin || link.pathname === location.pathname) return;
      // o link do app já cuidou do toque; se foi "segurar a capa", quem abriu foi o menu
      if (!e.defaultPrevented || document.querySelector('[role="dialog"], dialog[open]') || link.pathname.endsWith("/progresso")) return;
      const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
      guardarAltura(location.pathname + location.search, scrollY);
      const destino = link.pathname;

      if (link.hasAttribute("data-voltar")) {
        const y = alturas()[link.pathname + link.search] ?? 0;
        const grande = quieto ? null : document.querySelector<HTMLElement>("[data-capa-principal] [data-capa]");
        const de = grande?.getBoundingClientRect();
        const copia = grande && de && naTela(de) ? (grande.cloneNode(true) as HTMLElement) : null;
        const doLivro = `a[href="${CSS.escape(location.pathname)}"] [data-capa]`;
        let mexeu = false;
        const soltou = () => { mexeu = true; };
        window.addEventListener("touchmove", soltou, { once: true, passive: true });
        window.addEventListener("wheel", soltou, { once: true, passive: true });
        quandoChegar(destino, () => {
          if (mexeu) return true;
          // a tela ainda está crescendo: espera caber a altura de antes
          if (document.documentElement.scrollHeight - innerHeight < y - 4) return false;
          // quem volta já conhece a tela: ela aparece pronta, sem os itens entrarem de novo
          concluirEntradas("[data-conteudo-app]");
          if (y) window.scrollTo({ top: y, behavior: "instant" });
          if (!copia || !de) return true;
          const casa = [...document.querySelectorAll<HTMLElement>(doLivro)].find((c) => naTela(c.getBoundingClientRect()));
          if (casa) pousar(copia, de, casa);
          return true;
        }, 2500);
        return;
      }

      if (quieto || !/^\/livro\/[^/]+$/.test(destino)) return parar();
      const origem = link.querySelector<HTMLElement>("[data-capa]");
      if (!origem) return parar();
      const de = origem.getBoundingClientRect();
      if (!naTela(de)) return parar();
      const copia = origem.cloneNode(true) as HTMLElement;
      quandoChegar(destino, () => {
        const nova = document.querySelector<HTMLElement>("[data-capa-principal] [data-capa]");
        if (nova) pousar(copia, de, nova);
        return !!nova;
      }, 4000);
    }

    function pousar(copia: HTMLElement, de: DOMRect, nova: HTMLElement) {
      concluirEntradas(".animate-subir");
      const ate = nova.getBoundingClientRect();
      if (!ate.width || ate.top > innerHeight) return;
      const voo = document.createElement("div");
      voo.setAttribute("aria-hidden", "true");
      // já no tamanho final: só transform anima, que o celular faz sem esforço
      voo.style.cssText = `position:fixed;z-index:60;left:${ate.left}px;top:${ate.top}px;width:${ate.width}px;height:${ate.height}px;transform-origin:0 0;pointer-events:none;will-change:transform`;
      Object.assign(copia.style, { position: "absolute", inset: "0", width: "100%", height: "100%", maxWidth: "none", margin: "0" });
      voo.appendChild(copia);
      document.body.appendChild(voo);
      nova.style.visibility = "hidden";
      const fim = () => { nova.style.visibility = ""; voo.remove(); };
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
