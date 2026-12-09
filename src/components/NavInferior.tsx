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

/** no celular, o descobrir também entra na barra, logo depois do início */
const DESCOBRIR = {
  id: "descobrir",
  href: "/descobrir",
  rotulo: "descobrir",
  icone: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
} as const;
const DA_BARRA = [abas[0], DESCOBRIR, ...abas.slice(1)];

function Item({ a, on }: { a: (typeof DA_BARRA)[number]; on: boolean }) {
  return (
    <Link
      href={a.href}
      data-tour={`aba-${a.id}`}
      aria-current={on ? "page" : undefined}
      aria-label={a.rotulo}
      title={a.rotulo}
      className={`relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full ${on ? "text-bordo" : "text-cinza"}`}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {a.icone}
      </svg>
      {/* sem texto: um pontinho marca a aba em que você está */}
      <span aria-hidden className={`size-1 rounded-full ${on ? "bg-bordo" : "bg-transparent"}`} />
      {a.id === "inicio" ? <PontoNovidades className="top-2 right-3" /> : null}
    </Link>
  );
}

/** Menu do celular: uma barra solta, só com ícones e o + no meio. O perfil fica na foto, no topo do início. */
export function NavInferior({ ativa }: { ativa: Aba }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto h-[var(--altura-menu)] [transform:translateZ(0)] w-full max-w-[720px] bg-gradient-to-t from-creme from-40% to-creme/0 select-none in-[body:has([data-jornada-aberta])]:bg-none">
      <nav
        aria-label="Principal"
        className="pointer-events-auto absolute inset-x-4 top-2 mx-auto flex h-[62px] max-w-[460px] items-center rounded-full bg-creme-quente px-4 shadow-[0_10px_30px_-8px_rgba(39,39,37,.4),0_0_0_1px_var(--color-linha)]"
      >
        {/* o + fica sempre no centro: três ícones de um lado, dois do outro, cada grupo ocupando metade */}
        <div className="flex h-full flex-1 items-center">{DA_BARRA.slice(0, 3).map((a) => <Item key={a.id} a={a} on={a.id === ativa} />)}</div>
        <BotaoMais lugar="barra" />
        <div className="flex h-full flex-1 items-center">{DA_BARRA.slice(3).map((a) => <Item key={a.id} a={a} on={a.id === ativa} />)}</div>
      </nav>
    </div>
  );
}
