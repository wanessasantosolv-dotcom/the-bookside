"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartaoDoClube } from "@/components/clube/CartaoDoClube";
import { useClube } from "@/components/clube/Contexto";
import { Emblema } from "@/components/clube/Emblema";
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
    return <img src={clube.foto} alt="" style={{ width: tamanho, height: tamanho }} className="block rounded-full border-4 border-creme bg-creme object-cover" />;
  return <span aria-hidden style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.4 }} className="grid place-items-center rounded-full border-4 border-creme bg-rosa-fundo font-revista text-bordo">{clube.nome.charAt(0)}</span>;
}

/** Cabeçalho do clube: capa, foto, nome e as quatro abas. */
export function TopoDoClube() {
  const { clube } = useClube();
  const rota = usePathname();
  const base = `/clubes/${clube.id}`;
  const abas = [
    { href: base, nome: "Leitura", ativa: rota === base, icone: ICONE_DA_ABA.Leitura },
    { href: `${base}/conversa`, nome: "Conversa", ativa: rota.startsWith(`${base}/conversa`), icone: ICONE_DA_ABA.Conversa },
    { href: `${base}/estante`, nome: "Estante", ativa: /\/(estante|livro)(\/|$)/.test(rota.slice(base.length)), icone: ICONE_DA_ABA.Estante },
    { href: `${base}/jornada`, nome: "Jornada", ativa: /\/(jornada|conquistas|ano|pessoas)(\/|$)/.test(rota.slice(base.length)), icone: ICONE_DA_ABA.Jornada },
  ];
  return (
    <header className="bg-creme">
      {/* na primeira aba, o perfil completo; nas outras, um topo curto para o conteúdo aparecer logo */}
      {rota === base ? (
        <CartaoDoClube foto={<FotoDoClube tamanho={112} claro />} />
      ) : (
        /* o mesmo cartão, em uma faixa: selo, nome e frase na cor do clube */
        <div className="px-5 pt-3 lg:px-0 lg:pt-6">
          <div className="flex items-center gap-3 rounded-[20px] bg-bordo px-3 py-3 text-creme">
            <Link href="/comunidade" aria-label="Voltar para seus clubes" className="grid size-9 flex-none place-items-center rounded-full bg-creme/90 text-lg text-bordo">
              ←
            </Link>
            <span className="flex-none"><FotoDoClube tamanho={52} claro /></span>
            <div className="min-w-0 flex-1">
              <h1 className="nome-do-clube truncate text-[21px] leading-tight">{clube.nome}</h1>
              {clube.descricao ? <p className="line-clamp-1 text-[12.5px] opacity-80">{clube.descricao}</p> : null}
            </div>
            <Link href={`${base}/ajustes`} aria-label="Ajustes do clube" className="grid size-9 flex-none place-items-center rounded-full bg-creme/90 text-lg text-bordo">
              ⋯
            </Link>
          </div>
        </div>
      )}
      {/* o mesmo menu em pílula do perfil: a aba ativa cresce e mostra o nome */}
      <nav aria-label="Seções do clube" className="mt-4 px-6 lg:px-0">
        <div className="flex items-center gap-1 rounded-pill bg-linha/60 p-1">
          {abas.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              aria-current={a.ativa ? "page" : undefined}
              aria-label={a.nome}
              className={`flex h-10 min-w-0 items-center justify-center gap-2 rounded-pill px-3 text-[13px] font-semibold transition-[flex-grow,background-color] ${a.ativa ? "flex-none bg-creme px-4 text-bordo shadow-sm" : "flex-1 text-cinza hover:text-ameixa"}`}
            >
              <svg aria-hidden viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
                <path d={a.icone} />
              </svg>
              <span className={a.ativa ? "whitespace-nowrap" : "hidden truncate sm:inline"}>{a.nome}</span>
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
