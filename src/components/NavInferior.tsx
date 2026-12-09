import { Fragment } from "react";
import Link from "next/link";
import { BotaoMais } from "@/components/BotaoMais";
import { PontoNovidades } from "@/components/social/AvisoNovidades";

export const abas = [
  {
    id: "inicio",
    href: "/inicio",
    rotulo: "início",
    icone: (
      <>
        <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      </>
    ),
  },
  {
    id: "estantes",
    href: "/estantes",
    rotulo: "estantes",
    icone: (
      <>
        <path d="m16 6 4 14" />
        <path d="M12 6v14" />
        <path d="M8 8v12" />
        <path d="M4 4v16" />
      </>
    ),
  },
  {
    id: "jornada",
    href: "/numeros",
    rotulo: "jornada",
    icone: (
      <>
        <path d="M4 19h16M6 15v-4m6 4V7m6 8V4" />
        <path d="M5 7l4-4m9 0h2v2" />
      </>
    ),
  },
  {
    id: "clubes",
    href: "/comunidade",
    rotulo: "comunidade",
    icone: (
      <>
        {/* duas pessoas ligadas: comunidade (clubes e co-read) */}
        <circle cx="8" cy="8" r="3.2" />
        <circle cx="16.5" cy="9.5" r="2.7" />
        <path d="M2.5 20a5.5 5.5 0 0 1 11 0" />
        <path d="M13.2 15.2a4.6 4.6 0 0 1 8.3 3.3" />
      </>
    ),
  },
] as const;

export type Aba = (typeof abas)[number]["id"] | "perfil" | "descobrir" | "foco";

/** Menu do celular: uma barra solta, com o + no meio. O perfil fica na foto, no topo do início. */
export function NavInferior({ ativa }: { ativa: Aba }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto h-[var(--altura-menu)] [transform:translateZ(0)] w-full max-w-[720px] bg-gradient-to-t from-creme from-40% to-creme/0 select-none in-[body:has([data-jornada-aberta])]:bg-none">
      <nav
        aria-label="Principal"
        className="pointer-events-auto absolute inset-x-4 top-2 mx-auto flex h-[62px] max-w-[460px] items-center rounded-full bg-creme-quente px-4 shadow-[0_10px_30px_-8px_rgba(39,39,37,.4),0_0_0_1px_var(--color-linha)]"
      >
        {abas.map((a, i) => {
          const on = a.id === ativa || (a.id === "inicio" && ativa === "descobrir");
          return (
            <Fragment key={a.id}>
              {i === 2 ? <BotaoMais lugar="barra" /> : null}
              <Link
                href={a.href}
                data-tour={`aba-${a.id}`}
                aria-current={on ? "page" : undefined}
                className={`relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-[5px] rounded-full text-[11px] leading-none tracking-[-.01em] max-[380px]:text-[10.5px] ${on ? "font-semibold text-bordo" : "font-medium text-cinza"}`}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 1.9 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {a.icone}
                </svg>
                {a.rotulo}
                {a.id === "inicio" ? <PontoNovidades className="top-2 right-4" /> : null}
              </Link>
            </Fragment>
          );
        })}
      </nav>
    </div>
  );
}
