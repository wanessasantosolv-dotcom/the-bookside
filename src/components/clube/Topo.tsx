"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BlocoDaFase } from "@/components/clube/BlocoDaFase";
import { useClube } from "@/components/clube/Contexto";
import { Emblema } from "@/components/clube/Emblema";
import { emblemaDe, lerIdentidade, paletaDe } from "@/lib/identidade";

/** A foto redonda do clube; sem foto, o emblema ou a inicial (mesma regra do cartão em Comunidade). */
export function FotoDoClube({ tamanho = 72 }: { tamanho?: number }) {
  const { clube } = useClube();
  const ident = lerIdentidade(clube.identidade);
  if (ident && (ident.emblema?.noAvatar || !clube.foto)) return <Emblema e={emblemaDe(ident, clube.nome)} paleta={paletaDe(ident)} tamanho={tamanho} className="block" />;
  if (clube.foto)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={clube.foto} alt="" style={{ width: tamanho, height: tamanho }} className="block rounded-full border-4 border-creme bg-creme object-cover" />;
  return <span aria-hidden style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.4 }} className="grid place-items-center rounded-full border-4 border-creme bg-rosa-fundo font-revista text-bordo">{clube.nome.charAt(0)}</span>;
}

/** Cabeçalho do clube: capa, foto, nome, o bloco das fases e as quatro abas. */
export function TopoDoClube() {
  const { clube, fase } = useClube();
  const rota = usePathname();
  const base = `/clubes/${clube.id}`;
  const abas = [
    { href: base, nome: "Leitura", ativa: rota === base },
    { href: `${base}/conversa`, nome: "Conversa", ativa: rota.startsWith(`${base}/conversa`) },
    { href: `${base}/estante`, nome: "Estante", ativa: /\/(estante|livro|ano)(\/|$)/.test(rota.slice(base.length)) },
    { href: `${base}/pessoas`, nome: "Pessoas", ativa: /\/(pessoas|conquistas)(\/|$)/.test(rota.slice(base.length)) },
  ];
  return (
    <header className="bg-creme">
      <div className={`relative overflow-hidden lg:mt-6 lg:rounded-2xl ${clube.capa ? "h-28 bg-rosa-fundo sm:h-36" : "h-14"}`}>
        {clube.capa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={clube.capa} alt="" className="size-full object-cover" />
        ) : null}
        <Link
          href="/comunidade"
          aria-label="Voltar para seus clubes"
          className={`absolute top-2 left-3 grid size-10 place-items-center rounded-full text-lg text-bordo ${clube.capa ? "bg-creme/90 shadow-sm" : "lg:-left-2"}`}
        >
          ←
        </Link>
        <Link
          href={`${base}/ajustes`}
          aria-label="Ajustes do clube"
          className={`absolute top-2 right-3 grid size-10 place-items-center rounded-full text-lg text-bordo ${clube.capa ? "bg-creme/90 shadow-sm" : "lg:-right-2"}`}
        >
          ⋯
        </Link>
      </div>
      <div className="px-6 lg:px-0">
        <div className={`relative mb-2 w-fit ${clube.capa ? "-mt-9 lg:ml-4" : ""}`}>
          <FotoDoClube />
        </div>
        <h1 className="font-revista text-[28px] leading-tight text-ameixa">{clube.nome}</h1>
        {clube.descricao ? <p className="mt-0.5 text-[13px] text-cinza">{clube.descricao}</p> : null}
      </div>
      <div className="mt-4 px-6 lg:px-0">
        <BlocoDaFase key={fase} />
      </div>
      <nav aria-label="Seções do clube" className="mt-4 flex gap-1 overflow-x-auto border-b border-linha px-6 lg:px-0">
        {abas.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            aria-current={a.ativa ? "page" : undefined}
            className={`-mb-px flex min-h-11 flex-none items-center border-b-2 px-3 text-[14px] font-semibold first:pl-0 ${a.ativa ? "border-bordo text-bordo" : "border-transparent text-cinza hover:text-ameixa"}`}
          >
            {a.nome}
          </Link>
        ))}
      </nav>
    </header>
  );
}
