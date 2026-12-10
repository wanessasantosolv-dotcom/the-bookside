"use client";

import { useCallback, useState } from "react";
import { ranking, useDadosDoClube } from "@/components/clube/Conquistas";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { ConviteDoClube } from "@/components/clube/ConviteDoClube";
import { extrasDoRetrato, jeitinhos } from "@/components/clube/retrato";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import { conviteVencido, novoCodigo, type Membro } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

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

const FUNDOS = ["bg-[color-mix(in_srgb,var(--color-bordo)_12%,var(--color-creme-quente))]", "bg-rosa-claro/50", "bg-manteiga/40"];
const GIRO = ["-rotate-2", "rotate-[1.5deg]", "-rotate-1"];

/** as figurinhas do clube: cada pessoa com o seu jeitinho de ler */
export function QuemFazOClube({ ano }: { ano: number | null }) {
  const { clube, membros, livros, eu, organizo, recarregar } = useClube();
  const d = useDadosDoClube();
  const extras = useConsulta(() => extrasDoRetrato(clube.id, membros, livros, ano), [clube.id, membros.length, livros.length, ano]);
  const linhas = d ? ranking(membros, livros, d, null) : [];
  const jeitos = d && extras.dados && membros.length > 1 ? jeitinhos(membros, livros, d, extras.dados, ano) : [];
  const [convidando, setConvidando] = useState(false);
  const fechar = useCallback(() => setConvidando(false), []);
  const vencido = conviteVencido(clube);

  return (
    <section id="membros" className="mt-3 scroll-mt-24 rounded-[22px] bg-creme-quente px-4 py-4">
      <p className="font-revista text-[20px] text-ameixa italic">as figurinhas do clube</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {emOrdem(membros, eu).map((m, i) => {
          const juntos = linhas.find((l) => l.m.usuario_id === m.usuario_id)?.leituras ?? 0;
          const historia = juntos ? `${juntos} ${juntos === 1 ? "livro" : "livros"} com o clube` : `chegou em ${new Date(m.entrou_em).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}`;
          const jeito = jeitos.find((j) => j.m.usuario_id === m.usuario_id);
          return (
            <li key={m.usuario_id} className={`flex flex-col rounded-2xl bg-white p-1.5 text-center shadow-md ${GIRO[i % GIRO.length]}`}>
              <div className={`relative grid h-[92px] place-items-center rounded-xl ${FUNDOS[i % FUNDOS.length]}`}>
                <Avatar pessoa={m.pessoa} tamanho={56} />
                <Estrela className="absolute top-1.5 right-1.5 size-3.5 text-bordo" />
                {m.papel !== "membro" ? <span className="absolute top-1.5 left-1.5 rounded-pill bg-bordo px-1.5 py-0.5 text-[9px] font-semibold text-creme">{m.papel === "moderadora" ? "modera" : "organiza"}</span> : null}
              </div>
              <div className="flex flex-1 flex-col px-1 pt-1.5 pb-1">
                <p className="truncate text-[13px] font-semibold text-tinta">{m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém"}</p>
                {jeito ? (
                  <>
                    <p className="font-revista text-[16px] leading-tight text-bordo italic">{jeito.nome}</p>
                    <p className="mt-1 text-[11px] leading-snug text-cinza">{jeito.detalhe}</p>
                  </>
                ) : null}
                {d ? <p className="mt-auto border-t border-linha pt-1.5 text-[11px] text-cinza">{historia}</p> : null}
              </div>
            </li>
          );
        })}
        {!vencido || organizo ? (
          <li className="flex">
            <button
              type="button"
              onClick={async () => {
                if (!vencido) return setConvidando(true);
                await novoCodigo(clube.id).catch(() => {});
                recarregar();
              }}
              className="flex min-h-[150px] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-linha px-2 py-3 text-bordo"
            >
              <span aria-hidden className="text-[26px] leading-none">+</span>
              <span className="mt-1 text-[13px] font-semibold">{vencido ? "gerar convite" : "chamar"}</span>
            </button>
          </li>
        ) : null}
      </ul>
      {!vencido ? (
        <p className="mt-4 text-center text-[12.5px] text-cinza">
          código do clube <span className="ml-1 font-mono text-[15px] tracking-[.2em] text-bordo">{clube.codigo}</span>
        </p>
      ) : null}
      {convidando ? <ConviteDoClube nome={clube.nome} codigo={clube.codigo} livros={livros} fechar={fechar} /> : null}
    </section>
  );
}
