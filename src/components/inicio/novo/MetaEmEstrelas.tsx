"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Conta } from "@/components/Conta";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";
import css from "./MetaEmEstrelas.module.css";

/** acima disso as estrelas virariam pontinhos: cada uma passa a valer mais de um livro */
const MAXIMO = 90;

/** o ano em estrelinhas: uma acesa por livro lido, e as apagadas que faltam para a meta */
export function MetaEmEstrelas() {
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const ano = new Date().getFullYear();
  const total = useMemo(() => concluidasNoAno(livros, ano).length, [livros, ano]);
  const alvo = meta && meta > 0 ? meta : null;
  const vagas = Math.min(MAXIMO, Math.max(alvo ?? 12, total));
  const inteiro = Math.max(alvo ?? 12, total);
  const cheias = total ? Math.max(1, Math.floor((total / inteiro) * vagas)) : 0;
  const faltam = alvo ? Math.max(0, alvo - total) : 0;
  const recado = !alvo ? "definir meta" : faltam ? `${faltam === 1 ? "falta" : "faltam"} ${faltam}` : "meta batida!";
  const tamanho = vagas <= 24 ? "size-6" : vagas <= 60 ? "size-5" : "size-4";
  return (
    <Link
      href="/numeros"
      aria-label={`${total} ${total === 1 ? "livro" : "livros"} em ${ano}${alvo ? `, meta de ${alvo}` : ""}. ver jornada`}
      className="block min-w-0 rounded-3xl bg-creme-quente p-4 text-ameixa transition-transform duration-200 active:scale-[.98] motion-reduce:transition-none"
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[17px] font-semibold"><Conta valor={total} /> {total === 1 ? "livro" : "livros"} <em className="font-accent font-normal">{alvo ? `de ${alvo}` : `em ${ano}`}</em></span>
        <span className={`text-[13px] ${alvo && faltam ? "text-cinza" : "font-semibold text-bordo"}`}>{recado}</span>
      </span>
      <span aria-hidden className="mt-3 flex flex-wrap gap-2">
        {Array.from({ length: vagas }, (_, i) => <Estrela key={i} className={`${tamanho} ${i < cheias ? css.acesa : css.apagada}`} />)}
      </span>
    </Link>
  );
}
