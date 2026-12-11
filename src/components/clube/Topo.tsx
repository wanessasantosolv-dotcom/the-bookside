"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useClube } from "@/components/clube/Contexto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Emblema } from "@/components/clube/Emblema";
import { Avatar } from "@/components/social/Pessoas";
import { ABRIR_MEMBROS, emOrdem, MembrosDoClube } from "@/components/clube/MembrosDoClube";
import { capaIlustrada, type Desenho } from "@/lib/artes-clube";
import { emblemaDe, lerIdentidade, paletaDe, temaDoId } from "@/lib/identidade";

/** os desenhos das abas, usados também nas boas-vindas */
export const ICONE_DA_ABA = {
  Leitura: "M12 6C9.5 4.3 6.6 4 4 4.6v13.2c2.6-.6 5.5-.3 8 1.4 2.5-1.7 5.4-2 8-1.4V4.6C17.4 4 14.5 4.3 12 6Zm0 0v13.2",
  Conversa: "M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  Estante: "M4 20h16M6 20V5h3v15m1 0V8h3v12m2.2 0-1.8-11.5 2.9-.5L19.2 20",
  Jornada: "M4 20h16M7 16v-5m5 5V7m5 9v-8",
  Selos: "m12 4 2.2 4.8 5.2.6-3.9 3.5 1.1 5.1-4.6-2.6-4.6 2.6 1.1-5.1-3.9-3.5 5.2-.6Z",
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

/** o desenho de cada tema no card: as formas da marca, com as tintas claras sobre a cor do clube */
const DESENHO_DO_TEMA: Record<string, Desenho> = {
  "the-original": "livro",
  "plot-twist": "estrelas",
  "fine-print": "mesa",
  "moon-chapter": "lua",
  "paperback-72": "sol",
  "between-the-leaves": "mesa",
  daydream: "estrelas",
  "red-prose": "livro",
};
const TINTAS = { capa: "none", claro: "#f6f0e5", a: "#8297d1", sobreA: "#d5dd76", b: "#ecaabb", sol: "#f1dfa0" };

/** os temas ilustrados trazem a própria capa; os do app ganham o desenho do mesmo tipo */
function arteDoClube(identidade: unknown) {
  const ident = lerIdentidade(identidade);
  if (ident && temaDoId(ident.tema).ilustrado) return "var(--club-banner)";
  return capaIlustrada(DESENHO_DO_TEMA[ident?.tema ?? ""] ?? "livro", TINTAS);
}

/** Cabeçalho do clube: o card com o desenho do tema, o selo, o nome, os membros e a retrospectiva; depois as abas. */
export function TopoDoClube() {
  const { clube, membros, eu } = useClube();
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
  const canto = "grid size-9 flex-none place-items-center text-[22px] leading-none";
  const chip = "inline-flex min-h-9 items-center gap-1.5 rounded-pill bg-black/25 px-3 text-[12px] font-semibold whitespace-nowrap";
  return (
    <header>
      <div className="px-4 pt-2 lg:px-0 lg:pt-0">
        <div className="relative overflow-hidden rounded-[22px] bg-bordo text-creme">
          {/* o desenho do tema fica no canto de baixo, longe do nome */}
          <div aria-hidden className="absolute right-0 bottom-0 h-[50px] w-[21%] [mask-image:linear-gradient(90deg,transparent,#000_30%)] lg:h-full lg:w-[32%]" style={{ background: arteDoClube(clube.identidade) }} />
          <div className="relative flex items-center gap-2.5 pt-3 pr-1.5 pl-1.5 lg:gap-4 lg:pt-5 lg:pr-[32%] lg:pl-6">
            <Link href="/juntos" aria-label="Voltar para seus clubes" className={`${canto} -mr-1 lg:hidden`}>←</Link>
            <span className="grid flex-none place-items-center rounded-full bg-creme p-1"><SeloDoTopo /></span>
            <h1 style={{ fontStyle: "normal" }} className={`nome-do-clube line-clamp-3 min-w-0 flex-1 leading-[1.15] [overflow-wrap:anywhere] lg:text-[32px] ${clube.nome.length > 28 ? "text-[17px]" : "text-[21px]"}`}>{clube.nome}</h1>
            <Link href={`${base}/ajustes`} aria-label="Ajustes do clube" className={`${canto} self-start lg:absolute lg:top-2 lg:right-2`}>⋯</Link>
          </div>
          <div className="relative flex flex-wrap items-center gap-2 px-3 pt-2.5 pb-3 lg:px-6 lg:pb-5">
            <button type="button" aria-haspopup="dialog" onClick={() => setVendoMembros(true)} className={chip}>
              <span aria-hidden className="flex -space-x-2">
                {emOrdem(membros, eu).slice(0, 3).map((m) => <span key={m.usuario_id} className="rounded-full border border-creme bg-creme"><Avatar pessoa={m.pessoa} tamanho={20} /></span>)}
              </span>
              {membros.length} {membros.length === 1 ? "membro" : "membros"}
            </button>
            <Link href={`${base}/ano`} className={chip}>
              <Estrela className="size-3" />
              retrospectiva
            </Link>
          </div>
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
