"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/social/Pessoas";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";
import { melhoresMatches } from "@/lib/match";
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta, useMeuId } from "@/lib/social";

const CHAVE = "bookside-buscas-recentes";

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

/** as últimas buscas, para repetir com um toque */
export function AtalhosDaBusca({ buscar }: { buscar: (t: string) => void }) {
  const [recentes, setRecentes] = useState<string[]>([]);
  useEffect(() => {
    const ler = () => setRecentes(lerRecentes());
    ler();
    window.addEventListener(CHAVE, ler);
    return () => window.removeEventListener(CHAVE, ler);
  }, []);

  if (!recentes.length) return null;
  return (
    <section aria-label="buscas recentes" className="mt-7">
      <div className="flex items-baseline justify-between gap-3">
        <Titulo>você procurou</Titulo>
        <button type="button" onClick={() => gravar([])} className="min-h-11 text-[13px] text-cinza">limpar</button>
      </div>
      <ul>
        {recentes.slice(0, 5).map((t) => (
          <li key={t} className="flex items-center gap-1 text-[15px] text-texto-post">
            <button type="button" onClick={() => buscar(t)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left">
              <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] flex-none text-cinza" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 7.500V12l3 2" /></svg>
              <span className="truncate">{t}</span>
            </button>
            <button type="button" aria-label={`tirar ${t} das recentes`} onClick={() => gravar(recentes.filter((x) => x !== t))} className="grid size-11 flex-none place-items-center text-cinza"><svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M7 7l10 10M17 7 7 17" /></svg></button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** para onde ir quando a ideia não é procurar um título */
export function CaminhosDaBusca() {
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const gostos = usePerfil((s) => s.gostos);
  const matches = useConsulta(async () => (eu ? melhoresMatches(livros, gostos) : []), [eu, livros.length]);
  const gente = matches.dados ?? [];
  const peca = "flex min-h-[104px] flex-col justify-between rounded-3xl p-4 text-[15px] leading-tight font-semibold";
  return (
    <section aria-label="outros caminhos" className="mt-7 grid grid-cols-2 gap-3">
      <Link href="/match" className={`${lavado.rosa} col-span-2 flex min-h-[84px] items-center gap-4 rounded-3xl p-4`}>
        {gente.length ? <span className="flex flex-none">{gente.slice(0, 3).map((p, i) => <span key={p.id} className={`rounded-full ${i ? "-ml-3" : ""}`}><Avatar pessoa={p} tamanho={42} /></span>)}</span> : null}
        <span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold">leitores <i className="font-accent font-normal">parecidos com você</i></b><span className="mt-1 block text-[13px] opacity-75">{gente.length ? `até ${gente[0].match.pontos}% de afinidade` : "quem tem a estante mais perto da sua"}</span></span>
      </Link>
      <Link href="/descobrir#d-clima" className={`${lavado.azul} ${peca}`}><span>por <i className="font-accent font-normal">clima</i></span><span className="text-[13px] font-normal opacity-75">aconchegante, pra chorar…</span></Link>
      <Link href="/listas" className={`${lavado.verde} ${peca}`}><span>listas <i className="font-accent font-normal">da comunidade</i></span><span className="text-[13px] font-normal opacity-75">seleções de quem lê</span></Link>
    </section>
  );
}
