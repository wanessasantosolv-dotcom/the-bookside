"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useClube } from "@/components/clube/Contexto";
import { Avatar } from "@/components/social/Pessoas";
import { ABRIR_MEMBROS, emOrdem, MembrosDoClube } from "@/components/clube/MembrosDoClube";

/** os desenhos das abas, usados também nas boas-vindas */
export const ICONE_DA_ABA = {
  Leitura: "M12 6C9.5 4.3 6.6 4 4 4.6v13.2c2.6-.6 5.5-.3 8 1.4 2.5-1.7 5.4-2 8-1.4V4.6C17.4 4 14.5 4.3 12 6Zm0 0v13.2",
  Conversa: "M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  Estante: "M4 20h16M6 20V5h3v15m1 0V8h3v12m2.2 0-1.8-11.5 2.9-.5L19.2 20",
  Jornada: "M4 20h16M7 16v-5m5 5V7m5 9v-8",
  Selos: "m12 4 2.2 4.8 5.2.6-3.9 3.5 1.1 5.1-4.6-2.6-4.6 2.6 1.1-5.1-3.9-3.5 5.2-.6Z",
  Pessoas: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 1 0-1-5.8M17 14a5 5 0 0 1 4 6",
};

/** o ícone do clube: a foto; sem foto, a inicial do nome */
export function IconeDoClube({ foto, nome, tamanho }: { foto: string | null | undefined; nome: string; tamanho: number }) {
  if (foto)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={foto} alt="" style={{ width: tamanho, height: tamanho }} className="block flex-none rounded-full bg-creme-quente object-cover" />;
  return (
    <span aria-hidden style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.44 }} className="grid flex-none place-items-center rounded-full bg-creme-quente font-revista leading-none text-bordo">
      {(nome.trim() || "?").charAt(0).toLowerCase()}
    </span>
  );
}

export function FotoDoClube({ tamanho = 72 }: { tamanho?: number }) {
  const { clube } = useClube();
  return <IconeDoClube foto={clube.foto} nome={clube.nome} tamanho={tamanho} />;
}

/** há quanto tempo o clube existe, na maior medida que faz sentido */
function tempoJuntos(desde: string) {
  const dias = Math.max(1, Math.floor((Date.now() - Date.parse(desde)) / 86400000));
  if (dias < 60) return { v: String(dias), r: dias === 1 ? "dia juntos" : "dias juntos" };
  const meses = Math.floor(dias / 30.44);
  if (meses < 24) return { v: String(meses), r: "meses juntos" };
  return { v: String(Math.floor(dias / 365.25)), r: "anos juntos" };
}

/** Cabeçalho do clube: um bloco na cor escolhida, com a foto, o nome, a frase e os números; depois as abas. */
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
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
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
    { href: `${base}/escolhas`, nome: "escolhas", ativa: /^\/escolhas(\/|$)/.test(resto) },
    { href: `${base}/jornada`, nome: "clube", ativa: /\/(jornada|conquistas|pessoas|ranking|ano)(\/|$)/.test(resto) },
  ];
  // o topo grande é só da leitura; nas outras abas ele encolhe para o conteúdo aparecer logo
  const compacto = !abas[0].ativa;
  const canto = "grid size-9 flex-none place-items-center rounded-full text-[20px] leading-none text-bordo";
  const atalho = "inline-flex min-h-9 items-center gap-2 text-[13px] font-semibold text-ameixa";
  return (
    <header>
      {compacto ? (
        <div className="px-4 pt-2 lg:hidden">
          <div className="flex min-h-[60px] items-center gap-3 rounded-[16px] bg-[var(--club-claro,var(--color-rosa-claro))] px-2 py-2 text-ameixa">
            <Link href="/juntos" data-voltar aria-label="Voltar para seus clubes" className={canto}><svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></Link>
            <FotoDoClube tamanho={40} />
            <div className="min-w-0 flex-1">
              <h1 className="nome-do-clube truncate text-[16px] leading-tight">{clube.nome}</h1>
              <button type="button" aria-haspopup="dialog" onClick={() => setVendoMembros(true)} className="flex min-h-6 items-center text-[12px] opacity-80">
                {membros.length} {membros.length === 1 ? "membro" : "membros"}
              </button>
            </div>
            <Link href={`${base}/ajustes`} aria-label="Ajustes do clube" className={canto}>⋯</Link>
          </div>
        </div>
      ) : null}
      <div className={`px-4 pt-2 lg:block lg:px-0 lg:pt-0 ${compacto ? "hidden" : ""}`}>
        <div className="relative rounded-[24px] bg-[var(--club-claro,var(--color-rosa-claro))] px-4 pt-2 pb-4 text-ameixa lg:flex lg:items-center lg:gap-5 lg:px-6 lg:py-5">
          <div className="flex items-center justify-between lg:hidden">
            <Link href="/juntos" data-voltar aria-label="Voltar para seus clubes" className={`${canto} -ml-2`}><svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></Link>
            <Link href={`${base}/ajustes`} aria-label="Ajustes do clube" className={`${canto} -mr-2`}>⋯</Link>
          </div>
          <div className="-mt-4 flex flex-col items-center text-center lg:mt-0 lg:min-w-0 lg:flex-1 lg:flex-row lg:gap-4 lg:text-left">
            <FotoDoClube tamanho={72} />
            <div className="mt-3 min-w-0 lg:mt-0">
              <h1 className={`nome-do-clube line-clamp-2 leading-[1.2] [overflow-wrap:anywhere] ${clube.nome.length > 28 ? "text-[17px]" : "text-[20px]"}`}>{clube.nome}</h1>
              {clube.descricao?.trim() ? <p className="mt-1 font-revista text-[15px] leading-snug italic opacity-80 [overflow-wrap:anywhere]">{clube.descricao.trim()}</p> : null}
              <button type="button" aria-haspopup="dialog" onClick={() => setVendoMembros(true)} className={atalho}>
                <span aria-hidden className="flex -space-x-2">
                  {emOrdem(membros, eu).slice(0, 3).map((m) => <span key={m.usuario_id} className="rounded-full border border-creme-quente bg-creme"><Avatar pessoa={m.pessoa} tamanho={18} /></span>)}
                </span>
                {membros.length} {membros.length === 1 ? "membro" : "membros"}
              </button>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 sm:gap-8 lg:mt-0 lg:flex lg:flex-none">
            {numeros.map((n) => (
              <div key={n.r} className="flex min-w-0 flex-col-reverse items-center text-center">
                <dt className="text-[11px] leading-tight [overflow-wrap:anywhere]">{n.r}</dt>
                <dd className="font-revista text-[17px] leading-none text-bordo tabular-nums [overflow-wrap:anywhere] sm:text-[22px]">{n.v}</dd>
              </div>
            ))}
          </dl>
          <Link href={`${base}/ajustes`} aria-label="Ajustes do clube" className={`${canto} hidden lg:grid`}>⋯</Link>
        </div>
      </div>
      <nav aria-label="Seções do clube" className="mt-1 border-b border-linha px-4 lg:sticky lg:top-0 lg:z-20 lg:bg-creme lg:px-0">
        <div className="flex">
          {abas.map((a) => (
            <Link key={a.href} href={a.href} aria-current={a.ativa ? "page" : undefined} className={`flex min-h-11 min-w-0 flex-1 flex-col items-center justify-end gap-2 text-center text-[12px] sm:text-[15px] ${a.ativa ? "font-bold text-ameixa" : "text-cinza"}`}>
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
