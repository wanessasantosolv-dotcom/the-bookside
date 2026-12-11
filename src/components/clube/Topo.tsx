"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useClube } from "@/components/clube/Contexto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import { ABRIR_MEMBROS, emOrdem, MembrosDoClube } from "@/components/clube/MembrosDoClube";
import { SeloDoTema } from "@/components/clube/SeloDoTema";
import { estampaDo } from "@/lib/clube-artes";
import { lerIdentidade } from "@/lib/identidade";

/** os desenhos das abas, usados também nas boas-vindas */
export const ICONE_DA_ABA = {
  Leitura: "M12 6C9.5 4.3 6.6 4 4 4.6v13.2c2.6-.6 5.5-.3 8 1.4 2.5-1.7 5.4-2 8-1.4V4.6C17.4 4 14.5 4.3 12 6Zm0 0v13.2",
  Conversa: "M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  Estante: "M4 20h16M6 20V5h3v15m1 0V8h3v12m2.2 0-1.8-11.5 2.9-.5L19.2 20",
  Jornada: "M4 20h16M7 16v-5m5 5V7m5 9v-8",
  Selos: "m12 4 2.2 4.8 5.2.6-3.9 3.5 1.1 5.1-4.6-2.6-4.6 2.6 1.1-5.1-3.9-3.5 5.2-.6Z",
  Pessoas: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 1 0-1-5.8M17 14a5 5 0 0 1 4 6",
};

/** a foto do clube; sem foto (ou quando o clube prefere), o selo do tema */
export function FotoDoClube({ tamanho = 72 }: { tamanho?: number }) {
  const { clube } = useClube();
  const ident = lerIdentidade(clube.identidade);
  if (clube.foto && !ident?.emblema?.noAvatar)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={clube.foto} alt="" style={{ width: tamanho, height: tamanho }} className="block rounded-full border-4 border-creme bg-creme object-cover" />;
  return <SeloDoTema tema={ident?.tema} n={ident?.selo} nome={clube.nome} sigla={ident?.emblema?.texto} tamanho={tamanho} />;
}

/** há quanto tempo o clube existe, na maior medida que faz sentido */
function tempoJuntos(desde: string) {
  const dias = Math.max(1, Math.floor((Date.now() - Date.parse(desde)) / 86400000));
  if (dias < 60) return { v: String(dias), r: dias === 1 ? "dia juntos" : "dias juntos" };
  const meses = Math.floor(dias / 30.44);
  if (meses < 24) return { v: String(meses), r: "meses juntos" };
  return { v: String(Math.floor(dias / 365.25)), r: "anos juntos" };
}

