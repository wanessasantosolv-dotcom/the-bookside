"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClube } from "@/components/clube/Contexto";
import { Avatares } from "@/components/clube/Pecas";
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

/** Cabeçalho do clube: capa, foto, nome e os atalhos para pessoas e conversa (sem abas). */
export function TopoDoClube() {
  const { clube, membros } = useClube();
  const rota = usePathname();
  const base = `/clubes/${clube.id}`;
  // conversa e pessoas são telas de dentro: mostram o título, e a seta volta para o clube
  const dentro = rota.startsWith(`${base}/conversa`) ? "conversa" : rota.startsWith(`${base}/pessoas`) ? "pessoas" : null;
  const quantas = membros.length === 1 ? "1 pessoa" : `${membros.length} pessoas`;
  return (
    <header className="bg-creme">
      <div className={`relative overflow-hidden lg:mt-6 lg:rounded-2xl ${clube.capa ? "h-28 bg-rosa-fundo sm:h-36" : "h-14"}`}>
        {clube.capa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={clube.capa} alt="" className="size-full object-cover" />
        ) : null}
        <Link
          href={dentro ? base : "/comunidade"}
          aria-label={dentro ? "Voltar para o clube" : "Voltar para seus clubes"}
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
        {dentro ? (
          <h2 className="mt-5 text-[20px] font-medium text-ameixa">{dentro}</h2>
        ) : (
          <nav aria-label="Seções do clube" className="mt-3 flex items-center justify-between gap-3">
            <Link href={`${base}/pessoas`} className="flex min-h-11 items-center gap-2.5 text-[13px] whitespace-nowrap text-cinza">
              <Avatares pessoas={membros.map((m) => m.pessoa).filter(Boolean)} max={4} tamanho={30} />
              {quantas}
            </Link>
            <Link href={`${base}/conversa`} className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-papel px-4 text-[14px] font-semibold text-ameixa">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 20l1.3-3.9A8 8 0 1 1 8.5 19z" />
              </svg>
              conversa
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
