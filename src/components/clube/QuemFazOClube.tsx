"use client";

import { useCallback, useState } from "react";
import { ranking, useDadosDoClube } from "@/components/clube/Conquistas";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { ConviteDoClube } from "@/components/clube/ConviteDoClube";
import { Avatar } from "@/components/social/Pessoas";
import { conviteVencido, novoCodigo, type Membro } from "@/lib/clubes";

/** em que pé a pessoa está no livro atual */
export function ondeEsta(numero: number | null | undefined, status: string | null | undefined, total: number | null | undefined) {
  if (status === "terminei") return "terminou ★";
  if (!numero) return "não começou";
  return total ? `lendo: ${Math.min(100, Math.round((numero / total) * 100))}%` : `lendo: pág. ${numero}`;
}

export function emOrdem(membros: Membro[], eu: string | null | undefined) {
  // eu primeiro, depois quem organiza
  return [...membros].sort(
    (a, b) => Number(b.usuario_id === eu) - Number(a.usuario_id === eu) || Number(b.papel !== "membro") - Number(a.papel !== "membro") || a.entrou_em.localeCompare(b.entrou_em),
  );
}

export function QuemFazOClube() {
  const { clube, membros, livros, eu, organizo, recarregar } = useClube();
  const d = useDadosDoClube();
  const linhas = d ? ranking(membros, livros, d, null) : [];
  const [convidando, setConvidando] = useState(false);
  const fechar = useCallback(() => setConvidando(false), []);
  const vencido = conviteVencido(clube);

  return (
    <section id="membros" className="mt-8 scroll-mt-24 rounded-[22px] bg-rosa-fundo/60 p-5">
      <p className="font-revista text-[22px] text-bordo italic">quem faz o clube</p>
      <ul className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {emOrdem(membros, eu).map((m) => {
          // aqui é sobre a pessoa no clube, não o andamento do livro (isso fica na leitura)
          const juntos = linhas.find((l) => l.m.usuario_id === m.usuario_id)?.leituras ?? 0;
          const historia = juntos ? `${juntos} ${juntos === 1 ? "livro" : "livros"} com o clube` : `chegou em ${new Date(m.entrou_em).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}`;
          const miolo = (
            <>
              <Avatar pessoa={m.pessoa} tamanho={52} />
              <span className="mt-2 block w-full truncate text-[13px] font-semibold text-ameixa">{m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém"}</span>
              {d ? <span className="block w-full text-[11px] leading-tight text-cinza">{historia}</span> : null}
              {m.papel !== "membro" ? <span className="mt-1 rounded-pill bg-bordo px-2 py-0.5 text-[10px] font-semibold text-creme">{m.papel === "moderadora" ? "modera" : "organiza"}</span> : null}
            </>
          );
          return (
            <li key={m.usuario_id}>
              <div className="flex h-full w-full flex-col items-center rounded-2xl bg-creme px-2 py-3 text-center">{miolo}</div>
            </li>
          );
        })}
        {!vencido || organizo ? (
          <li>
            <button
              type="button"
              onClick={async () => {
                if (!vencido) return setConvidando(true);
                await novoCodigo(clube.id).catch(() => {});
                recarregar();
              }}
              className="flex h-full min-h-[118px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-bordo/40 px-2 py-3 text-bordo"
            >
              <span aria-hidden className="text-[26px] leading-none">+</span>
              <span className="mt-1 text-[13px] font-semibold">{vencido ? "gerar convite" : "chamar"}</span>
            </button>
          </li>
        ) : null}
      </ul>
      {!vencido ? (
        <p className="mt-3 text-center text-[12.5px] text-cinza">
          código do clube <span className="ml-1 font-mono text-[15px] tracking-[.2em] text-bordo">{clube.codigo}</span>
        </p>
      ) : null}
      {convidando ? <ConviteDoClube nome={clube.nome} codigo={clube.codigo} livros={livros} fechar={fechar} /> : null}
    </section>
  );
}
