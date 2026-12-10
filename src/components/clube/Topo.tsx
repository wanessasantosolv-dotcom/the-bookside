"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useClube } from "@/components/clube/Contexto";
import { BlocoDaFase } from "@/components/clube/BlocoDaFase";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Emblema } from "@/components/clube/Emblema";
import { CartaDoClube } from "@/components/clube/CartaDoClube";
import { Avatar } from "@/components/social/Pessoas";
import { emOrdem } from "@/components/clube/QuemFazOClube";
import { emblemaDe, lerIdentidade, paletaDe } from "@/lib/identidade";

/** os desenhos das abas, usados também nas boas-vindas */
export const ICONE_DA_ABA = {
  Leitura: "M12 6C9.5 4.3 6.6 4 4 4.6v13.2c2.6-.6 5.5-.3 8 1.4 2.5-1.7 5.4-2 8-1.4V4.6C17.4 4 14.5 4.3 12 6Zm0 0v13.2",
  Conversa: "M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  Estante: "M4 20h16M6 20V5h3v15m1 0V8h3v12m2.2 0-1.8-11.5 2.9-.5L19.2 20",
  Jornada: "M4 20h16M7 16v-5m5 5V7m5 9v-8",
  Pessoas: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 1 0-1-5.8M17 14a5 5 0 0 1 4 6",
};

/** A foto redonda do clube; sem foto, o selo ou a inicial (mesma regra do cartão em Comunidade).
 * `claro` é para cima da cor do clube: o selo troca fundo e tinta para não sumir. */
export function FotoDoClube({ tamanho = 72, claro = false }: { tamanho?: number; claro?: boolean }) {
  const { clube } = useClube();
  const ident = lerIdentidade(clube.identidade);
  if (ident && (ident.emblema?.noAvatar || !clube.foto)) {
    const e = emblemaDe(ident, clube.nome);
    return <Emblema nome={clube.nome} e={claro ? { ...e, fundo: e.tinta, tinta: e.fundo } : e} paleta={paletaDe(ident)} furo={claro ? "var(--color-bordo)" : undefined} tamanho={tamanho} className="block" />;
  }
  if (clube.foto)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={clube.foto} alt="" style={{ width: tamanho, height: tamanho }} className="block rounded-full border-[3px] border-creme bg-creme object-cover" />;
  return <span aria-hidden style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.4 }} className="grid place-items-center rounded-full border-4 border-creme bg-rosa-fundo font-revista text-bordo">{clube.nome.charAt(0)}</span>;
}

/** o medalhão pequeno ao lado do nome; sem foto nem selo, a estrela da marca num círculo */
function SeloDoTopo() {
  const { clube } = useClube();
  const ident = lerIdentidade(clube.identidade);
  const formato = ident ? emblemaDe(ident, clube.nome).formato : "estrela";
  const temFoto = clube.foto && !ident?.emblema?.noAvatar;
  if (temFoto || (ident && formato !== "estrela")) return <FotoDoClube tamanho={56} />;
  return (
    <span aria-hidden className="grid size-14 place-items-center rounded-full bg-bordo">
      <Estrela className="size-[30px] text-[var(--club-estrela,#ecaabb)]" />
    </span>
  );
}

/** Cabeçalho do clube: o nome, quem faz parte (um toque abre a carta) e as abas. */
export function TopoDoClube() {
  const { clube, membros, livros, eu } = useClube();
  const rota = usePathname();
  const base = `/clubes/${clube.id}`;
  const resto = rota.slice(base.length);
  const inicio = rota === base;
  const [carta, setCarta] = useState(false);
  const lidos = livros.filter((l) => l.estado === "lido").length;
  const abas = [
    { href: base, nome: "início", ativa: inicio || /^\/conversa(\/|$)/.test(resto) },
    { href: `${base}/estante`, nome: "estante", ativa: /\/(estante|livro)(\/|$)/.test(resto) },
    { href: `${base}/jornada`, nome: "conquistas", ativa: /\/(jornada|conquistas|ano|pessoas)(\/|$)/.test(resto) },
    { href: `${base}/ranking`, nome: "ranking", ativa: /^\/ranking(\/|$)/.test(resto) },
  ];
  const icone = "grid size-11 place-items-center text-[22px] leading-none text-bordo";
  return (
    <header className="lg:contents">
      {/* no computador a carta já fica na coluna ao lado */}
      <div className="px-4 pt-1 lg:hidden">
        <div className="flex items-center justify-between">
          <Link href="/juntos" aria-label="Voltar para seus clubes" className={`${icone} -ml-3`}>←</Link>
          <Link href={`${base}/ajustes`} aria-label="Ajustes do clube" className={`${icone} -mr-3`}>⋯</Link>
        </div>
        <div className="flex items-center gap-3.5">
          <span className="flex-none"><SeloDoTopo /></span>
          <div className="min-w-0 flex-1">
            <h1 style={{ fontStyle: "normal" }} className="nome-do-clube line-clamp-2 text-[26px] leading-tight break-words text-bordo">{clube.nome}</h1>
            <button type="button" aria-expanded={carta} onClick={() => setCarta((v) => !v)} className="flex min-h-9 items-center gap-2 text-[13px] text-cinza">
              <span aria-hidden className="flex -space-x-2">
                {emOrdem(membros, eu).slice(0, 4).map((m) => <span key={m.usuario_id} className="rounded-full border-2 border-creme"><Avatar pessoa={m.pessoa} tamanho={22} /></span>)}
              </span>
              {membros.length} {membros.length === 1 ? "pessoa" : "pessoas"}{lidos ? ` · ${lidos} ${lidos === 1 ? "livro" : "livros"}` : ""}
              <span aria-hidden>{carta ? "⌃" : "›"}</span>
            </button>
          </div>
        </div>
        {carta ? <div className="mt-2"><CartaDoClube semTopo /></div> : null}
      </div>
      <nav aria-label="Seções do clube" className="px-4 lg:sticky lg:top-0 lg:z-20 lg:bg-creme lg:px-0 lg:pt-3">
        <div className="flex lg:justify-center lg:gap-7">
          {abas.map((a) => (
            <Link key={a.href} href={a.href} aria-current={a.ativa ? "page" : undefined} className={`flex min-h-11 flex-col items-center justify-center gap-1 text-[14px] max-lg:flex-1 ${a.ativa ? "font-bold text-ameixa" : "text-cinza"}`}>
              {a.nome}
              <span aria-hidden className={`h-[3px] w-4 rounded-full ${a.ativa ? "bg-bordo" : ""}`} />
            </Link>
          ))}
        </div>
      </nav>
      {inicio ? (
        <div className="mx-auto mt-3 w-full max-w-[720px] px-4 lg:max-w-none lg:px-0">
          <BlocoDaFase />
        </div>
      ) : null}
    </header>
  );
}
