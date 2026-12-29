"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { CapaAuto } from "@/components/CapaAuto";
import vivo from "@/components/comunidade/Comunidade.module.css";
import { usePintura } from "@/components/comunidade/cores";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import type { Celebracao } from "@/lib/celebrar";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";
import css from "./Aviso.module.css";

/** começou ou avançou: uma faixa no alto, na cor da capa, que some sozinha. Espera a janela que estiver aberta fechar. */
export function Aviso({ c, fechar }: { c: Celebracao; fechar: () => void }) {
  const salvo = usePerfil((s) => s.livros.find((l) => l.id === c.livroId));
  const livro = { id: c.livroId ?? c.titulo, titulo: c.titulo, autor: salvo?.autor ?? "", capa: salvo?.capa };
  const pintura = usePintura(livro);
  const [livre, setLivre] = useState(false);
  useEffect(() => {
    if (livre) {
      const t = setTimeout(fechar, 4200);
      return () => clearTimeout(t);
    }
    const ver = () => setLivre(!document.querySelector("[role=dialog], dialog[open]"));
    const t = setInterval(ver, 250);
    return () => clearInterval(t);
  }, [livre, fechar]);
  if (!livre) return null;
  const pct = c.tipo === "progresso" && c.percentual !== undefined ? Math.round(c.percentual) : null;
  return createPortal(
    <div className={css.lugar}>
      <button type="button" onClick={fechar} aria-label="fechar aviso" style={pintura} className={`${vivo.vivo} ${css.aviso} flex w-full items-center gap-4 rounded-3xl p-3 pr-4 text-left`}>
        <CapaAuto livro={livro} className="w-10 flex-none [&>span:last-child]:hidden" />
        <span role="status" className="min-w-0 flex-1">
          <span className="block text-[17px] leading-tight font-semibold">{c.tipo === "inicio" ? "começou!" : c.chamada}</span>
          <span className="mt-1 block truncate text-[12px]">{tituloLimpo(c.titulo)}{c.tipo === "inicio" ? ", boa leitura" : pct !== null ? ` · agora em ${pct}%` : ""}</span>
          {pct !== null ? <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-current/20"><span className={`${css.avanco} block h-full rounded-full bg-current`} style={{ width: `${pct}%`, "--de": String(Math.min(1, (c.percentualAnterior ?? 0) / Math.max(1, pct))) } as CSSProperties} /></span> : null}
        </span>
        <Estrela className={`${css.gira} size-5 flex-none`} />
      </button>
    </div>,
    document.body,
  );
}
