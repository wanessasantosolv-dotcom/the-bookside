"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { ConviteDoClube } from "@/components/clube/ConviteDoClube";
import { Avatar } from "@/components/social/Pessoas";
import { conviteVencido, novoCodigo, type Membro } from "@/lib/clubes";

/** pede para abrir a lista de membros (que mora no cabeçalho) de qualquer tela do clube */
export const ABRIR_MEMBROS = "bookside:membros";

export function emOrdem(membros: Membro[], eu: string | null | undefined) {
  // eu primeiro, depois quem organiza
  return [...membros].sort(
    (a, b) => Number(b.usuario_id === eu) - Number(a.usuario_id === eu) || Number(b.papel !== "membro") - Number(a.papel !== "membro") || a.entrou_em.localeCompare(b.entrou_em),
  );
}

/** a folha com quem faz parte do clube e o código de convite */
export function MembrosDoClube({ fechar }: { fechar: () => void }) {
  const { clube, membros, livros, eu, organizo, recarregar } = useClube();
  const [convidando, setConvidando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const fecharConvite = useCallback(() => setConvidando(false), []);
  const vencido = conviteVencido(clube);

  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", esc);
    };
  }, [fechar]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Membros do clube" className="fixed inset-0 z-50 flex items-end justify-center bg-ameixa/40 lg:items-center" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="flex max-h-[80dvh] w-full max-w-[420px] flex-col rounded-t-[24px] bg-creme px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] text-ameixa lg:rounded-[24px]">
        <div className="flex items-center justify-between">
          <h2 className="font-revista text-[22px]">
            {membros.length} {membros.length === 1 ? "membro" : "membros"}
          </h2>
          <button type="button" autoFocus onClick={fechar} aria-label="Fechar" className="-mr-2 grid size-11 place-items-center text-[24px] leading-none text-bordo">×</button>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {emOrdem(membros, eu).map((m) => (
            <li key={m.usuario_id} className="flex items-center gap-3 border-t border-linha py-2.5">
              <Avatar pessoa={m.pessoa} tamanho={36} />
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-tinta">{m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém"}</span>
              {m.papel !== "membro" ? <span className="rounded-pill bg-creme-quente px-2.5 py-1 text-[11px] font-semibold text-bordo">{m.papel === "moderadora" ? "modera" : "organiza"}</span> : null}
            </li>
          ))}
        </ul>
        <div className="mt-2 rounded-[18px] bg-creme-quente p-3.5">
          {vencido ? (
            organizo ? (
              <button type="button" onClick={async () => { await novoCodigo(clube.id).catch(() => {}); recarregar(); }} className="min-h-11 w-full rounded-pill bg-bordo text-[14px] font-semibold text-creme">
                gerar código de convite
              </button>
            ) : (
              <p className="text-center text-[13px] text-cinza">O código de convite venceu. Peça um novo a quem organiza.</p>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(clube.codigo);
                    setCopiado(true);
                  } catch {}
                }}
                className="flex min-h-11 w-full items-center justify-between gap-3"
              >
                <span className="text-[12px] text-cinza">código do clube</span>
                <span className="font-mono text-[18px] tracking-[.2em] text-bordo">{clube.codigo}</span>
                <span className="text-[12px] font-semibold text-bordo">{copiado ? "copiado ✓" : "copiar"}</span>
              </button>
              <button type="button" onClick={() => setConvidando(true)} className="mt-2 min-h-11 w-full rounded-pill bg-bordo text-[14px] font-semibold text-creme">
                mandar convite
              </button>
            </>
          )}
        </div>
        {organizo ? (
          <Link href={`/clubes/${clube.id}/ajustes`} onClick={fechar} className="mt-2 flex min-h-11 items-center justify-center text-[13px] font-semibold text-bordo">gerenciar membros ›</Link>
        ) : null}
      </div>
      {convidando ? <ConviteDoClube nome={clube.nome} codigo={clube.codigo} livros={livros} fechar={fecharConvite} /> : null}
    </div>
  );
}
