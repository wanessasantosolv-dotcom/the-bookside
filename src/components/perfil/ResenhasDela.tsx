"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { ComSpoiler } from "@/components/marginalia/ComSpoiler";
import { estrelas } from "@/lib/estantes";
import type { LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** o texto abre ali mesmo quando passa de seis linhas */
function Texto({ texto }: { texto: string }) {
  const [aberto, setAberto] = useState(false);
  const [longo, setLongo] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !aberto) setLongo(el.scrollHeight > el.clientHeight + 4);
  }, [texto, aberto]);
  return (
    <>
      <p ref={ref} className={`text-[15px] leading-[1.6] break-words whitespace-pre-line ${aberto ? "" : "line-clamp-6"}`}>{texto.trim()}</p>
      {longo ? (
        <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className="min-h-11 text-[13px] font-semibold text-[var(--acc)]">
          {aberto ? "recolher" : "continuar lendo"}
        </button>
      ) : null}
    </>
  );
}

/** as resenhas no perfil de outra pessoa: a fixada primeiro, depois as mais recentes */
export function ResenhasDela({ livros, fixada }: { livros: LivroSalvo[]; fixada?: string | null }) {
  const lista = livros
    .filter((l) => l.resenha?.trim())
    .sort((a, b) => Number(b.id === fixada) - Number(a.id === fixada) || (b.lidoEm ?? "").localeCompare(a.lidoEm ?? ""));
  if (!lista.length) return <p className="text-[15px] text-[var(--suave)]">este leitor ainda não publicou resenhas.</p>;
  return (
    <ul className="max-w-[680px] space-y-8">
      {lista.map((l) => (
        <li key={l.id}>
          <article>
            <div className="flex items-center gap-3.5">
              <Link href={`/livro/${l.id}`} tabIndex={-1} aria-hidden className="w-[52px] flex-none">
                <CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" />
              </Link>
              <div className="min-w-0">
                <h2 className="!text-[17px] !leading-tight !font-medium break-words"><Link href={`/livro/${l.id}`} className="hover:text-[var(--acc)]">{tituloLimpo(l.titulo)}</Link></h2>
                <p className="mt-0.5 text-[13px] text-[var(--suave)]">{l.autor}</p>
                {l.nota ? <p className="mt-0.5 text-[14px] text-[var(--acc)]" aria-label={`nota ${l.nota}`}>{estrelas(l.nota)}</p> : null}
              </div>
            </div>
            <div className="mt-3"><ComSpoiler spoiler={l.resenhaSpoiler}><Texto texto={l.resenha!} /></ComSpoiler></div>
          </article>
        </li>
      ))}
    </ul>
  );
}
