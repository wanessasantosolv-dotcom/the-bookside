"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Avatar } from "@/components/social/Pessoas";
import { emAlta } from "@/lib/em-alta";
import { melhoresMatches } from "@/lib/match";
import { usePerfil } from "@/lib/perfil-store";
import { feedDeTodos, useConsulta, useMeuId } from "@/lib/social";

const CHAVE = "bookside-buscas-recentes";
const fraunces = { fontFamily: "var(--font-fraunces), Georgia, serif" } as const;

export function lerRecentes(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function gravar(l: string[]) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(l.slice(0, 8)));
    window.dispatchEvent(new Event(CHAVE));
  } catch {
    /* sem armazenamento */
  }
}
export function lembrarBusca(termo: string) {
  const t = termo.trim();
  if (t.length < 3) return;
  gravar([t, ...lerRecentes().filter((x) => x.toLowerCase() !== t.toLowerCase())]);
}

/** a busca vazia: leitores parecidos em destaque, atalhos e as buscas recentes */
export function AtalhosDaBusca({ buscar }: { buscar: (t: string) => void }) {
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const gostos = usePerfil((s) => s.gostos);
  const [recentes, setRecentes] = useState<string[]>([]);
  useEffect(() => {
    const ler = () => setRecentes(lerRecentes());
    ler();
    window.addEventListener(CHAVE, ler);
    return () => window.removeEventListener(CHAVE, ler);
  }, []);

  const matches = useConsulta(async () => (eu ? melhoresMatches(livros, gostos) : []), [eu, livros.length]);
  const alta = useConsulta(async () => (eu ? emAlta(await feedDeTodos(60)).livros : []), [eu]);
  const gente = matches.dados ?? [];
  const melhor = gente[0]?.match.pontos;
  const capas = (alta.dados ?? []).slice(0, 2);

  return (
    <section aria-label="atalhos" className="mt-6">
      <div className="grid grid-cols-2 gap-3">
        <Link href="/match" className="col-span-2 flex min-h-[112px] items-center gap-4 rounded-[24px] bg-[linear-gradient(150deg,#711427,#8f2a3d)] p-4 text-[#FBF2E6]">
          <span className="flex flex-none">
            {gente.length
              ? gente.slice(0, 3).map((p, i) => (
                  <span key={p.id} className={`rounded-full ring-2 ring-[#7d1c30] ${i ? "-ml-3" : ""}`}><Avatar pessoa={p} tamanho={46} /></span>
                ))
              : <span className="grid size-[46px] place-items-center rounded-full bg-[#FBDB91] text-[20px] text-[#711427]">✦</span>}
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-[16px] leading-tight font-extrabold">leitores <i className="font-normal text-[#FBDB91]" style={fraunces}>parecidos</i> com você</b>
            <span className="mt-1 block text-[12px] opacity-80">
              {melhor ? `até ${melhor}% de afinidade · ${gente.length} ${gente.length === 1 ? "pessoa" : "pessoas"}` : "quem tem a estante mais perto da sua"}
            </span>
          </span>
          <span aria-hidden className="text-[20px] text-[#FBDB91]">→</span>
        </Link>
        <Link data-atalho="mel" href="/descobrir?aba=em-alta" className="flex min-h-[132px] flex-col justify-between rounded-[16px] bg-[#F6E3B2] p-4 text-[#3b2a2f]">
          <b className="text-[15px] leading-tight font-extrabold">em alta<br /><i className="font-normal text-[#711427]" style={fraunces}>no bookside</i></b>
          {capas.length ? (
            <span className="flex">
              {capas.map((l, i) => (
                <span key={l.id} className={`w-[36px] ${i ? "-ml-3 rotate-6" : ""}`}><CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" /></span>
              ))}
            </span>
          ) : <span className="text-[12px] opacity-75">o que a comunidade anda lendo</span>}
        </Link>
        <Link data-atalho="noite" href="/descobrir#d-clima" className="flex min-h-[132px] flex-col justify-between rounded-[16px] bg-[#CDDCF1] p-4 text-[#3b2a2f]">
          <b className="text-[15px] leading-tight font-extrabold">por <i className="font-normal text-[#711427]" style={fraunces}>clima</i></b>
          <span className="text-[12px] opacity-75">aconchegante, pra chorar, não dá pra largar…</span>
        </Link>
        <Link data-atalho="ameixa" href="/listas" className="col-span-2 flex min-h-[64px] items-center justify-between rounded-[16px] bg-[#F6CBD8] px-4 text-[#3b2a2f]">
          <b className="text-[15px] font-extrabold">listas <i className="font-normal text-[#711427]" style={fraunces}>da comunidade</i></b>
          <span aria-hidden className="text-[#711427]">→</span>
        </Link>
      </div>
      {recentes.length ? (
        <div className="mt-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[16px] font-extrabold">buscas <i className="font-normal text-bordo" style={fraunces}>recentes</i></h2>
            <button type="button" onClick={() => gravar([])} className="min-h-9 text-[12px] font-semibold text-bordo">limpar</button>
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {recentes.map((t) => (
              <li key={t} className="flex items-center rounded-full border border-linha bg-creme-quente text-[13px]">
                <button type="button" onClick={() => buscar(t)} className="min-h-9 py-1 pl-3">{t}</button>
                <button type="button" aria-label={`tirar ${t} das recentes`} onClick={() => gravar(recentes.filter((x) => x !== t))} className="min-h-9 px-3 text-cinza">✕</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