/** Cabeçalho do clube: o card com a estampa do tema, o selo, o nome, os membros e a retrospectiva; depois as abas. */
export function TopoDoClube() {
  const { clube, membros, livros, eu } = useClube();
  const lidos = livros.filter((l) => l.estado === "lido");
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const numeros = [
    { v: lidos.length.toLocaleString("pt-BR"), r: lidos.length === 1 ? "livro lido" : "livros lidos" },
    { v: paginas.toLocaleString("pt-BR"), r: "páginas" },
    tempoJuntos(clube.criado_em),
  ];
  const rota = usePathname();
  const base = `/clubes/${clube.id}`;
  const resto = rota.slice(base.length);
  const [vendoMembros, setVendoMembros] = useState(false);
  const fecharMembros = useCallback(() => setVendoMembros(false), []);
  // links de outras telas (e endereços antigos) chegam pedindo a lista de membros
  useEffect(() => {
    const abrir = () => setVendoMembros(true);
    const doEndereco = () => {
      if (window.location.hash !== "#membros") return;
      abrir();
      window.history.replaceState(null, "", window.location.pathname);
    };
    // o redirecionamento põe o endereço logo depois de a tela trocar
    const espera = setTimeout(doEndereco, 50);
    window.addEventListener(ABRIR_MEMBROS, abrir);
    return () => {
      clearTimeout(espera);
      window.removeEventListener(ABRIR_MEMBROS, abrir);
    };
  }, [rota]);
  const abas = [
    { href: base, nome: "leitura", ativa: rota === base || /^\/conversa(\/|$)/.test(resto) },
    { href: `${base}/estante`, nome: "estante", ativa: /\/(estante|livro)(\/|$)/.test(resto) },
    { href: `${base}/jornada`, nome: "conquistas", ativa: /\/(jornada|conquistas|pessoas)(\/|$)/.test(resto) },
    { href: `${base}/ranking`, nome: "ranking", ativa: /\/ranking(\/|$)/.test(resto) },
  ];
  const canto = "grid size-9 flex-none place-items-center rounded-full bg-creme text-[20px] leading-none text-bordo shadow-sm";
  const identidade = lerIdentidade(clube.identidade);
  const chip = "inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-linha bg-creme-quente px-3 text-ameixa text-[12px] font-semibold whitespace-nowrap";
  return (
    <header>
      <div className="px-4 pt-2 lg:px-0 lg:pt-0">
        <div className="overflow-hidden rounded-[22px] border border-linha bg-[var(--club-claro,var(--color-rosa-claro))] text-ameixa">
          {/* a estampa do tema em faixa, com o voltar e os ajustes em cima dela */}
          <div className="flex h-[60px] items-start justify-between bg-[length:200px] bg-repeat p-2 lg:h-[84px] lg:bg-[length:240px]" style={{ backgroundImage: `url(${estampaDo(identidade?.tema, identidade?.estampa)})` }}>
            <Link href="/juntos" aria-label="Voltar para seus clubes" className={`${canto} lg:invisible`}>←</Link>
            <Link href={`${base}/ajustes`} aria-label="Ajustes do clube" className={canto}>⋯</Link>
          </div>
          <div className="lg:flex lg:items-center lg:gap-4 lg:pr-5">
          <div className="flex items-start gap-3 px-3 lg:min-w-0 lg:flex-1 lg:gap-4 lg:px-5 lg:pb-3">
            <span className="relative -mt-7 flex-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.25)] lg:-mt-10">
              <span className="block lg:hidden"><FotoDoClube tamanho={68} /></span>
              <span className="hidden lg:block"><FotoDoClube tamanho={88} /></span>
            </span>
            <h1 style={{ fontStyle: "normal" }} className={`nome-do-clube line-clamp-3 min-w-0 flex-1 self-center pt-2 leading-[1.15] [overflow-wrap:anywhere] lg:text-[22px] ${clube.nome.length > 28 ? "text-[16px]" : "text-[18px]"}`}>{clube.nome}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 px-3 pt-2 pb-3 lg:flex-none lg:px-0 lg:pt-0 lg:pb-0">
            <button type="button" aria-haspopup="dialog" onClick={() => setVendoMembros(true)} className={chip}>
              <span aria-hidden className="flex -space-x-2">
                {emOrdem(membros, eu).slice(0, 3).map((m) => <span key={m.usuario_id} className="rounded-full border border-creme-quente bg-creme"><Avatar pessoa={m.pessoa} tamanho={20} /></span>)}
              </span>
              {membros.length} {membros.length === 1 ? "membro" : "membros"}
            </button>
            <Link href={`${base}/ano`} className={chip}>
              <Estrela className="size-3 text-bordo" />
              retrospectiva
            </Link>
          </div>
          </div>
          <dl className="mx-3 grid grid-cols-3 border-t border-ameixa/15 py-2.5 lg:mx-5">
            {numeros.map((n, i) => (
              <div key={n.r} className={`flex min-w-0 flex-col-reverse items-center px-1 ${i ? "border-l border-ameixa/15" : ""}`}>
                <dt className="text-[11px] opacity-70">{n.r}</dt>
                <dd className="font-revista text-[20px] leading-none tabular-nums">{n.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <nav aria-label="Seções do clube" className="mt-1 border-b border-linha px-4 lg:sticky lg:top-0 lg:z-20 lg:bg-creme lg:px-0">
        <div className="flex">
          {abas.map((a) => (
            <Link key={a.href} href={a.href} aria-current={a.ativa ? "page" : undefined} className={`flex min-h-11 flex-1 flex-col items-center justify-end gap-1.5 text-[14px] ${a.ativa ? "font-bold text-ameixa" : "text-cinza"}`}>
              {a.nome}
              <span aria-hidden className={`h-[3px] w-6 rounded-full lg:w-full ${a.ativa ? "bg-bordo" : ""}`} />
            </Link>
          ))}
        </div>
      </nav>
      {vendoMembros ? <MembrosDoClube fechar={fecharMembros} /> : null}
    </header>
  );
}
