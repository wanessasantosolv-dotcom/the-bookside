"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { CapaDoLivro, statusDe, NOME_STATUS, type AcaoDoMenu } from "@/components/estantes/Biblioteca";
import { EscolherFormato } from "@/components/livro/EscolherFormato";
import lavado from "@/components/ui/Lavado.module.css";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

/** apertar e segurar a capa abre o menu de ações; um toque curto continua abrindo a ficha */
export function useSegurarLivro(aoSegurar?: (l: LivroSalvo) => void) {
  const tempo = useRef<ReturnType<typeof setTimeout> | null>(null);
  const segurou = useRef(false);
  const inicio = useRef<[number, number]>([0, 0]);
  const cancelar = () => { if (tempo.current) clearTimeout(tempo.current); tempo.current = null; };
  useEffect(() => cancelar, []);
  if (!aoSegurar) return () => ({});
  return (l: LivroSalvo) => ({
    onPointerDown: (e: PointerEvent) => {
      segurou.current = false;
      inicio.current = [e.clientX, e.clientY];
      cancelar();
      tempo.current = setTimeout(() => { segurou.current = true; try { navigator.vibrate?.(12); } catch { /* sem vibração */ } aoSegurar(l); }, 450);
    },
    onPointerMove: (e: PointerEvent) => { if (Math.abs(e.clientX - inicio.current[0]) + Math.abs(e.clientY - inicio.current[1]) > 10) cancelar(); },
    onPointerUp: cancelar,
    onPointerLeave: cancelar,
    onPointerCancel: cancelar,
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    onClick: (e: { preventDefault: () => void }) => { if (segurou.current) { e.preventDefault(); segurou.current = false; } },
    style: { WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none", touchAction: "manipulation" } as React.CSSProperties,
  });
}

type Botao = Extract<AcaoDoMenu, { tipo: "botao" }>;
const TRACO = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const D = {
  ficha: "M4 20C8 10 14 5 20 4c-1 7-6 11-13 12",
  coracao: "M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z",
  lista: "M6 4h12v16l-6-4-6 4z",
  compartilhar: "M12 15V4M8 8l4-4 4 4M5 13v6h14v-6",
  livro: "M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12",
  progresso: "M5 18v-5M12 18V9M19 18V5",
  editar: "m4 20 1-4L16 5l3 3L8 19l-4 1Z",
  casa: "M4 11l8-7 8 7v9H4zM9 20v-6h6v6",
  olho: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM4 4l16 16",
  lixo: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13",
  emprestar: "M3 8h13M12 4l4 4-4 4M21 16H8M12 12l-4 4 4 4",
  voltar: "M4 9h10a5 5 0 0 1 0 10h-4M4 9l4-4M4 9l4 4",
};
const Desenho = ({ d, cheio, className = "size-[21px]" }: { d: string; cheio?: boolean; className?: string }) => <svg aria-hidden className={`flex-none ${className}`} viewBox="0 0 24 24" {...TRACO} fill={cheio ? "currentColor" : "none"}><path d={d} /></svg>;
const desenhoDe = (n: string) => (/^(emprestei|voltou)/.test(n) ? D.emprestar : n.includes("exemplar") ? D.casa : n.includes("progresso") ? D.progresso : n.includes("releitura") ? D.voltar : /ocultar|mostrar/.test(n) ? D.olho : n.includes("remover") ? D.lixo : n.includes("editar") ? D.editar : D.livro);
/** os nomes curtos da folha; nos outros menus a ação continua com o nome inteiro */
const curto = (n: string) => (n === "ocultar dos outros" ? "só eu vejo" : n === "mostrar este livro para os outros" ? "mostrar para os outros" : n === "remover da biblioteca" ? "tirar da estante" : n === "marcar como meu exemplar" ? "tenho o exemplar" : n === "desmarcar como meu exemplar" ? "não tenho mais o exemplar" : n);

/** folha de baixo com o que dá para fazer com o livro: o essencial em quatro botões e o resto numa lista curta */
export function FolhaDoLivro({ livro, acoes, onFechar }: { livro: LivroSalvo; acoes: AcaoDoMenu[]; onFechar: () => void }) {
  const [parte, setParte] = useState<"" | "status" | "listas">("");
  const formato = usePerfil((s) => s.livros.find((l) => l.id === livro.id)?.formato);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onFechar(); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [onFechar]);
  const botoes = acoes.filter((a): a is Botao => a.tipo === "botao");
  const marcar = botoes.filter((a) => a.nome.startsWith("mover para "));
  const listas = botoes.filter((a) => /^(pôr em|tirar de) “/.test(a.nome));
  const favorito = botoes.find((a) => a.nome === "favoritar" || a.nome === "tirar dos favoritos");
  const ficha = acoes.find((a) => a.nome === "avaliar"), abrir = acoes.find((a) => a.nome === "abrir ficha");
  const perigo = botoes.filter((a) => a.perigo);
  const resto = acoes.filter((a) => a !== abrir && a !== ficha && a !== favorito && !marcar.includes(a as Botao) && !listas.includes(a as Botao) && !perigo.includes(a as Botao));
  const status = statusDe(livro);
  const fazer = (a: Botao) => { a.onClick(); onFechar(); };
  const item = "flex min-h-13 w-full items-center gap-3 px-4 text-left text-[15px] active:bg-papel [&>svg]:text-cinza";
  const linha = (a: AcaoDoMenu) => (
    <li key={a.nome}>
      {a.tipo === "link" ? <Link href={a.href} onClick={onFechar} className={item}><Desenho d={desenhoDe(a.nome)} />{curto(a.nome)}</Link>
        : <button type="button" onClick={() => fazer(a)} className={`${item} ${a.perigo ? "text-erro [&>svg]:!text-erro" : ""}`}><Desenho d={desenhoDe(a.nome)} />{curto(a.nome)}</button>}
    </li>
  );
  const grupo = "mx-4 mt-3 divide-y divide-linha overflow-hidden rounded-[22px] bg-creme-quente";
  const quadro = (fundo: string) => `grid h-[58px] w-full place-items-center rounded-[20px] ${fundo}`;
  const compartilhar = status === "lido" || status === "lendo" ? `/story?tipo=${status === "lido" ? "terminei" : "lendo"}&livro=${encodeURIComponent(livro.id)}` : null;
  const rapidas = [
    ficha?.tipo === "link" ? <Link key="ficha" href={ficha.href} onClick={onFechar}><span className={quadro(lavado.amarelo)}><Desenho d={D.ficha} className="size-6" /></span>ficha</Link>
      : abrir?.tipo === "link" ? <Link key="abrir" href={abrir.href} onClick={onFechar}><span className={quadro(lavado.amarelo)}><Desenho d={D.livro} className="size-6" /></span>abrir</Link> : null,
    favorito ? <button key="favorito" type="button" aria-label={favorito.nome} onClick={() => fazer(favorito)}><span className={quadro(lavado.rosa)}><Desenho d={D.coracao} cheio={favorito.nome.startsWith("tirar")} className="size-6" /></span>{favorito.nome.startsWith("tirar") ? "favorito" : "favoritar"}</button> : null,
    <button key="listas" type="button" aria-expanded={parte === "listas"} onClick={() => setParte(parte === "listas" ? "" : "listas")}><span className={quadro(lavado.azul)}><Desenho d={D.lista} cheio={listas.some((a) => a.nome.startsWith("tirar"))} className="size-6" /></span>listas</button>,
    compartilhar ? <Link key="compartilhar" href={compartilhar} onClick={onFechar}><span className={quadro(lavado.verde)}><Desenho d={D.compartilhar} className="size-6" /></span>compartilhar</Link> : null,
  ].filter(Boolean);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`ações de ${tituloLimpo(livro.titulo)}`} onContextMenu={(e) => e.preventDefault()} style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none" }} className="fixed inset-0 z-[90] flex items-end justify-center bg-[#110d11]/50" onClick={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <div className="max-h-[88dvh] w-full max-w-[480px] animate-subir overflow-y-auto rounded-t-[32px] bg-creme pb-[calc(20px+env(safe-area-inset-bottom,0px))] font-sans text-texto-post">
        <div aria-hidden className="mx-auto mt-3 h-1 w-10 rounded-full bg-linha" />
        <div className="flex items-center gap-3 px-5 pt-4">
          <Link href={abrir?.tipo === "link" ? abrir.href : `/livro/${livro.id}`} onClick={onFechar} className="flex min-w-0 flex-1 items-center gap-3">
            <span className="w-12 flex-none"><CapaDoLivro livro={livro} altura={72} className="!w-full" /></span>
            <span className="min-w-0"><b className="line-clamp-2 text-[17px] leading-tight font-semibold tracking-tight">{tituloLimpo(livro.titulo)}</b><span className="mt-0.5 block truncate text-[13px] text-cinza">{livro.autor}</span></span>
          </Link>
          {marcar.length ? <button type="button" aria-expanded={parte === "status"} aria-label={`${NOME_STATUS[status]}. trocar`} onClick={() => setParte(parte === "status" ? "" : "status")} className="flex min-h-10 flex-none items-center gap-1.5 rounded-full bg-papel px-4 text-[13px] font-semibold">{NOME_STATUS[status]}<Desenho d="M6 9l6 6 6-6" className={`size-3.5 transition-transform ${parte === "status" ? "rotate-180" : ""}`} /></button> : null}
        </div>
        {parte === "status" ? (
          <div role="group" aria-label="mudar para" className="flex flex-wrap gap-2 px-5 pt-4">
            {marcar.map((a) => <button key={a.nome} type="button" onClick={() => fazer(a)} className="min-h-10 rounded-full bg-papel px-4 text-[13px] font-semibold">{a.nome.replace("mover para ", "").replace(/^lidos$/, "lido")}</button>)}
          </div>
        ) : null}
        <div className="grid grid-flow-col auto-cols-fr gap-2.5 px-5 pt-5 text-center text-[12px] font-semibold [&>*>span]:mb-2">{rapidas}</div>
        {parte === "listas" ? (
          <ul className={grupo}>
            {listas.map((a) => { const dentro = a.nome.startsWith("tirar"); return <li key={a.nome}><button type="button" aria-pressed={dentro} onClick={() => fazer(a)} className={item}><span className="min-w-0 flex-1 truncate">{a.nome.replace(/^(pôr em|tirar de) “|”$/g, "")}</span>{dentro ? <Desenho d="M5 13l4 4L19 7" className="size-5 !text-bordo" /> : null}</button></li>; })}
            <li><Link href="/estantes/nova" onClick={onFechar} className={`${item} font-semibold`}>+ nova lista</Link></li>
          </ul>
        ) : null}
        {status !== "quero" && status !== "tenho" && !livro.soNaLista ? (
          <EscolherFormato rotulo={status === "lendo" ? "como está lendo" : "como leu"} valor={formato} aoMudar={(f) => usePerfil.getState().editarLivro(livro, { formato: f })} ligado="bg-papel text-ameixa" solto="text-cinza" className="mx-4 mt-4 min-h-13 rounded-[22px] bg-creme-quente py-1.5 pr-1.5 pl-4" />
        ) : null}
        <ul className={grupo}>{livro.soNaLista ? null : linha({ tipo: "link", nome: "editar livro", href: `/livro/${livro.id}?editar=1` })}{resto.map(linha)}</ul>
        {perigo.length ? <ul className={grupo}>{perigo.map(linha)}</ul> : null}
      </div>
    </div>,
    document.body,
  );
}
