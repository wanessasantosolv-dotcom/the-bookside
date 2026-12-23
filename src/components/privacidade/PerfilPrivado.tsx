import Link from "next/link";
import { Cadeado } from "./QuemVe";

/** o que aparece no lugar de um perfil em modo "só eu" */
export function PerfilPrivado({ usuario }: { usuario: string }) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-9 pb-16 text-center">
      <span className="grid size-[104px] place-items-center rounded-full bg-[#dfe5f5] text-[#10203f]"><Cadeado className="size-11" /></span>
      <p className="mt-2 text-[13px] font-semibold text-cinza">@{usuario}</p>
      <h1 className="mt-4 text-[28px] leading-8 font-medium tracking-[-.025em]">este perfil é <em className="font-accent font-semibold text-bordo">só da pessoa</em></h1>
      <p className="mt-2.5 max-w-[300px] text-[14.5px] leading-[22px] text-cinza">quem usa o bookside em modo privado não mostra estantes, jornada nem caderninho.</p>
      <Link href="/pessoas" className="mt-7 flex h-[54px] w-full max-w-[320px] items-center justify-center rounded-full border border-linha bg-superficie text-[15px] font-bold text-bordo">buscar outras pessoas</Link>
    </div>
  );
}

export const ehSoEu = (dados: unknown) => (dados as { soEu?: boolean } | null | undefined)?.soEu === true;
