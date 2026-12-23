"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Avatar } from "@/components/social/Pessoas";
import { sairDaConta, useNuvem } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { useTeste } from "@/lib/teste-store";

/**
 * A foto de perfil abre um menu com o que é da conta: perfil, pessoas,
 * aparência (claro, escuro ou automático), configurações, dados e sair.
 */
const APARENCIAS = [
  { id: "claro", nome: "Claro" },
  { id: "escuro", nome: "Escuro" },
  { id: "sistema", nome: "Automático" },
] as const;

function Ic({ d }: { d: string }) {
  return (
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="flex-none text-cinza">
      <path d={d} />
    </svg>
  );
}

export function MenuConta({ tamanho = 36, abre = "baixo", rotulo }: { tamanho?: number; abre?: "baixo" | "cima"; /** texto ao lado da foto */ rotulo?: string }) {
  const nome = usePerfil((s) => s.nome);
  const foto = usePerfil((s) => s.foto);
  const usuario = usePerfil((s) => s.usuario);
  const aparencia = usePerfil((s) => s.aparencia ?? "claro");
  const atualizar = usePerfil((s) => s.atualizar);
  const conta = useNuvem((s) => s.usuario);
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAberto(false);
        botao.current?.focus();
      }
    };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  async function sair() {
    if (!(await confirmar("sair da conta neste aparelho?", { sim: "sair" }))) return;
    setAberto(false);
    await sairDaConta();
    useTeste.getState().recomecar();
    router.push("/entrar");
  }

  const item = "flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[14px] text-ameixa hover:bg-papel";
  return (
    <div ref={caixa} className="relative">
      <button
        ref={botao}
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-controls={id}
        aria-label="Menu da conta"
        data-tour="aba-perfil"
        className={rotulo ? "flex min-h-11 w-full items-center gap-2.5 rounded-full px-2 text-[14px] text-ameixa hover:bg-papel" : "grid size-11 place-items-center rounded-full"}
      >
        <Avatar pessoa={{ id: "eu", usuario, nome, foto }} tamanho={tamanho} className={`border ${aberto ? "border-bordo" : "border-linha"}`} />
        {rotulo}
      </button>
      {aberto ? (
        <div id={id} className={`absolute z-50 w-[270px] ${abre === "cima" ? "bottom-full left-0 mb-1" : "top-full right-0 mt-1"} rounded-[16px] bg-creme-quente p-1.5 shadow-[0_0_0_1px_var(--color-linha),0_14px_32px_-18px_rgba(56,37,44,.45)]`}>
          <Link href="/perfil" onClick={() => setAberto(false)} className="flex items-center gap-3 rounded-[10px] p-2.5 hover:bg-papel">
            <Avatar pessoa={{ id: "eu", usuario, nome, foto }} tamanho={40} />
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold text-ameixa">{nome || "Seu perfil"}</span>
              <span className="block truncate text-[12px] text-cinza">{usuario ? `@${usuario} · ` : ""}Ver perfil</span>
            </span>
          </Link>
          <div className="mx-2 my-1 h-px bg-linha" />
          <Link href="/perfil/editar" onClick={() => setAberto(false)} className={item}>
            <Ic d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />
            Editar perfil
          </Link>
          <Link href="/buscar?ver=pessoas" onClick={() => setAberto(false)} className={item}>
            <Ic d="M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c1-4 3.8-6 7-6s6 2 7 6M19 8v6M16 11h6" />
            encontrar pessoas
          </Link>
          <div className="px-3 py-2">
            <p id={`${id}-aparencia`} className="flex items-center gap-3 text-[14px] text-ameixa">
              <Ic d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              Aparência
            </p>
            <div role="radiogroup" aria-labelledby={`${id}-aparencia`} className="mt-2 grid grid-cols-3 gap-0.5 rounded-[10px] bg-papel p-0.5">
              {APARENCIAS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={aparencia === a.id}
                  onClick={() => atualizar({ aparencia: a.id })}
                  className={`h-9 rounded-[8px] text-[12px] ${aparencia === a.id ? "bg-creme-quente font-semibold text-bordo shadow-[0_0_0_1px_var(--color-linha)]" : "text-cinza hover:text-ameixa"}`}
                >
                  {a.nome}
                </button>
              ))}
            </div>
          </div>
          <Link href="/configuracoes" onClick={() => setAberto(false)} className={item}>
            <Ic d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            Configurações
          </Link>
          <Link href="/configuracoes/dados" onClick={() => setAberto(false)} className={item}>
            <Ic d="M12 4v11M7 10l5 5 5-5M5 20h14" />
            Seus dados
          </Link>
          {conta ? (
            <>
              <div className="mx-2 my-1 h-px bg-linha" />
              <button type="button" onClick={sair} className={`${item} text-erro`}>
                <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
                Sair
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
