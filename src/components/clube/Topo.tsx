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

/** Cabeçalho do clube: capa, foto, nome e as cinco abas. */
export function TopoDoClube() {
  const { clube } = useClube();
  // com identidade e sem foto de capa, o topo mostra o banner do tema (com a estampa)
  const comLetra = !!lerIdentidade(clube.identidade); // a letra escolhida na identidade aparece no nome
  const banner = !clube.capa && comLetra;
  const alto = !!clube.capa || banner;
  const rota = usePathname();
  const base = `/clubes/${clube.id}`;
  const abas = [
    { href: base, nome: "Leitura", ativa: rota === base, icone: ICONE_DA_ABA.Leitura },
    { href: `${base}/conversa`, nome: "Conversa", ativa: rota.startsWith(`${base}/conversa`), icone: ICONE_DA_ABA.Conversa },
    { href: `${base}/estante`, nome: "Estante", ativa: /\/(estante|livro)(\/|$)/.test(rota.slice(base.length)), icone: ICONE_DA_ABA.Estante },
    { href: `${base}/jornada`, nome: "Jornada", ativa: /\/(jornada|conquistas|ano)(\/|$)/.test(rota.slice(base.length)), icone: ICONE_DA_ABA.Jornada },
    { href: `${base}/pessoas`, nome: "Pessoas", ativa: /\/(pessoas|conquistas)(\/|$)/.test(rota.slice(base.length)), icone: ICONE_DA_ABA.Pessoas },
  ];
  return (
    <header className="bg-creme">
      {/* na primeira aba, o perfil completo; nas outras, um topo curto para o conteúdo aparecer logo */}
      {rota === base ? (
        <CartaoDoClube foto={<FotoDoClube tamanho={72} />} />
      ) : (
        <>
        <div style={banner ? { background: "var(--club-banner)" } : undefined} className={`relative overflow-hidden lg:mt-6 lg:rounded-2xl ${alto ? "h-28 bg-rosa-fundo sm:h-36" : "h-14"}`}>
          {clube.capa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={clube.capa} alt="" className="size-full object-cover" />
          ) : null}
          <Link
            href="/comunidade"
            aria-label="Voltar para seus clubes"
            className={`absolute top-2 left-3 grid size-10 place-items-center rounded-full text-lg text-bordo ${alto ? "bg-creme/90 shadow-sm" : "lg:-left-2"}`}
          >
            ←
          </Link>
          <Link
            href={`${base}/ajustes`}
            aria-label="Ajustes do clube"
            className={`absolute top-2 right-3 grid size-10 place-items-center rounded-full text-lg text-bordo ${alto ? "bg-creme/90 shadow-sm" : "lg:-right-2"}`}
          >
            ⋯
          </Link>
        </div>
        {/* foto e nome lado a lado; só a foto sobe na capa (relative: senão a capa fica por cima). Logo embaixo, o menu. O bloco da fase mora na aba Leitura. */}
        <div className={`flex gap-3 px-6 lg:px-0 ${clube.capa ? "items-start lg:pl-4" : "items-end"}`}>
          <div className={`relative flex-none ${clube.capa ? "-mt-7" : ""}`}>
            <FotoDoClube tamanho={64} />
          </div>
          <div className={`min-w-0 pb-1 ${clube.capa ? "pt-2" : ""}`}>
            <h1 className="truncate font-revista text-[26px] leading-tight text-ameixa">{comLetra ? <span className="font-revista tracking-normal">{clube.nome}</span> : clube.nome}</h1>
            {clube.descricao ? <p className="line-clamp-2 text-[13px] leading-snug text-cinza">{clube.descricao}</p> : null}
          </div>
        </div>
        </>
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
