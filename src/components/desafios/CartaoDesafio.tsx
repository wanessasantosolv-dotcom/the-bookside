"use client";
import Link from "next/link";
import { Avatar } from "@/components/social/Pessoas";
import { DesenhoDoTipo, idDoTipo, useIdentidade } from "@/components/desafios/Identidade";
import { Segmentos } from "@/components/desafios/Segmentos";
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
  const id = idDoTipo(d);
  const { classe, estilo } = useIdentidade(id);
  const meu = calcularProgresso(d, livros),
    valor = !participo ? 0 : d.meuParticipante?.concluido_em ? Math.max(d.meta, progressoTotal(d, meu.progresso)) : progressoTotal(d, meu.progresso),
    dias = diasRestantes(d.fim),
    n = d.numeroParticipantes ?? pessoas.length;
  const estado = prazoDoDesafio(d);
  const nomes = pessoas
    .slice(0, 3)
    .map((p) => (p.usuario_id === eu ? "você" : nomeDe(p.pessoa)))
    .join(", ");
  const unid = d.config?.filtro === "autor-novo" ? "autores novos" : unidade[d.tipo][d.meta === 1 ? 0 : 1];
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
    <Link href={`/desafios/${d.id}`} className={`${classe} flex h-full flex-col rounded-[28px] p-5`} style={estilo}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px]">{prazo}{d.solicitacaoPendente ? " · esperando aprovação" : ""}</p>
          <p className="mt-1 line-clamp-2 font-accent text-[24px] leading-[1.12] italic">{d.titulo}</p>
        </div>
        <DesenhoDoTipo id={id} className="h-[60px] w-auto flex-none" />
      </div>
      <p className="mt-3 flex items-baseline gap-1.5"><b className="text-[34px] leading-none font-semibold tracking-[-.04em]">{num(participo ? valor : d.meta)}</b><span className="text-[14px]">{participo && valor > d.meta ? `${unid}, a meta era ${num(d.meta)}` : `${participo ? `de ${num(d.meta)} ` : ""}${unid}`}</span></p>
      {participo ? <Segmentos valor={valor} meta={d.meta} cor="var(--marca)" className="mt-3" /> : null}
      <div className="mt-auto flex items-center gap-2 pt-4 text-[13px]">
        {pessoas.length ? <span className="flex flex-none -space-x-2">{pessoas.slice(0, 4).map((p) => <Avatar key={p.usuario_id} pessoa={p.pessoa ?? null} tamanho={26} />)}</span> : null}
        <span className="min-w-0 truncate">{nomes ? `${nomes}${n > 3 ? ` e mais ${n - 3}` : ""}` : `${n} ${n === 1 ? "pessoa" : "pessoas"}`}{visibilidadeDe(d) === "privado" ? "" : ` · ${nomesDeVisibilidade[visibilidadeDe(d)]}`}</span>
      </div>
    </Link>
  );
}
