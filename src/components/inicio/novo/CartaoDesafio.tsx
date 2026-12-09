"use client";

import Link from "next/link";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { calcularProgresso, diasRestantes, meusDesafios, modelos, progressoTotal, unidade } from "@/lib/desafios";
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta, useMeuId } from "@/lib/social";

/* A cartela de selos, logo abaixo de quem os amigos estão lendo: os conquistados
 * colados, o desafio da vez se desenhando e, sem nenhum, o álbum esperando. */

const num = (n: number) => n.toLocaleString("pt-BR");
const linha = "flex items-center gap-3 border-t border-dashed border-cinza/35 pt-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo";
const lugar = "block w-[34px] flex-none";

export function CartaoDesafio() {
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const consulta = useConsulta(meusDesafios, [eu]);
  const dados = consulta.dados;
  if (consulta.carregando && !dados) return <div aria-busy className="h-[56px] animate-pulse rounded-2xl bg-creme-quente" />;

  const meus = (dados?.desafios ?? []).filter((d) => dados?.participo.has(d.id));
  const concluidoEm = (id: string) => dados?.participantes.find((p) => p.desafio_id === id && p.usuario_id === eu)?.concluido_em;
  // já vêm ordenados pelo fim do prazo
  const ativos = meus.filter((d) => diasRestantes(d.fim) >= 0 && !concluidoEm(d.id));
  const colados = meus.filter((d) => concluidoEm(d.id)).sort((a, b) => concluidoEm(b.id)!.localeCompare(concluidoEm(a.id)!));
  const d = ativos[0];

  if (!d && !colados.length) {
    return (
      <Link href="/desafios" className={linha}>
        <span aria-hidden className="flex flex-none gap-2">
          {modelos.slice(0, 3).map((m) => (
            <span key={m.id} className={`${lugar} opacity-30`}>{consulta.erro ? null : <SeloIlustrado d={m} />}</span>
          ))}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="flex items-center gap-1.5 font-revista text-[15px] text-bordo italic"><Estrela className="size-3.5" />{consulta.erro ? "seus desafios" : "seu álbum tá vazio"}</span>
          <span className="mt-0.5 block text-[12.5px] font-semibold text-bordo">{consulta.erro ? "ver os desafios →" : "colar o primeiro selo →"}</span>
        </span>
      </Link>
    );
  }

  const meu = d ? calcularProgresso(d, livros) : null;
  const total = d && meu ? progressoTotal(d, meu.progresso) : 0;
  const dias = d ? diasRestantes(d.fim) : 0;
  const prazo = dias <= 0 ? "último dia" : dias === 1 ? "falta 1 dia" : `faltam ${dias} dias`;
  const antigos = colados.slice(0, d ? 2 : 3);
  const vagas = Math.max(0, 3 - antigos.length - (d ? 1 : 0));
  return (
    <Link href={d && ativos.length === 1 ? `/desafios/${d.id}` : "/desafios"} className={linha}>
      <span aria-hidden className="flex flex-none gap-2">
        {antigos.map((c) => (
          <span key={c.id} className={`${lugar} -rotate-3`}><SeloIlustrado d={c} /></span>
        ))}
        {d && meu ? <span className={`${lugar} rotate-3`}><SeloIlustrado d={d} progresso={total} marcadas={meu.bingo} /></span> : null}
        {Array.from({ length: vagas }, (_, i) => (
          <span key={i} className={`${lugar} grid h-[42px] place-items-center rounded-[3px] border-[1.5px] border-dashed border-cinza/45 text-cinza/45`}><Estrela className="size-4" /></span>
        ))}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        {d ? (
          <>
            <span className="line-clamp-1 font-revista text-[15px]">{d.titulo}</span>
            <span className="mt-0.5 block text-[12px] text-cinza">{num(total)} de {num(d.meta)} {unidade[d.tipo][d.meta === 1 ? 0 : 1]} · {prazo}{ativos.length > 1 ? ` · +${ativos.length - 1}` : ""}</span>
          </>
        ) : (
          <>
            <span className="block text-[13px]">{colados.length} {colados.length === 1 ? "selo colado" : "selos colados"}</span>
            <span className="mt-0.5 block text-[12.5px] font-semibold text-bordo">pegar o próximo →</span>
          </>
        )}
      </span>
    </Link>
  );
}
