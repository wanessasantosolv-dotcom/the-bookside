"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Conta } from "@/components/Conta";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { corDoLivro } from "@/lib/cores";
import { useCorDaCapa } from "@/lib/corDaCapa";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import css from "./MetaNaPrateleira.module.css";

const ALTURAS = [86, 97, 78, 100, 90, 82, 94];
/** acima disso as lombadas ficariam finas demais: cada uma passa a valer mais de um livro */
const MAXIMO = 40;

function Lombada({ livro, altura }: { livro: LivroSalvo; altura: number }) {
  const cor = useCorDaCapa(livro.capa) ?? corDoLivro(livro.id);
  return <i className="min-w-0 max-w-4 flex-1 rounded-t-[3px] shadow-[inset_0_0_0_1px_rgba(128,100,90,.22)]" style={{ height: `${altura}%`, background: cor }} />;
}

/** o ano numa prateleira: uma lombada por livro lido, na cor da capa, e as vagas que faltam para a meta */
export function MetaNaPrateleira({ className = "" }: { className?: string }) {
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const ano = new Date().getFullYear();
  const lidos = useMemo(() => [...concluidasNoAno(livros, ano)].sort((a, b) => (a.lidoEm ?? "").localeCompare(b.lidoEm ?? "")), [livros, ano]);
  const total = lidos.length;
  const alvo = meta && meta > 0 ? meta : null;
  const vagas = Math.min(MAXIMO, alvo ?? Math.max(total, 12));
  const cheias = alvo ? Math.min(vagas, total ? Math.max(1, Math.floor((total / alvo) * vagas)) : 0) : Math.min(vagas, total);
  const faltam = alvo ? Math.max(0, alvo - total) : 0;
  const recado = !alvo ? "definir meta" : faltam ? `${faltam === 1 ? "falta" : "faltam"} ${faltam}` : "meta batida!";
  return (
    <Link
      href="/numeros"
      aria-label={`${total} ${total === 1 ? "livro" : "livros"} em ${ano}${alvo ? `, meta de ${alvo}` : ""}. ver jornada`}
      className={`${css.cartao} block min-w-0 rounded-3xl bg-creme-quente p-4 text-ameixa transition-transform duration-200 active:scale-[.98] motion-reduce:transition-none ${className}`}
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[17px] font-semibold"><Conta valor={total} /> {total === 1 ? "livro" : "livros"} {alvo ? <em className="font-accent font-normal">de {alvo}</em> : <em className="font-accent font-normal">em {ano}</em>}</span>
        <span className={`text-[13px] ${alvo ? "text-cinza" : "font-semibold text-bordo"}`}>{recado}</span>
      </span>
      <span aria-hidden className="mt-1 block">
        {/* a meta: a estrela sobre a última vaga */}
        <span className="flex h-5 justify-end">{alvo ? <Estrela className="size-4" cor="var(--estrela)" /> : null}</span>
        <span className="flex h-14 items-end gap-0.5 px-1">
          {Array.from({ length: vagas }, (_, i) => {
            const altura = ALTURAS[i % 7];
            if (i >= cheias) return <i key={i} className="min-w-0 max-w-4 flex-1 rounded-t-[3px] border border-b-0 border-dashed border-cinza/45" style={{ height: `${altura}%` }} />;
            return <Lombada key={i} livro={lidos[cheias >= total ? i : Math.floor((i * total) / cheias)]} altura={altura} />;
          })}
        </span>
        <span className={`${css.tabua} -mx-1 block h-2 rounded-[3px]`} />
      </span>
    </Link>
  );
}
