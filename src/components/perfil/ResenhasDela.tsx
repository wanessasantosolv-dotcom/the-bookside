"use client";

import { useEffect, useRef, useState } from "react";
import { FaixaDoLivro } from "@/components/comunidade/Publicacao";
import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import type { LivroSalvo } from "@/lib/perfil-store";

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
      <p ref={ref} className={`text-[15px] leading-normal break-words whitespace-pre-line ${aberto ? "" : "line-clamp-6"}`}>{texto.trim()}</p>
      {longo ? (
        <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className="min-h-11 text-[13px] font-semibold text-[var(--acc)]">
          {aberto ? "recolher" : "continuar lendo"}
        </button>
      ) : null}
    </>
  );
}

/** as resenhas no perfil de outra pessoa: a fixada primeiro, depois as mais recentes */
export function ResenhasDela({ dono, livros, fixada }: { dono?: string; livros: LivroSalvo[]; fixada?: string | null }) {
  const lista = livros
    .filter((l) => l.resenha?.trim())
    .sort((a, b) => Number(b.id === fixada) - Number(a.id === fixada) || (b.lidoEm ?? "").localeCompare(a.lidoEm ?? ""));
  if (!lista.length) return <p className="text-[15px] text-[var(--suave)]">este leitor ainda não publicou resenhas.</p>;
  return (
    <ul className="max-w-[680px] space-y-8">
      {lista.map((l) => (
        <li key={l.id}>
          <article>
            <FaixaDoLivro a={{ tipo: "avaliou", livro: { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa }, nota: l.nota ?? null, texto: null }} />
            <div className="mt-3"><ResenhaProtegida avisar autor={dono} livro={l} marcada={l.resenhaSpoiler} texto={l.resenha}><Texto texto={l.resenha!} /></ResenhaProtegida></div>
          </article>
        </li>
      ))}
    </ul>
  );
}
