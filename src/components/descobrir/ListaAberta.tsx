"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Voltar } from "@/components/Voltar";
import { chaveTitulo, lembrarLivros } from "@/lib/catalogo";
import type { ListaDaComunidade } from "@/lib/listas-comunidade";
import { usePerfil } from "@/lib/perfil-store";

/**
 * Uma lista da comunidade aberta por cima da tela, para aparecer na hora em que
 * a pessoa toca (ou chega por um link). Sem `lista`, mostra o `recado`.
 */
export function ListaAberta({ lista, recado, porLink, onFechar, children }: { lista: ListaDaComunidade | null; recado: string; porLink: boolean; onFechar: () => void; children?: ReactNode }) {
  const meus = usePerfil((s) => s.livros);
  const guardar = usePerfil((s) => s.guardarLivro);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    document.addEventListener("keydown", esc);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = antes;
    };
  }, [onFechar]);
  useEffect(() => {
    if (lista) lembrarLivros(lista.livros);
  }, [lista]);
  const sair = "flex min-h-11 items-center text-[13px] font-semibold text-bordo";
  return (
    <div role="dialog" aria-modal="true" aria-label={lista?.estante.nome ?? "lista"} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center" onClick={onFechar}>
      <div className="max-h-[88dvh] w-full max-w-[520px] overflow-y-auto overscroll-contain rounded-t-[10px] bg-creme px-5 pt-2 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-[10px]" onClick={(e) => e.stopPropagation()}>
        {porLink ? (
          <span onClick={onFechar} className="flex">
            <Voltar padrao="/inicio" className={sair} />
          </span>
        ) : (
          <button type="button" onClick={onFechar} className={sair}>
            fechar
          </button>
        )}
        {!lista ? (
          <p role="status" className="pt-2 pb-6 text-sm text-cinza">{recado}</p>
        ) : (
          <>
            <h3 className="font-revista text-2xl text-ameixa">{lista.estante.nome}</h3>
            <p className="text-xs text-cinza">por {lista.criador} · {lista.livros.length} {lista.livros.length === 1 ? "livro" : "livros"}</p>
            {lista.estante.descricao ? <p className="mt-2 text-sm text-tinta-suave">{lista.estante.descricao}</p> : null}
            {children}
            <ul className="divide-y divide-linha">
              {lista.livros.map((b) => {
                const salvo = meus.some((m) => m.id === b.id || chaveTitulo(m.titulo) === chaveTitulo(b.titulo));
                return (
                  <li key={b.id} className="flex items-center gap-3 py-3">
                    <Link href={`/livro/${b.id}`} className="w-10 shrink-0"><CapaAuto livro={b} className="w-full" /></Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/livro/${b.id}`} className="block text-sm font-semibold text-ameixa">{b.titulo}</Link>
                      <p className="text-xs text-cinza">{b.autor}</p>
                    </div>
                    <button type="button" disabled={salvo} onClick={() => guardar({ ...b, status: "quero" })} className="min-h-10 rounded-full border border-linha px-3 text-xs text-bordo disabled:opacity-50">
                      {salvo ? "na biblioteca" : "+ quero ler"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
