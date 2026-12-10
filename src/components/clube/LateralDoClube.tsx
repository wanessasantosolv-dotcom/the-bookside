"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { selos, useDadosDoClube } from "@/components/clube/Conquistas";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { ConviteDoClube } from "@/components/clube/ConviteDoClube";
import { emOrdem } from "@/components/clube/QuemFazOClube";
import { ResumoDoClube } from "@/components/clube/ResumoDoClube";
import { Avatar } from "@/components/social/Pessoas";
import { Selo } from "@/components/desafios/Selo";
import { conviteVencido, novoCodigo } from "@/lib/clubes";

/* Os cartões pequenos da lateral, junto do calendário: encontro, próximas leituras, quem faz o clube e os selos. */

const cartao = "rounded-[22px] bg-creme-quente p-4";
const titulo = "font-revista text-[18px] text-ameixa italic";

function Pessoas() {
  const { clube, membros, livros, eu, organizo, recarregar } = useClube();
  const [convidando, setConvidando] = useState(false);
  const fechar = useCallback(() => setConvidando(false), []);
  const vencido = conviteVencido(clube);
  return (
    <section aria-label="quem faz o clube" className={cartao}>
      <p className={titulo}>quem faz o clube</p>
      <ul className="mt-2.5 grid grid-cols-4 gap-x-1.5 gap-y-2.5 text-center">
        {emOrdem(membros, eu).map((m) => (
          <li key={m.usuario_id} className="flex min-w-0 flex-col items-center">
            <Avatar pessoa={m.pessoa} tamanho={40} />
            <span className="mt-1 w-full truncate text-[11px] text-ameixa">{m.usuario_id === eu ? "você" : (nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém").toLowerCase()}</span>
          </li>
        ))}
        {!vencido || organizo ? (
          <li>
            <button
              type="button"
              onClick={async () => {
                if (!vencido) return setConvidando(true);
                await novoCodigo(clube.id).catch(() => {});
                recarregar();
              }}
              className="flex w-full flex-col items-center text-bordo"
            >
              <span aria-hidden className="grid size-10 place-items-center rounded-full border border-dashed border-bordo/40 text-[18px]">+</span>
              <span className="mt-1 text-[11px] font-semibold">{vencido ? "convite" : "chamar"}</span>
            </button>
          </li>
        ) : null}
      </ul>
      {convidando ? <ConviteDoClube nome={clube.nome} codigo={clube.codigo} livros={livros} fechar={fechar} /> : null}
    </section>
  );
}

function Selos() {
  const { clube, membros, livros, encontros } = useClube();
  const d = useDadosDoClube();
  if (!d) return null;
  const lista = selos(clube, membros, livros, encontros, d);
  const ganhos = lista.filter((s) => s.valor >= s.meta);
  // os conquistados primeiro; o resto completa a fileira com o que vem pela frente
  const mostra = [...ganhos, ...lista.filter((s) => s.valor < s.meta)].slice(0, 4);
  return (
    <section aria-label="selos do clube" className={cartao}>
      <div className="flex items-baseline justify-between gap-2">
        <p className={titulo}>selos do clube</p>
        <Link href={`/clubes/${clube.id}/conquistas`} className="text-[12px] font-semibold text-bordo">{ganhos.length} de {lista.length} ›</Link>
      </div>
      <ul className="mt-2.5 grid grid-cols-4 gap-1.5">
        {mostra.map((s) => {
          const ganhou = s.valor >= s.meta;
          return (
            <li key={s.id} title={`${s.nome}${ganhou ? "" : ` · ${s.como.toLowerCase()}`}`} className={`flex justify-center ${ganhou ? "" : "opacity-45 grayscale"}`}>
              <Selo tipo={s.tipo} numero={s.numero} rotulo={s.rotulo} cor={s.cor} estado={ganhou ? "concluido" : "encerrado"} tamanho={52} />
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
      <Pessoas />
      <Selos />
    </>
  );
}
