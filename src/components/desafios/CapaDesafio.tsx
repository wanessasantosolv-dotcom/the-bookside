"use client";
import { useModoEscuro } from "@/components/Aparencia";
import { bannerDoTema, temaApp, TEMAS_APP, type TemaApp } from "@/lib/temas";
import type { CapaDesafioId, ConfigDesafio } from "@/lib/desafios";

export const CAPAS_DESAFIO: { id: CapaDesafioId; nome: string; banner?: TemaApp["banner"] }[] = [
  { id: "tema", nome: "do tema" },
  { id: "linhas", nome: "editorial", banner: "linhas" },
  { id: "grade", nome: "caderno", banner: "grade" },
  { id: "estrelas", nome: "estrelas", banner: "constelacao" },
  { id: "arcos", nome: "arcos", banner: "arcos" },
  { id: "lisa", nome: "minimalista" },
];
/** A mesma identidade gráfica dos perfis e clubes, sem imagens externas. */
export function CapaDesafio({ config, className = "", children }: { config?: ConfigDesafio | null; className?: string; children?: React.ReactNode }) {
  const escuro = useModoEscuro();
  const t = temaApp(config?.tema) ?? TEMAS_APP[0];
  const v = t[escuro ? "escuro" : "claro"];
  const c = CAPAS_DESAFIO.find(x => x.id === config?.capa) ?? CAPAS_DESAFIO[0];
  return <div data-capa-desafio={c.id} className={`relative isolate overflow-hidden rounded-xl ${className}`} style={{ background: c.id === "lisa" ? v.superficie : bannerDoTema({ ...t, banner: c.banner ?? t.banner }, v), color: v.texto }}>
    {children}
  </div>;
}
