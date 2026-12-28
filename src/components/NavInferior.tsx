"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BotaoMais } from "@/components/BotaoMais";
import { PontoNovidades } from "@/components/social/AvisoNovidades";
import { Avatar } from "@/components/social/Pessoas";
import { usePerfil } from "@/lib/perfil-store";

/* ícones da barra: contorno consistente; a pílula e a cor identificam a tela ativa. */
const CASA = <path d="M3.8 10.4 12 3.800l8.200 6.600V19a1.600 1.600 0 0 1-1.600 1.600h-3.900V15.400a2.500 2.500 0 0 0-5 0v5.200H5.400A1.600 1.600 0 0 1 3.800 19z" />;
const LIVROS = (
  <>
    <rect x="3.2" y="4" width="4.8" height="16.400" rx="1.400" />
    <rect x="9.6" y="6.600" width="4.8" height="13.800" rx="1.400" />
    <rect x="16.100" y="5.200" width="4.4" height="15.200" rx="1.400" transform="rotate(-11 18.300 12.800)" />
  </>
);
const DUAS = (
  <>
    <circle cx="9" cy="8.200" r="3.700" />
    <path d="M2.8 19.900c0-3.600 2.700-5.900 6.200-5.900s6.200 2.300 6.200 5.900z" />
    <circle cx="17" cy="9.300" r="2.700" />
    <path d="M17.400 14.500c2.400.1 3.900 2 3.900 4.700h-3.200" />
  </>
);

/** o menu do site: duas de cada lado e o + no meio. Comunidade, explorar e listas ficam no topo. */
export const ITENS_DA_BARRA = [
  { id: "inicio", href: "/inicio", rotulo: "início", icone: CASA },
  { id: "estantes", href: "/estantes", rotulo: "estantes", icone: LIVROS },
  { id: "jornada", href: "/numeros", rotulo: "jornada", icone: <path d="M4 20h16M6 16v-5m6 5V7m6 9V4" fill="none" /> },
  { id: "juntos", href: "/juntos", rotulo: "juntos", icone: DUAS },
  { id: "perfil", href: "/perfil", rotulo: "você", icone: null },
] as const;

export type Aba = "inicio" | "estantes" | "juntos" | "perfil" | "comunidade" | "descobrir" | "listas" | "jornada" | "clubes" | "foco";

/** em qual dos quatro ícones cada tela se encaixa */
const NA_BARRA: Record<Aba, string> = {
  inicio: "inicio", comunidade: "inicio", descobrir: "inicio", listas: "inicio",
  estantes: "estantes", juntos: "juntos", clubes: "juntos",
  perfil: "perfil", jornada: "jornada", foco: "",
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
      className={`relative grid h-11 min-w-0 flex-1 place-items-center rounded-full transition-colors ${on ? "bg-white/60 text-[#711427] shadow-[0_1px_4px_rgba(56,30,37,.15),inset_0_1px_0_rgba(255,255,255,.9)] [html[data-modo=escuro]_&]:bg-[#FBDB91] [html[data-modo=escuro]_&]:text-[#0F0E0C]" : "text-cinza hover:bg-papel hover:text-ameixa [html[data-modo=escuro]_&]:text-[#C9C1AE]"}`}
    >
      {a.icone ? (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {a.icone}
        </svg>
      ) : (
        <Avatar pessoa={{ id: "eu", usuario, nome, foto }} tamanho={26} className={`border-2 ${on ? "border-current" : "border-transparent"}`} />
      )}
      {a.id === "inicio" ? <PontoNovidades className="top-1.5 right-1/4" /> : null}
    </Link>
  );
}

/** Menu do app: cinco ícones em uma pílula flutuante, com seleção individual e o + separado. */
export function NavInferior({ ativa, menuCelular = true }: { ativa: Aba; menuCelular?: boolean }) {
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  // no computador o + flutua por cima do conteúdo: sai do caminho quando a pessoa desce e volta quando sobe
  const [escondido, setEscondido] = useState(false);
  useEffect(() => {
    setEscondido(false);
    const antes = new WeakMap<EventTarget, number>();
    const rolou = (e: Event) => {
      const alvo = e.target === document ? document.documentElement : e.target;
      if (!(alvo instanceof HTMLElement)) return;
      const y = alvo.scrollTop, passo = y - (antes.get(alvo) ?? 0);
      // rolagem de lado (carrosséis) não muda o topo e não conta
      if (Math.abs(passo) < 6) return;
      antes.set(alvo, y);
      setEscondido(passo > 0 && y > 24);
    };
    document.addEventListener("scroll", rolou, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", rolou, { capture: true });
  }, [ativa]);
  const atual = NA_BARRA[ativa];
  const [inicio, estantes, jornada, juntos, voce] = ITENS_DA_BARRA;
  if (!montado) return null;
  return createPortal(
    <div className={`menu-raiz ${menuCelular ? "" : "hidden lg:block"}`}>
    <div className="menu-posicao"><div className="menu-vidro relative h-[60px] rounded-full select-none lg:h-[58px]">
      <nav aria-label="Principal" className="relative mx-auto flex h-full max-w-[430px] items-center gap-1 px-3 lg:px-3">
        <Item a={inicio} on={atual === inicio.id} />
        <Item a={estantes} on={atual === estantes.id} />
        <Item a={jornada} on={atual === jornada.id} />
        <Item a={juntos} on={atual === juntos.id} />
        <Item a={voce} on={atual === voce.id} />
      </nav>
    </div>
    {/* no celular fica na mesma linha do menu, sem cobrir o conteúdo; no computador flutua no canto */}
    <div data-botao-mais className={`pointer-events-auto flex-none lg:fixed lg:right-8 lg:bottom-24 lg:z-40 lg:transition-[opacity,translate,visibility] lg:duration-200 motion-reduce:transition-none ${escondido ? "lg:invisible lg:translate-y-3 lg:opacity-0" : ""}`}><BotaoMais /></div>
    </div>
    </div>, document.body
  );
}
