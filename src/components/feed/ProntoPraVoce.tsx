"use client";

import Link from "next/link";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { anoDaRetrospectiva, mesDoReview } from "@/lib/numeros";
import { concluidasNoAno } from "@/lib/leituras";
import { livrosDoMes } from "@/lib/journal";
import { usePerfil } from "@/lib/perfil-store";

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/**
 * No feed, um destaque quando algo fica pronto: a retrospectiva do ano
 * (penúltima semana do ano até janeiro) e o review do mês (penúltimo dia + uma semana).
 */
export function ProntoPraVoce() {
  const livros = usePerfil((s) => s.livros);
  const review = mesDoReview();
  const agora = new Date();
  const ano = anoDaRetrospectiva(agora) ?? (agora.getMonth() === 11 ? agora.getFullYear() : null);
  if (!review && ano === null) return null;
  const cartoes = [];
  if (ano !== null) {
    const lidos = concluidasNoAno(livros, ano);
    if (lidos.length) cartoes.push(
      <Link key="ano" href={`/retrospectivas/${ano}`} className="inverso block rounded-2xl bg-[#75132c] p-5 text-[#f6f0e5]">
        <span className="block text-[12px] font-semibold text-[#f1dfa0]">{ano === agora.getFullYear() ? "retrospectiva · até agora" : "retrospectiva anual"}</span>
        <span className="mt-1 block font-revista text-[26px] leading-tight italic">seu {ano} em livros</span>
        <span className="mt-1 block text-[13px]">{lidos.length} {lidos.length === 1 ? "livro lido" : "livros lidos"}</span>
        <Capas livros={lidos} />
        <span className="mt-4 inline-block text-[14px] font-semibold text-[#f1dfa0]">ver retrospectiva e criar story →</span>
      </Link>
    );
  }

  if (review) {
    const chave = `${review.ano}-${String(review.mes + 1).padStart(2, "0")}`;
    const doMes = livrosDoMes(livros, chave).filter(l => l.concluido);
    cartoes.push(
      <Link
        key="mes"
        href={`/retrospectivas/${chave}`}
        className="group block rounded-xl border border-bordo/30 bg-rosa-fundo p-5 lg:rounded-[6px]"
      >
        <span className="block text-[10px] font-semibold tracking-[.2em] text-bordo uppercase">
          pronto ✦ review do mês
        </span>
        <span className="mt-1 block font-display text-[22px] leading-tight font-semibold italic text-ameixa lg:font-revista lg:font-normal">
          seu {MESES[review.mes]} em revista
        </span>
        <span className="mt-0.5 block text-[13px] text-cinza">
          {doMes.length
            ? `${doMes.length} ${doMes.length === 1 ? "livro terminado" : "livros terminados"} · vire um story`
            : "nenhum livro terminado neste mês — ainda dá tempo ✦"}
        </span>
        <Capas livros={doMes} clara />
        <span className="mt-3 inline-block text-[12px] font-bold tracking-[.1em] text-bordo uppercase">
          ver e criar story →
        </span>
      </Link>,
    );
  }

  return cartoes.length ? <div className="space-y-3">{cartoes}</div> : null;
}

function Capas({
  livros,
  clara,
}: {
  livros: { id: string; titulo: string; capa?: string }[];
  clara?: boolean;
}) {
  if (!livros.length) return null;
  return (
    <span className="relative mt-3 flex gap-1.5">
      {livros.slice(0, 7).map((l, i) => (
        <CapaLivro
          key={`${l.id}-${i}`}
          titulo={l.titulo}
          capa={l.capa}
          cor={corDoLivro(l.id)}
          className={`w-9 flex-none [&>span:last-child]:hidden ${i % 2 ? "rotate-2" : "-rotate-2"} ${clara ? "" : "shadow-[0_6px_12px_-6px_rgba(0,0,0,.6)]"}`}
        />
      ))}
      {livros.length > 7 ? (
        <span
          className={`self-center text-xs font-semibold ${clara ? "text-bordo" : "text-rosa-claro"}`}
        >
          +{livros.length - 7}
        </span>
      ) : null}
    </span>
  );
}
