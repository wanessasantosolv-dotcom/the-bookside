"use client";

import { useId } from "react";
import { emLinhas, seloDo, siglaDe } from "@/lib/clube-artes";
import type { Opcao } from "@/lib/identidade";

/** o selo do tema com o nome (ou a sigla) do clube por cima */
export function SeloDoTema({ tema, n, nome, sigla, tamanho, className = "block" }: { tema?: string; n?: Opcao; nome: string; sigla?: string; tamanho: number; className?: string }) {
  const id = useId().replace(/\W/g, "");
  const { base, texto: t } = seloDo(tema, n);
  const curta = sigla?.trim() || siglaDe(nome);
  // nome comprido demais não se lê num selo: entra a sigla
  const modo = t.modo !== "initials" && nome.trim().length > 28 ? "initials" : t.modo;
  /** o maior tamanho em que o texto mais comprido ainda cabe */
  const cabe = (linhas: string[], largura: number, teto: number) => Math.min(teto, largura / (Math.max(1, ...linhas.map((l) => l.length)) * 0.68));

  let conteudo;
  if (modo === "initials") {
    // nos selos pensados para o nome, a sigla de reserva usa um tamanho que cabe no meio
    const corpo = cabe([curta], t.largura * 0.9, t.modo === "initials" ? t.tamanho : 80);
    conteudo = <text x={t.x} y={(t.modo === "arc" ? 120 : t.y) + corpo * 0.33} fontSize={corpo}>{curta}</text>;
  } else if (modo === "name") {
    const linhas = emLinhas(nome, t.linhas);
    const corpo = Math.min(cabe(linhas, t.largura * 0.82, t.tamanho * 0.8), t.altura / (linhas.length * 1.1));
    const passo = corpo * 1.06;
    conteudo = linhas.map((l, i) => (
      <text key={i} x={t.x} y={t.y - ((linhas.length - 1) * passo) / 2 + corpo * 0.34 + i * passo} fontSize={corpo}>{l}</text>
    ));
  } else {
    const [cima, baixo = ""] = emLinhas(nome, 2);
    const corpo = cabe([cima, baixo], 190, t.tamanho * 0.85);
    conteudo = (
      <>
        <defs>
          <path id={`${id}c`} d={t.cima} />
          <path id={`${id}b`} d={t.baixo} />
        </defs>
        <text fontSize={corpo}><textPath href={`#${id}c`} startOffset="50%">{cima}</textPath></text>
        {/* o de baixo desce para dentro do aro, com as letras em pé */}
        <text fontSize={corpo}><textPath href={`#${id}b`} startOffset="50%"><tspan dy={corpo * 0.55}>{baixo}</tspan></textPath></text>
      </>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 240 240" width={tamanho} height={tamanho} className={className}>
      <image href={base} width="240" height="240" />
      <g style={{ fontFamily: t.fonte, fontWeight: t.peso }} fill={t.cor} textAnchor="middle">{conteudo}</g>
    </svg>
  );
}
