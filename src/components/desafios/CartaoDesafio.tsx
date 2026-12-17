"use client";
import Link from "next/link";
import { useModoEscuro } from "@/components/Aparencia";
import { temaApp } from "@/lib/temas";
import { Avatar } from "@/components/social/Pessoas";
import { COR_DO_DESAFIO } from "@/components/desafios/Desenho";
import { Segmentos } from "@/components/desafios/Segmentos";
import { paletaDe } from "@/components/compartilhar/paletas";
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
const num = (n: number) => n.toLocaleString("pt-BR");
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
  const unid = d.config?.filtro === "autor-novo" ? "autores novos" : unidade[d.tipo][d.meta === 1 ? 0 : 1];
  const pal = v
    ? { fundo: v.superficie, texto: v.texto, acento: v.primaria }
    : paletaDe(COR_DO_DESAFIO[d.tipo], escuro ? "escuro" : "claro");
  const prazo =
    estado === "cancelado"
      ? "cancelado"
      : estado === "encerrado"
        ? "encerrado"
        : estado === "agendado"
          ? `começa ${d.inicio.split("-").reverse().join("/")}`
          : dias === 0
            ? "último dia"
            : dias === 1
              ? "falta 1 dia"
              : `faltam ${dias} dias`;
  return (
    <Link
      href={`/desafios/${d.id}`}
      className="block h-full rounded-[22px] p-4"
      style={{ background: pal.fundo, color: pal.texto }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <span className="inline-block rounded-full border border-current/30 px-2.5 py-0.5 text-[11px] font-semibold">
            {prazo}
            {d.solicitacaoPendente ? " · aguardando aprovação" : ""}
          </span>
          <p className="mt-2 line-clamp-2 font-revista text-[20px] leading-tight">{d.titulo}</p>
          <p className="mt-1.5 leading-none font-medium tracking-tight" style={{ color: pal.acento }}>
            <span className="text-[44px]">{participo ? num(valor) : num(d.meta)}</span>
            {participo ? <span className="ml-1 text-[18px] opacity-70">/ {num(d.meta)}</span> : null}
          </p>
          <p className="mt-0.5 text-[12px] opacity-80">
            {participo ? unid : `meta · ${unid}`} · {nomesDeVisibilidade[visibilidadeDe(d)]}
          </p>
        </div>
        <SeloIlustrado
          d={d}
          progresso={valor}
          marcadas={participo ? meu.bingo : undefined}
          className="w-[84px] flex-none rotate-[4deg] drop-shadow-md"
        />
      </div>
      {participo ? <Segmentos valor={valor} meta={d.meta} cor={pal.acento} className="mt-3.5" /> : null}
      <div className="mt-3.5 flex items-center justify-between gap-2 text-[12px]">
        <span className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0 -space-x-1.5">
            {pessoas.slice(0, 4).map((p) => (
              <span key={p.usuario_id} className="rounded-full border-2" style={{ borderColor: pal.fundo }}>
                <Avatar pessoa={p.pessoa ?? null} tamanho={24} />
              </span>
            ))}
          </span>
          <span className="min-w-0 truncate opacity-90">
            {nomes || `${n} ${n === 1 ? "participante" : "participantes"}`}
            {n > 3 ? ` + ${n - 3}` : ""}
          </span>
        </span>
        <span className="shrink-0 font-semibold" style={{ color: pal.acento }}>ver desafio ›</span>
      </div>
    </Link>
  );
}
