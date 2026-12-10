"use client";

import Link from "next/link";
import { Fragment } from "react";
import { usePathname } from "next/navigation";
import { useClube } from "@/components/clube/Contexto";
import { BlocoDaFase } from "@/components/clube/BlocoDaFase";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Emblema } from "@/components/clube/Emblema";
import { CartaDoClube } from "@/components/clube/CartaDoClube";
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

/** a estrela ao lado do nome; foto ou selo escolhido nos ajustes entram no lugar dela */
function SeloDoTopo() {
  const { clube } = useClube();
  const ident = lerIdentidade(clube.identidade);
  const formato = ident ? emblemaDe(ident, clube.nome).formato : "estrela";
  const temFoto = clube.foto && !ident?.emblema?.noAvatar;
  if (temFoto || (ident && formato !== "estrela")) return <FotoDoClube tamanho={52} claro />;
  return <Estrela className="size-[48px] text-[var(--club-estrela,#ecaabb)]" />;
}

/** Cabeçalho do clube: a cor do tema, o nome e as três abas. */
export function TopoDoClube() {
  const { clube } = useClube();
  const rota = usePathname();
  const base = `/clubes/${clube.id}`;
  const resto = rota.slice(base.length);
  const inicio = rota === base;
  const abas = [
    { href: base, nome: "início", ativa: inicio || /^\/conversa(\/|$)/.test(resto) },
    { href: `${base}/estante`, nome: "estante", ativa: /\/(estante|livro)(\/|$)/.test(resto) },
    { href: `${base}/jornada`, nome: "jornada", ativa: /\/(jornada|conquistas|ano|pessoas)(\/|$)/.test(resto) },
  ];
  const icone = "grid size-10 place-items-center text-[22px] leading-none";
  return (
    <header className="lg:contents">
      {/* no início a carta aparece inteira; nas outras abas, só a faixa. No computador a carta fica na coluna ao lado */}
      {inicio ? (
        <div className="px-4 pt-3 lg:hidden">
          <CartaDoClube />
        </div>
      ) : (
      <div className="mx-4 mt-3 rounded-[24px] bg-bordo px-4 pt-2 pb-4 text-creme lg:hidden">
        <div className="flex items-center justify-between">
          <Link href="/comunidade" aria-label="Voltar para seus clubes" className={`${icone} -ml-2`}>←</Link>
          <Link href={`${base}/ajustes`} aria-label="Ajustes do clube" className={`${icone} -mr-2`}>⋯</Link>
        </div>
        <div className="mt-1 flex items-center gap-3 px-1">
          <span className="flex-none"><SeloDoTopo /></span>
          <div className="min-w-0 flex-1">
            <h1 style={{ fontStyle: "normal" }} className="nome-do-clube line-clamp-2 text-[25px] leading-tight break-words">{clube.nome}</h1>
            {clube.descricao ? <p className="line-clamp-2 text-[13px] opacity-80">{clube.descricao}</p> : null}
          </div>
        </div>
              </div>
      )}
      {/* as abas no mesmo jeito dos cartões: letra de revista e a estrela marcando onde você está */}
      <nav aria-label="Seções do clube" className="mx-4 mt-3 lg:sticky lg:top-0 lg:z-20 lg:mx-0 lg:mt-0 lg:bg-creme lg:pt-3">
        <div className="flex items-center rounded-pill bg-creme-quente p-1">
          {abas.map((a, i) => (
            <Fragment key={a.href}>
              {i ? <Estrela className="size-2 flex-none text-bordo/25" /> : null}
              <Link
                href={a.href}
                aria-current={a.ativa ? "page" : undefined}
                className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-pill font-revista text-[17px] italic ${a.ativa ? "bg-[color-mix(in_srgb,var(--color-bordo)_12%,var(--color-creme-quente))] text-bordo" : "text-cinza"}`}
              >
                {a.ativa ? <Estrela className="size-3.5 flex-none" /> : null}
                {a.nome}
              </Link>
            </Fragment>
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
