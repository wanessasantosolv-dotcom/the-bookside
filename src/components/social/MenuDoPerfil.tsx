"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { confirmar } from "@/components/ui/Confirmacao";
import { avisar } from "@/lib/aviso";
import { bloquearPessoa } from "@/lib/bloqueios";
import { useMeuId } from "@/lib/social";

/** o "⋯" no topo do perfil de outra pessoa: abre uma folha com as ações (bloquear, e depois silenciar e denunciar) */
export function MenuDoPerfil({ id, nome }: { id: string; nome: string }) {
  const eu = useMeuId();
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const folha = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    folha.current?.querySelector("button")?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); setAberto(false); }
    };
    document.addEventListener("keydown", tecla, true);
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla, true);
      document.body.style.overflow = rolagem;
      botao.current?.focus();
    };
  }, [aberto]);

  if (!eu || eu === id) return null;

  async function bloquear() {
    setAberto(false);
    if (!(await confirmar(`bloquear ${nome}? ela deixa de ver seu perfil e suas publicações, e você deixa de ver as dela. vocês deixam de se seguir. ela não é avisada. dá para desbloquear em configurações.`, { sim: "bloquear", perigo: true }))) return;
    setOcupado(true);
    try {
      await bloquearPessoa(id);
      avisar("bloqueada");
      router.back();
    } catch {
      avisar("não deu para bloquear agora. tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  const linha = "flex min-h-14 w-full items-center gap-3 px-5 text-left text-[17px] hover:bg-papel";
  return (
    <>
      <button ref={botao} type="button" onClick={() => setAberto(true)} disabled={ocupado} aria-label="mais opções" aria-haspopup="dialog" className="flex size-11 items-center justify-center rounded-full text-[var(--acc)]">
        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
      </button>
      {aberto && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setAberto(false)}>
              <div ref={folha} role="dialog" aria-modal="true" aria-label={`opções de ${nome}`} onClick={(e) => e.stopPropagation()} className="w-full max-w-[420px] overflow-hidden rounded-t-2xl bg-creme-quente pb-[env(safe-area-inset-bottom)] text-ameixa sm:rounded-2xl">
                <p className="px-5 pt-4 pb-2 text-[13px] text-cinza">{nome}</p>
                <button type="button" onClick={() => void bloquear()} className={`${linha} text-erro`}>
                  <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></svg>
                  Bloquear {nome}
                </button>
                <button type="button" onClick={() => setAberto(false)} className={`${linha} justify-center border-t border-linha font-semibold`}>
                  Cancelar
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
