"use client";

import Link from "next/link";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { calcularProgresso, diasRestantes, meusDesafios, modelos, progressoTotal, unidade } from "@/lib/desafios";
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta, useMeuId } from "@/lib/social";

/* O desafio no início: o selo, quanto falta e o prazo. Mostra o que termina primeiro. */

const BORDO = "#75132c";
const caixa = "flex items-center gap-3 rounded-2xl bg-[#f1dfa0] px-3.5 py-2.5 lg:max-w-[440px] text-[#38252c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo";
const num = (n: number) => n.toLocaleString("pt-BR");

export function CartaoDesafio() {
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const consulta = useConsulta(meusDesafios, [eu]);
  const dados = consulta.dados;
  if (consulta.carregando && !dados) return <div aria-busy className="h-[70px] animate-pulse rounded-2xl bg-creme-quente" />;

  // já vêm ordenados pelo fim do prazo
  const ativos = (dados?.desafios ?? []).filter(
    (d) => dados?.participo.has(d.id) && diasRestantes(d.fim) >= 0 && !dados.participantes.find((p) => p.desafio_id === d.id && p.usuario_id === eu)?.concluido_em,
  );
  const d = ativos[0];

  if (!d) {
    return (
      <Link href="/desafios" className={caixa}>
        <span className="w-[40px] flex-none -rotate-[5deg]">{consulta.erro ? null : <SeloIlustrado d={modelos[1]} />}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-revista text-[16px] leading-tight">{consulta.erro ? "seus desafios" : "topa um desafio?"}</span>
          <span className="mt-0.5 block text-[12px]">{consulta.erro ? "ver os desafios de leitura" : "escolha um selo pra conquistar"}</span>
        </span>
      </Link>
    );
  }

  const meu = calcularProgresso(d, livros);
  const total = progressoTotal(d, meu.progresso);
  const p = Math.max(0, Math.min(100, Math.round((total / Math.max(1, d.meta)) * 100)));
  const dias = diasRestantes(d.fim);
  const prazo = dias <= 0 ? "último dia" : dias === 1 ? "falta 1 dia" : `faltam ${dias} dias`;
  const outros = ativos.length - 1;
  return (
    <Link href={outros ? "/desafios" : `/desafios/${d.id}`} className={caixa}>
      <span className="w-[40px] flex-none -rotate-[5deg]"><SeloIlustrado d={d} progresso={total} marcadas={meu.bingo} /></span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 font-revista text-[16px] leading-tight">{d.titulo}</span>
        <span className="mt-0.5 block text-[12px]">{num(total)} de {num(d.meta)} {unidade[d.tipo][d.meta === 1 ? 0 : 1]} · {prazo}</span>
        <span role="progressbar" aria-label="progresso do desafio" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} className="relative mx-2 mt-2.5 mb-1 block h-[3px] rounded-full bg-[#75132c]/20">
          <span className="block h-full rounded-full" style={{ width: `${p}%`, background: BORDO }} />
          <span aria-hidden className="absolute top-1/2 -translate-1/2" style={{ left: `${p}%`, color: BORDO }}><Estrela className="size-3.5" /></span>
        </span>
        {outros ? <span className="mt-1 block text-[12px] font-semibold text-[#75132c]">+ {outros} {outros === 1 ? "desafio" : "desafios"}</span> : null}
      </span>
    </Link>
  );
}
