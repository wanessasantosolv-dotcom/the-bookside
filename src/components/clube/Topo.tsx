"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClube } from "@/components/clube/Contexto";
import { Emblema } from "@/components/clube/Emblema";
import { emblemaDe, lerIdentidade, paletaDe } from "@/lib/identidade";

/** A foto redonda do clube; sem foto, o emblema ou a inicial (mesma regra do cartão em Comunidade). */
function FotoDoClube() {
  const { clube } = useClube();
  const ident = lerIdentidade(clube.identidade);
  if (ident && (ident.emblema?.noAvatar || !clube.foto)) return <Emblema e={emblemaDe(ident, clube.nome)} paleta={paletaDe(ident)} tamanho={72} className="block" />;
  if (clube.foto)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={clube.foto} alt="" className="block size-[72px] rounded-full border-4 border-creme bg-creme object-cover" />;
  return <span aria-hidden className="grid size-[72px] place-items-center rounded-full border-4 border-creme bg-rosa-fundo font-revista text-[28px] text-bordo">{clube.nome.charAt(0)}</span>;
}

/** Cabeçalho do clube: capa, nome e as três abas. Igual em todas as telas do clube. */
export function TopoDoClube() {
  const { clube, membros } = useClube();
  const rota = usePathname();
  const base = `/clubes/${clube.id}`;
  const abas = [
    { href: base, nome: "Clube" },
    { href: `${base}/conversa`, nome: "Conversa" },
    { href: `${base}/pessoas`, nome: "Pessoas" },
  ];
  const ativa = (href: string) => (href === base ? rota === base : rota.startsWith(href));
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
        <p className="mt-0.5 text-[13px] text-cinza">
          {membros.length === 1 ? "1 pessoa" : `${membros.length} pessoas`}
          {clube.descricao ? ` · ${clube.descricao}` : ""}
        </p>
      </div>
      <nav aria-label="Seções do clube" className="mt-4 flex gap-6 border-b border-linha px-6 lg:px-0">
        {abas.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            aria-current={ativa(a.href) ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2.5 text-[14px] font-semibold ${ativa(a.href) ? "border-bordo text-bordo" : "border-transparent text-cinza"}`}
          >
            {a.nome}
          </Link>
        ))}
      </nav>
    </header>
  );
}
