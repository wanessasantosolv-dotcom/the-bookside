"use client";

import Link from "next/link";
import { TelaApp } from "@/components/AppShell";
import { Voltar } from "@/components/Voltar";
import { usePassos } from "@/lib/primeiros-passos";

const ICONES: Record<string, string> = {
  perfil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  favoritos: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  seguir: "M10 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a7 7 0 0 1 14 0M19 8v6M16 11h6",
  livro: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 9h5",
};

export default function PrimeirosPassosPage() {
  const { passos, feitos } = usePassos();
  return (
    <TelaApp aba="inicio">
      <div data-topo-proprio className="px-5 pt-[calc(env(safe-area-inset-top,0px)+12px)] pb-10 lg:px-0">
        <Voltar padrao="/" className="text-[14px] font-semibold text-bordo" />
        <h1 className="font-revista mt-3 text-[32px] leading-tight text-bordo">primeiros <i>passos</i></h1>
        <p className="mt-1.5 text-[14px] text-cinza">{feitos} de {passos.length} feitos. Leva poucos minutos.</p>
        <ul className="mt-5 border-t border-linha">
          {passos.map((p) => (
            <li key={p.id} className="border-b border-linha">
              <Link href={p.href} className="flex items-center gap-3.5 py-3.5">
                <span aria-hidden className={`grid size-[42px] flex-none place-items-center rounded-full ${p.feito ? "bg-bordo text-creme" : "bg-[#F1E2E4] text-bordo"}`}>
                  {p.feito
                    ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
                    : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICONES[p.icone]} /></svg>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[16px] font-semibold ${p.feito ? "text-cinza line-through" : "text-ameixa"}`}>{p.titulo}</span>
                  <span className="block text-[13px] leading-snug text-cinza">{p.texto}</span>
                </span>
                <span aria-hidden className="text-cinza">›</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </TelaApp>
  );
}
