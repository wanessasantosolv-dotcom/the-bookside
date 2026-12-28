"use client";

import Link from "next/link";
import { Figurinha } from "@/components/conquistas/Figurinha";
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
const cartao = "rounded-3xl bg-[var(--color-creme-quente)]";
const botao = "flex min-h-12 w-full items-center gap-3 rounded-full bg-creme p-1 text-left text-[15px] font-bold text-bordo";

export function ResumoConquistas({ itens, abrir }: { itens: Serie[]; abrir: (id: string) => void }) {
  const lendo = usePerfil((s) => s.livros.find((l) => !l.status || l.status === "lendo")?.id);
  const fila = itens.filter((c) => c.proxima).sort((a, b) => peso(b) - peso(a));
  const [destaque, ...resto] = fila;
  const ganhas = itens.filter((c) => c.ganhos);
  const total = ganhas.reduce((n, c) => n + c.ganhos, 0);
  return (
    <div className="space-y-4">
      {destaque ? <Destaque c={destaque} abrir={abrir} lendo={lendo} /> : null}
      {resto.length ? (
        <ul className={`${cartao} divide-y divide-[var(--linha)] px-4 py-1`}>
          {resto.slice(0, 2).map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => abrir(c.id)} className="flex w-full items-center gap-3 py-3 text-left">
                <Figurinha id={c.id} vaga={!c.ganhos} className="w-12 flex-none" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">{c.titulo}</span>
                  <span className="block text-[13px] text-cinza">{c.proxima!.falta || c.proxima!.como}</span>
                </span>
                <span className="flex-none rounded-full bg-papel px-3 py-1 text-[13px] font-bold tabular-nums">{c.ganhos} de {c.niveis.length}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <section aria-labelledby="t-selos" className={`${cartao} py-4 pl-4`}>
        <div className="flex items-center justify-between gap-3 pr-4">
          <div>
            <h2 id="t-selos" className="!text-[20px] !font-bold">seus selos</h2>
            <p className="text-[13px] text-cinza">{total ? `${total} ${total === 1 ? "ganho" : "ganhos"} até agora` : "o primeiro está a caminho"}</p>
          </div>
          <Link href="/conquistas" aria-label="ver todos os selos" className="grid size-11 flex-none place-items-center rounded-full bg-papel text-[20px]">›</Link>
        </div>
        {ganhas.length ? (
          <ul className="mt-3 flex gap-3 overflow-x-auto pr-4">
            {ganhas.map((c) => (
              <li key={c.id} className="flex-none">
                <button type="button" onClick={() => abrir(c.id)} aria-label={c.titulo} className="block"><Figurinha id={c.id} className="w-20" /></button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}

function Destaque({ c, abrir, lendo }: { c: Serie; abrir: (id: string) => void; lendo?: string }) {
  const p = c.proxima!;
  const conta = p.alvo > 1 && !NAO_ACUMULA.has(c.id);
  const numero = conta ? `${Math.floor(p.valor).toLocaleString("pt-BR")}/${p.alvo.toLocaleString("pt-BR")}` : "";
  const falta = /^falta/i.test(p.falta) ? p.falta.replace(/^faltam? /i, "") : "";
  const rotulo = COM_LEITURA.has(c.id) ? "registrar leitura" : COM_RESENHA.has(c.id) ? "escrever resenha" : "como ganhar";
  const href = COM_LEITURA.has(c.id) ? (lendo ? `/livro/${lendo}/progresso` : "/descobrir") : COM_RESENHA.has(c.id) ? "/perfil?aba=resenhas" : null;
  const acao = (
    <>
      <span aria-hidden className="grid size-11 flex-none place-items-center rounded-full bg-white text-[20px]">{href ? "+" : "?"}</span>
      {rotulo}
    </>
  );
  return (
    <section aria-label="próximo selo" className="inverso rounded-3xl p-5 text-creme shadow-lg" style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--color-bordo) 85%, black), var(--color-bordo) 45%, color-mix(in srgb, var(--color-bordo) 80%, white))" }}>
      <div className="flex items-center justify-between gap-3 text-[15px]">
        <span>próximo selo</span>
        {c.niveis.length > 1 ? <span className="text-[11px] tracking-widest uppercase opacity-80">nível {c.ganhos + 1} de {c.niveis.length}</span> : null}
      </div>
      <button type="button" onClick={() => abrir(c.id)} className="my-4 flex w-full items-center gap-4 text-left">
        <span className="flex-none"><Figurinha id={c.id} grande className="w-24" /></span>
        <span className="min-w-0">
          {conta ? (
            <span className="flex flex-wrap items-center gap-2">
              <span className={`font-bold leading-none tabular-nums ${numero.length > 5 ? "text-[28px]" : "text-[48px]"}`}>{numero}</span>
              <span className="rounded-full bg-white/20 px-3 py-1 text-[13px]">{Math.floor((p.valor / p.alvo) * 100)}%</span>
            </span>
          ) : <span className="block text-[20px] leading-tight font-bold">{p.nome}</span>}
          <span className="mt-1 block text-[15px]">{c.titulo}</span>
        </span>
      </button>
      <div className="mb-3 flex justify-between gap-4 border-t border-white/25 pt-3 text-[15px]">
        {falta ? <><span className="opacity-85">falta</span><b>{falta}</b></> : <span className="opacity-90">{p.falta || p.como}</span>}
      </div>
      {href ? <Link href={href} className={botao}>{acao}</Link> : <button type="button" onClick={() => abrir(c.id)} className={botao}>{acao}</button>}
    </section>
  );
}
