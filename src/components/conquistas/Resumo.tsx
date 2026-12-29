"use client";

import Link from "next/link";
import { Figurinha } from "@/components/conquistas/Figurinha";
import { Titulo } from "@/components/ui/Titulo";
import lavado from "@/components/ui/Lavado.module.css";
import type { Serie } from "@/lib/conquistas";
import { usePerfil } from "@/lib/perfil-store";

/*
 * O resumo das conquistas na aba do perfil: o próximo selo em destaque, os dois
 * que vêm depois e a fileira dos ganhos. A coleção inteira fica em /conquistas.
 */

// recordes de um livro só, de um dia ou de uma sequência não avançam a cada leitura
const NAO_ACUMULA = new Set(["tijolo", "maratona", "sequencia", "retomada", "fora-bolha"]);
const COM_LEITURA = new Set(["lidos", "paginas", "sequencia", "primeiro-progresso", "maratona", "tijolo"]);
const COM_RESENHA = new Set(["resenhas", "fichas"]);

const peso = (c: Serie) => (c.proxima!.alvo > 1 && !NAO_ACUMULA.has(c.id) ? 1 + c.proxima!.valor / c.proxima!.alvo : 0);

export function ResumoConquistas({ itens, abrir }: { itens: Serie[]; abrir: (id: string) => void }) {
  const lendo = usePerfil((s) => s.livros.find((l) => !l.status || l.status === "lendo")?.id);
  const fila = itens.filter((c) => c.proxima).sort((a, b) => peso(b) - peso(a));
  const [destaque, ...resto] = fila;
  const ganhas = itens.filter((c) => c.ganhos);
  const total = ganhas.reduce((n, c) => n + c.ganhos, 0);
  return (
    <div className="space-y-6">
      {destaque ? <Destaque c={destaque} abrir={abrir} lendo={lendo} /> : null}
      {resto.length ? (
        <section aria-labelledby="t-quase">
          <Titulo id="t-quase" destaque="lá">quase lá</Titulo>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2">
            {resto.slice(0, 2).map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => abrir(c.id)} className="flex w-full items-center gap-4 text-left">
                  <Figurinha id={c.id} vaga={!c.ganhos} className="w-16 flex-none" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{c.titulo}</span>
                    <span className="mt-1 block text-[12px] text-cinza">{c.proxima!.falta || c.proxima!.como}</span>
                    {conta(c) ? <Barra c={c} className="mt-2 text-bordo" /> : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="t-selos">
        <div className="flex items-baseline justify-between gap-3">
          <Titulo id="t-selos">seus selos</Titulo>
          <Link href="/conquistas" className="flex min-h-11 items-center text-[13px] font-semibold text-bordo">{total ? `ver os ${total}` : "ver todos"}</Link>
        </div>
        {ganhas.length ? (
          <ul className="mt-1 grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8">
            {ganhas.slice(0, 16).map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => abrir(c.id)} aria-label={c.titulo} className="block w-full"><Figurinha id={c.id} className="w-full" /></button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1 text-[13px] text-cinza">o primeiro está a caminho.</p>}
      </section>
    </div>
  );
}

/** só o que soma a cada leitura tem barra */
const conta = (c: Serie) => c.proxima!.alvo > 1 && !NAO_ACUMULA.has(c.id);
function Barra({ c, className = "" }: { c: Serie; className?: string }) {
  return <span aria-hidden className={`block h-1.5 overflow-hidden rounded-full bg-current/20 ${className}`}><span className="block h-full rounded-full bg-current" style={{ width: `${Math.floor((c.proxima!.valor / c.proxima!.alvo) * 100)}%` }} /></span>;
}

function Destaque({ c, abrir, lendo }: { c: Serie; abrir: (id: string) => void; lendo?: string }) {
  const p = c.proxima!;
  const rotulo = COM_LEITURA.has(c.id) ? "registrar leitura" : COM_RESENHA.has(c.id) ? "escrever resenha" : null;
  const href = COM_LEITURA.has(c.id) ? (lendo ? `/livro/${lendo}/progresso` : "/descobrir") : "/perfil?aba=resenhas";
  return (
    <section aria-label="próximo selo" className={`${lavado.amarelo} rounded-3xl p-4`}>
      <button type="button" onClick={() => abrir(c.id)} className="flex w-full items-center gap-4 text-left">
        <Figurinha id={c.id} grande className="w-24 flex-none" />
        <span className="min-w-0 flex-1">
          <span className="block text-[12px]">o próximo</span>
          <span className="mt-1 block text-[20px] leading-tight font-semibold">{c.titulo}</span>
          <span className="mt-1 block text-[13px]">{p.falta || p.como}</span>
          {conta(c) ? <Barra c={c} className="mt-3" /> : null}
        </span>
      </button>
      {rotulo ? <Link href={href} className="mt-4 flex min-h-11 items-center justify-center rounded-full bg-bordo text-[13px] font-semibold text-creme">{rotulo}</Link> : null}
    </section>
  );
}
