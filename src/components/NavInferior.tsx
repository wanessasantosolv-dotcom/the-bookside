import Link from "next/link";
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
  {
    id: "perfil",
    href: "/perfil",
    rotulo: "perfil",
    icone: (
      <>
        <circle cx="12" cy="8" r="5" />
        <path d="M20 21a8 8 0 0 0-16 0" />
      </>
    ),
  },
] as const;

export type Aba = (typeof abas)[number]["id"] | "descobrir" | "foco";

/** Menu inferior do app: início · estantes · jornada · comunidade · perfil. */
export function NavInferior({ ativa }: { ativa: Aba }) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto flex w-full max-w-[720px] items-center justify-around border-t border-linha bg-creme-quente pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] pt-2 pb-[max(10px,env(safe-area-inset-bottom))] select-none"
    >
      {abas.map((a) => {
        const on = a.id === (ativa === "foco" ? "jornada" : ativa);
        return (
          <Link
            key={a.id}
            href={a.href}
            data-tour={`aba-${a.id}`}
            aria-current={on ? "page" : undefined}
            className={`relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-sm px-1 text-[11px] leading-none capitalize ${
              on ? "font-semibold text-bordo" : "font-medium text-cinza"
            }`}
          >
            <span className={`grid h-7 min-w-[40px] place-items-center rounded-full px-2 transition-colors ${on ? "bg-bordo text-creme-quente" : ""}`}>
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={on ? 1.9 : 1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              {a.icone}
            </svg>
            </span>
            {a.rotulo}
            {a.id === "inicio" ? (
              <PontoNovidades className="top-1 right-3" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
