"use client";

import Link from "next/link";
import { calcularProgresso, diasRestantes, prazoDoDesafio, meusDesafios, progressoTotal, unidade } from "@/lib/desafios";
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta, useMeuId } from "@/lib/social";

/** o desafio em andamento, numa linha. sem desafio, não aparece nada. */
export function DesafioEmUmaLinha({ className = "" }: { className?: string }) {
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const consulta = useConsulta(meusDesafios, [eu]);
  const dados = consulta.dados;
  // já vêm ordenados pelo fim do prazo
  const d = dados?.desafios.find((x) => dados.participo.has(x.id) && prazoDoDesafio(x) === "ativo" && !dados.participantes.some((p) => p.desafio_id === x.id && p.usuario_id === eu && p.concluido_em));
  if (!d) return null;
  const total = progressoTotal(d, calcularProgresso(d, livros).progresso);
  const dias = diasRestantes(d.fim);
  const pct = Math.min(100, Math.round((100 * total) / Math.max(1, d.meta)));
  return (
    <Link href={`/desafios/${d.id}`} data-tour="desafios" className={`flex min-h-14 items-center gap-3 rounded-[18px] border border-linha bg-creme-quente px-3.5 py-2 ${className}`}>
      <span aria-hidden className="grid size-8 flex-none place-items-center rounded-full" style={{ background: `conic-gradient(var(--color-bordo) ${pct}%, var(--color-linha) 0)` }}><span className="size-6 rounded-full bg-creme-quente" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-bold">{d.titulo}</span>
        <span className="block truncate text-[12px] text-cinza">{total.toLocaleString("pt-BR")} de {d.meta.toLocaleString("pt-BR")} {unidade[d.tipo][d.meta === 1 ? 0 : 1]} · {dias <= 0 ? "último dia" : dias === 1 ? "falta 1 dia" : `faltam ${dias} dias`}</span>
      </span>
      <span aria-hidden className="text-cinza">›</span>
    </Link>
  );
}
