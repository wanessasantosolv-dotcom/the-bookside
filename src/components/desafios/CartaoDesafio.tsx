"use client";
import Link from "next/link";
import { useModoEscuro } from "@/components/Aparencia";
import { temaApp } from "@/lib/temas";
import { Avatar } from "@/components/social/Pessoas";
import { CapaDesafio } from "@/components/desafios/CapaDesafio";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import {
  calcularProgresso,
  diasRestantes,
  progressoTotal,
  unidade,
  prazoDoDesafio,
  visibilidadeDe,
  nomesDeVisibilidade,
  type Desafio,
  type Participante,
} from "@/lib/desafios";
import { nomeDe } from "@/lib/social";
import type { LivroSalvo } from "@/lib/perfil-store";
export function CartaoDesafio({
  d,
  pessoas,
  livros,
  eu,
  participo,
}: {
  d: Desafio;
  pessoas: Participante[];
  livros: LivroSalvo[];
  eu: string | null;
  participo: boolean;
}) {
  const escuro = useModoEscuro();
  const v = temaApp(d.config?.tema)?.[escuro ? "escuro" : "claro"];
  const meu = calcularProgresso(d, livros),
    valor = participo ? progressoTotal(d, meu.progresso) : 0,
    dias = diasRestantes(d.fim),
    n = d.numeroParticipantes ?? pessoas.length;
  const estado = prazoDoDesafio(d);
  const nomes = pessoas
    .slice(0, 3)
    .map((p) => (p.usuario_id === eu ? "você" : nomeDe(p.pessoa)))
    .join(", ");
  return (
    <Link
      href={`/desafios/${d.id}`}
      className="block h-full rounded-[20px] border border-linha bg-creme-quente p-3.5 text-ameixa"
      style={
        v
          ? { background: v.superficie, borderColor: v.borda, color: v.texto }
          : undefined
      }
    >
      <CapaDesafio config={d.config} className="mb-3 grid h-[104px] place-items-center"><SeloIlustrado
          d={d}
          progresso={valor}
          marcadas={participo ? meu.bingo : undefined}
          className="w-[60px] rotate-[-4deg]"
        /></CapaDesafio>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-[11px] opacity-80">
            {nomesDeVisibilidade[visibilidadeDe(d)]}
            {d.solicitacaoPendente ? " · aguardando aprovação" : ""}
          </p>
          <p className="line-clamp-2 font-sans text-[16px] font-semibold leading-tight">
            {d.titulo}
          </p>
          <p className="mt-1 text-[12px] opacity-80">
            {participo
              ? `${valor} de ${d.meta} ${unidade[d.tipo][d.meta === 1 ? 0 : 1]}`
              : `meta: ${d.meta} ${unidade[d.tipo][d.meta === 1 ? 0 : 1]}`}{" "}
            ·{" "}
            {estado === "cancelado"
              ? "cancelado"
              : estado === "encerrado"
                ? "encerrado"
                : estado === "agendado"
                  ? `começa ${d.inicio.split("-").reverse().join("/")}`
                  : dias === 0
                    ? "último dia"
                    : dias === 1
                      ? "falta 1 dia"
                      : `faltam ${dias} dias`}
          </p>
          {participo ? (
            <div
              role="progressbar"
              aria-label="Seu progresso"
              aria-valuenow={Math.min(
                100,
                Math.round((100 * valor) / Math.max(1, d.meta)),
              )}
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-linha"
            >
              <div
                className="h-full rounded-full bg-bordo"
                style={{
                  background: v?.primaria,
                  width: `${Math.min(100, (100 * valor) / Math.max(1, d.meta))}%`,
                }}
              />
            </div>
          ) : null}
        </div>
        <span aria-hidden className="text-xl text-bordo">
          ›
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2 border-t border-linha pt-2.5">
        <span className="flex shrink-0 -space-x-1.5">
          {pessoas.slice(0, 4).map((p) => (
            <span
              key={p.usuario_id}
              className="rounded-full border border-creme-quente"
            >
              <Avatar pessoa={p.pessoa ?? null} tamanho={24} />
            </span>
          ))}
        </span>
        <span className="min-w-0 text-[12px] text-cinza">
          <b className="text-ameixa">
            {n} {n === 1 ? "participante" : "participantes"}
          </b>
          {nomes ? (
            <span className="block truncate">
              {nomes}
              {n > 3 ? ` + ${n - 3}` : ""}
            </span>
          ) : null}
        </span>
      </div>
    </Link>
  );
}
