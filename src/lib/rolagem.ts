"use client";

import { useEffect, useState } from "react";

/** menos que isso é tremor do dedo, não mudança de direção */
const FOLGA = 10;

/**
 * O topo some quando a pessoa desce e volta assim que ela sobe um pouco, em qualquer altura da página.
 * Perto do começo (até `perto` px) ele está sempre visível.
 */
export function useTopoAoSubir(perto = 160) {
  const [visivel, setVisivel] = useState(true);
  useEffect(() => {
    let ultimo = Math.max(0, window.scrollY);
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      // no Safari a página passa do começo e do fim e volta: isso não conta como subir ou descer
      const fim = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.min(Math.max(0, window.scrollY), Math.max(0, fim));
      if (y <= perto) { ultimo = y; setVisivel(true); return; }
      if (Math.abs(y - ultimo) < FOLGA) return;
      setVisivel(y < ultimo);
      ultimo = y;
    };
    const rolou = () => { quadro ||= requestAnimationFrame(medir); };
    window.addEventListener("scroll", rolou, { passive: true });
    return () => { window.removeEventListener("scroll", rolou); cancelAnimationFrame(quadro); };
  }, [perto]);
  return visivel;
}
