"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { FundoDaTela } from "@/components/FundoDaTela";
import { useHidratado } from "@/components/PerfilHidratacao";
import { usePerfil } from "@/lib/perfil-store";

const LOMBADAS: [number, number, string][] = [
  [22, 92, "#d9839a"], [16, 114, "#52664e"], [26, 100, "#8297d1"], [18, 124, "#fbf3e6"], [22, 86, "#e9b84a"], [16, 108, "#a96c47"], [24, 118, "#ecaabb"],
];

/** Última tela do cadastro: guarda que o perfil está pronto e leva ao passo a passo. */
export default function AbrindoPage() {
  const nome = usePerfil((s) => s.nome);
  const usuario = usePerfil((s) => s.usuario);
  const atualizar = usePerfil((s) => s.atualizar);
  const hidratado = useHidratado();
  const router = useRouter();

  useEffect(() => {
    if (!hidratado) return;
    if (!nome.trim() || !usuario.trim()) {
      router.replace("/criar-perfil/nome");
      return;
    }
    atualizar({ onboardingConcluido: true });
  }, [atualizar, hidratado, nome, router, usuario]);

  return (
    <div className="min-h-dvh bg-mesa lg:bg-bordo">
      <FundoDaTela />
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-bordo px-6 pt-[env(safe-area-inset-top)] pb-[max(28px,env(safe-area-inset-bottom))] text-creme lg:max-w-[980px] lg:justify-center lg:py-16">
        <div className="flex flex-1 flex-col items-center justify-center gap-9 lg:flex-none lg:gap-14">
          <div aria-hidden className="flex h-[132px] items-end gap-[5px] rounded-[5px] border-b-[10px] border-[#c98a5e] px-[18px]">
            {LOMBADAS.map(([w, h, c], i) => (
              <span key={i} className="lombada-sobe block rounded-t-[4px]" style={{ width: w, height: h, background: c, animationDelay: `${i * 0.12}s` }} />
            ))}
          </div>
          <div className="px-8 text-center">
            <h1 className="font-revista !text-[34px] !leading-[1.15] text-creme lg:!text-[52px]">
              arrumando a sua <em className="font-accent font-semibold text-manteiga italic">estante</em>…
            </h1>
            <p role="status" className="mt-3.5 text-[14px] text-[#f6dfe3]">preparando seu perfil e sua biblioteca.</p>
          </div>
        </div>
        <Link href="/bem-vinda/como-usar" className="inline-flex h-[54px] items-center justify-center rounded-pill bg-manteiga text-[15px] font-bold text-[#3b0716] lg:mx-auto lg:mt-12 lg:w-[360px]">
          entrar no bookside
        </Link>
      </main>
    </div>
  );
}
