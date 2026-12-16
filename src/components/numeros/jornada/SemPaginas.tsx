"use client";

import { useState } from "react";
import { paginasDoLivro } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "./Pecas";

/** os livros lidos que ainda não têm número de páginas: é só preencher para entrarem na soma */
export function SemPaginas({ lidos }: { lidos: LivroSalvo[] }) {
  const [aberto, setAberto] = useState(false);
  const [valores, setValores] = useState<Record<string, string>>({});
  const faltam = lidos.filter((l) => !paginasDoLivro(l));
  if (!faltam.length) return null;

  function guardar(l: LivroSalvo) {
    const v = Number((valores[l.id] ?? "").replace(/\D/g, ""));
    if (v > 0 && v < 10000) usePerfil.getState().editarLivro(l, { paginas: v }, { silenciarProgresso: true });
  }

  return (
    <section aria-label="Livros sem páginas" className="mt-3">
      <button type="button" aria-expanded={aberto} onClick={() => setAberto((a) => !a)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-[13px] font-semibold text-[var(--j-acc)]">
        <span>{faltam.length === 1 ? "1 livro sem número de páginas" : `${faltam.length} livros sem número de páginas`}</span>
        <span aria-hidden className={`transition-transform ${aberto ? "rotate-90" : ""}`}>›</span>
      </button>
      {aberto ? (
        <ul className="mt-1 divide-y divide-[var(--j-linha)] border-y border-[var(--j-linha)]">
          {faltam.map((l) => (
            <li key={l.id} className="flex min-h-12 items-center justify-between gap-3 py-1.5">
              <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold text-[var(--j-texto)]">{tituloLimpo(l.titulo)}</span><span className="block truncate text-[12px] text-[var(--j-sec)]">{l.autor}</span></span>
              <input inputMode="numeric" aria-label={`Páginas de ${tituloLimpo(l.titulo)}`} placeholder="páginas" value={valores[l.id] ?? ""}
                onChange={(e) => setValores((x) => ({ ...x, [l.id]: e.target.value }))} onBlur={() => guardar(l)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                className="h-10 w-24 rounded-lg border border-[var(--j-linha)] bg-transparent px-3 text-right text-[16px] tabular-nums text-[var(--j-texto)]" />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
