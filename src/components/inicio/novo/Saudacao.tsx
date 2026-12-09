"use client";

import { destacar } from "@/components/ui/Titulo";
import { usePerfil } from "@/lib/perfil-store";

/*
 * No lugar do título "início": uma saudação que muda com a hora e com o dia.
 * Fica a mesma durante o período, para não trocar a cada visita.
 */

type Frase = (nome: string) => string;

const MANHA: Frase[] = [
  (n) => `bom dia${n}`,
  () => "café e livro?",
  () => "cedo assim e já nos livros?",
];
const TARDE: Frase[] = [
  (n) => `oi${n}. cadê o livro?`,
  () => "pausa pra ler?",
  () => "e esse livro, hein?",
];
const NOITE: Frase[] = [
  (n) => `boa noite${n}`,
  () => "quem precisa dormir?",
  () => "luz baixa, livro aberto",
  () => "o que vamos ler hoje?",
];

export function saudacao(agora: Date, nome: string) {
  const primeiro = nome.trim().split(/\s+/)[0];
  const n = primeiro ? `, ${primeiro}` : "";
  const hora = agora.getHours();
  const dia = agora.getDay();
  if (hora >= 5 && hora < 18) {
    if (dia === 5 && hora >= 12) return "sextou com livro";
    if (dia === 0) return "domingo pede livro";
  }
  const lista = hora >= 5 && hora < 12 ? MANHA : hora >= 12 && hora < 18 ? TARDE : NOITE;
  return lista[agora.getDate() % lista.length](n);
}

export function Saudacao({ className = "" }: { className?: string }) {
  const nome = usePerfil((s) => s.nome);
  return <h1 className={`font-revista text-[24px] leading-tight text-ameixa ${className}`}>{destacar(saudacao(new Date(), nome))}</h1>;
}
