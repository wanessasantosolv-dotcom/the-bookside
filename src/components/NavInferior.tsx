"use client";

import Link from "next/link";
import { BotaoMais } from "@/components/BotaoMais";
import { PontoNovidades } from "@/components/social/AvisoNovidades";
import { Avatar } from "@/components/social/Pessoas";
import { usePerfil } from "@/lib/perfil-store";

const CASA = <path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />;
const LOMBADAS = <path d="M4 4v16M8 8v12M12 6v14M16 6l4 14" />;
const LIVRO_ABERTO = <path d="M12 6.5C10 5 7 4.5 3 4.5v14c4 0 7 .5 9 2 2-1.5 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.5v14" />;

/** o menu do site: duas de cada lado e o + no meio. Comunidade, explorar e listas ficam no topo. */
export const ITENS_DA_BARRA = [
  { id: "inicio", href: "/inicio", rotulo: "início", icone: CASA },
  { id: "estantes", href: "/estantes", rotulo: "estantes", icone: LOMBADAS },
  { id: "juntos", href: "/juntos", rotulo: "juntos", icone: LIVRO_ABERTO },
  { id: "perfil", href: "/perfil", rotulo: "você", icone: null },
] as const;

export type Aba = "inicio" | "estantes" | "juntos" | "perfil" | "comunidade" | "descobrir" | "listas" | "jornada" | "clubes" | "foco";

/** em qual dos quatro ícones cada tela se encaixa */
const NA_BARRA: Record<Aba, string> = {
  inicio: "inicio", comunidade: "inicio", descobrir: "inicio", listas: "inicio",
  estantes: "estantes", juntos: "juntos", clubes: "juntos",
  perfil: "perfil", jornada: "perfil", foco: "",
};

function Item({ a, on }: { a: (typeof ITENS_DA_BARRA)[number]; on: boolean }) {
  const nome = usePerfil((s) => s.nome);
  const foto = usePerfil((s) => s.foto);
  const usuario = usePerfil((s) => s.usuario);
  return (
    <Link
      href={a.href}
      data-tour={`aba-${a.id}`}
      aria-current={on ? "page" : undefined}
      aria-label={a.rotulo}
      title={a.rotulo}
      className={`relative grid h-full min-w-0 flex-1 place-items-center ${on ? "text-bordo" : "text-cinza"}`}
    >
      {a.icone ? (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2.2 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {a.icone}
        </svg>
      ) : (
        <Avatar pessoa={{ id: "eu", usuario, nome, foto }} tamanho={30} className={`border-2 ${on ? "border-bordo" : "border-transparent"}`} />
      )}
      {a.id === "inicio" ? <PontoNovidades className="top-3 right-1/4" /> : null}
    </Link>
  );
}

/** Menu do app: só ícones, com o + no meio. No computador vira uma pílula solta embaixo. */
export function NavInferior({ ativa }: { ativa: Aba }) {
  const atual = NA_BARRA[ativa];
  const [inicio, estantes, juntos, voce] = ITENS_DA_BARRA;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 mx-auto h-[var(--altura-menu)] w-full max-w-[720px] border-t border-linha bg-creme-quente pb-[env(safe-area-inset-bottom)] select-none [transform:translateZ(0)] lg:bottom-5 lg:h-[68px] lg:w-[430px] lg:rounded-full lg:border lg:pb-0 lg:shadow-[0_16px_30px_-18px_rgba(56,30,37,.45)] lg:[transform:none]">
      <nav aria-label="Principal" className="relative mx-auto flex h-[67px] max-w-[460px] items-center px-2 lg:h-full lg:px-4">
        <Item a={inicio} on={atual === inicio.id} />
        <Item a={estantes} on={atual === estantes.id} />
        <div data-botao-mais className="flex-none"><BotaoMais /></div>
        <Item a={juntos} on={atual === juntos.id} />
        <Item a={voce} on={atual === voce.id} />
      </nav>
    </div>
  );
}
