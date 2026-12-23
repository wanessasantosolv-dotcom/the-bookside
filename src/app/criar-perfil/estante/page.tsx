"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Passo } from "@/components/onboarding/Passo";
import { usePerfil, type EscolhaEstante } from "@/lib/perfil-store";

const opcoes: { id: EscolhaEstante; href: string; rotulo: string; titulo: string; icone: ReactNode }[] = [
  {
    id: "lendo",
    href: "/criar-perfil/estante/buscar",
    rotulo: "estou lendo um",
    titulo: "já comecei um livro",
    icone: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--color-bordo)" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
        <path d="M6 3h12v18l-6-4-6 4z" />
      </svg>
    ),
  },
  {
    id: "quero",
    href: "/criar-perfil/estante/descobrir",
    rotulo: "quero ler",
    titulo: "quero descobrir meu próximo livro",
    icone: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--color-bordo)" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
        <path d="M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1z" />
        <path d="M12 6v13" />
      </svg>
    ),
  },
  {
    id: "importar",
    href: "/estantes/importar?de=cadastro",
    rotulo: "já lia em outro lugar?",
    titulo: "traga seus livros e dados",
    icone: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--color-bordo)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
      </svg>
    ),
  },
  {
    id: "vazia",
    href: "/criar-perfil/privacidade",
    rotulo: "só olhando",
    titulo: "a estante fica vazia por enquanto",
    icone: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--color-rosa-antigo)" strokeWidth="1.5" aria-hidden>
        <rect x="4" y="4" width="16" height="16" rx="4" strokeDasharray="3 3" />
      </svg>
    ),
  },
];

export default function EstantePage() {
  const atualizar = usePerfil((s) => s.atualizar);

  return (
    <Passo
      voltar={{ href: "/criar-perfil/gostos", rotulo: "gostos" }}
      passo={5}
      totalPassos={9}
      titulo="o que está na *cabeceira*?"
      descricao="adicione o que você está lendo agora ou traga sua biblioteca de outro app."
      pular="/criar-perfil/privacidade"
    >
      <Link
        href="/estantes/importar?de=cadastro"
        onClick={() => atualizar({ estante: "importar" })}
        className="mb-4 block rounded-[24px] bg-[#FBDB91] p-4 text-[#3B0716] shadow-[0_14px_24px_-18px_rgba(110,60,10,.8)] active:scale-[.99]"
      >
        <span className="mb-3.5 flex items-center gap-2.5" aria-hidden>
          <span className="flex-1 rounded-[12px] bg-white/90 px-2.5 py-2">
            <b className="mb-1.5 block text-[11px] font-bold text-[#7A5230]">Goodreads</b>
            <i className="mb-1 block h-[5px] rounded-full bg-[#D9D2C3]" /><i className="mb-1 block h-[5px] w-[70%] rounded-full bg-[#D9D2C3]" /><i className="block h-[5px] w-[85%] rounded-full bg-[#D9D2C3]" />
          </span>
          <span className="animate-[flutua_1.6s_ease-in-out_infinite] text-[22px] text-bordo">→</span>
          <span className="flex-1 rounded-[12px] bg-[#FBF2E6] px-2.5 py-2">
            <b className="mb-1.5 block text-[11px] font-bold text-bordo">bookside</b>
            <span className="flex h-[32px] items-end gap-[3px] border-b-4 border-[#C98A5E]">
              {[["#C94F6D", 22], ["#F2C14E", 32], ["#6C8FC9", 27], ["#8A5CB0", 31]].map(([c, h], k) => <i key={c as string} className="flex-1 origin-bottom animate-[altura_.6s_ease-out_both] rounded-t-[2px]" style={{ height: h as number, background: c as string, animationDelay: `${0.2 + k * 0.1}s` }} />)}
            </span>
          </span>
        </span>
        <span className="font-revista block text-[25px] leading-[1.1]">sua estante <i>já pronta</i></span>
        <span className="mt-1.5 block text-[13px] leading-snug text-[#5A2A1A]">importe do Goodreads, do StoryGraph ou de uma planilha e comece com tudo no lugar: livros, notas e datas.</span>
        <span className="mt-3.5 inline-flex h-10 items-center rounded-full bg-bordo px-5 text-[13px] font-bold text-creme">importar meus livros</span>
      </Link>
      <Link
        href="/estantes/importar?de=cadastro&foto=1"
        onClick={() => atualizar({ estante: "importar" })}
        className="mb-4 flex min-h-[72px] items-center gap-3.5 rounded-[20px] bg-bordo px-4 text-creme active:scale-[.99]"
      >
        <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
          <path d="M4 8h3l1.5-2h7L17 8h3v11H4z M12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z" />
        </svg>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">fotografar minha estante</span>
          <span className="block text-[13px] opacity-85">tem livros físicos? a gente lê os títulos</span>
        </span>
        <span aria-hidden>›</span>
      </Link>
      <p className="mb-2 text-[12px] font-semibold text-cinza">ou comece do zero</p>
      <ul className="flex flex-col gap-3">
        {opcoes.filter((o) => o.id !== "importar").map((o) => (
          <li key={o.id}>
            <Link
              href={o.href}
              onClick={() => atualizar({ estante: o.id })}
              className="flex h-24 items-center gap-3.5 rounded-md border border-linha bg-creme-quente px-4 transition-colors hover:border-bordo active:border-[1.5px] active:border-bordo active:bg-rosa-fundo"
            >
              <span className="flex size-[52px] flex-none items-center justify-center rounded-md bg-rosa-fundo">{o.icone}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] text-cinza">{o.rotulo}</span>
                <span className="mt-1 block text-[16px] leading-[1.25] font-bold text-ameixa">
                  {o.titulo}
                </span>
              </span>
              <span aria-hidden className="flex-none text-[17px] text-rosa-antigo">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Passo>
  );
}
