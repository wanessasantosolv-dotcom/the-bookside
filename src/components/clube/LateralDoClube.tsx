"use client";

import Link from "next/link";
import { selos, useDadosDoClube } from "@/components/clube/Conquistas";
import { useClube } from "@/components/clube/Contexto";
import { ResumoDoClube } from "@/components/clube/ResumoDoClube";
import { Selo } from "@/components/desafios/Selo";

/* Os cartões pequenos da lateral, junto do calendário: encontro, próximas leituras e selos. Cabem na tela, sem rolagem. */

// em tela baixa os selos saem, para nada precisar rolar
const cartao = "rounded-[18px] bg-creme-quente px-3.5 py-3 [@media(max-height:739px)]:hidden";
const titulo = "font-revista text-[16px] text-ameixa italic";

function Selos() {
  const { clube, membros, livros, encontros } = useClube();
  const d = useDadosDoClube();
  if (!d) return null;
  const lista = selos(clube, membros, livros, encontros, d);
  const ganhos = lista.filter((s) => s.valor >= s.meta);
  // os conquistados primeiro; o resto completa a fileira com o que vem pela frente
  const mostra = [...ganhos, ...lista.filter((s) => s.valor < s.meta)].slice(0, 4);
  return (
    <section aria-label="selos do clube" className={`${cartao} flex flex-col`}>
      <div className="flex items-baseline justify-between gap-2">
        <p className={titulo}>selos do clube</p>
        <Link href={`/clubes/${clube.id}/conquistas`} className="text-[12px] font-semibold text-bordo">{ganhos.length} de {lista.length} ›</Link>
      </div>
      <ul className="mt-1.5 grid flex-1 grid-cols-4 content-center gap-1.5">
        {mostra.map((s) => {
          const ganhou = s.valor >= s.meta;
          return (
            <li key={s.id} title={`${s.nome}${ganhou ? "" : ` · ${s.como.toLowerCase()}`}`} className={`flex justify-center ${ganhou ? "" : "opacity-45 grayscale"}`}>
              <Selo tipo={s.tipo} numero={s.numero} rotulo={s.rotulo} cor={s.cor} estado={ganhou ? "concluido" : "encerrado"} tamanho={44} />
              <span className="sr-only">{s.nome}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function LateralDoClube() {
  return (
    <>
      <ResumoDoClube lateral />
      <Selos />
    </>
  );
}
