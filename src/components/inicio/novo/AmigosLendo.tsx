"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Ambiente } from "@/components/foco/Ambiente";
import { Avatar } from "@/components/social/Pessoas";
import { lembrarLivros } from "@/lib/catalogo";
import { livroNaEstante } from "@/lib/identidade-livro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { percentualDoLivro, rotuloDoProgresso } from "@/lib/progresso-pessoal";
import { atividadesDe, lendoEntreAmigas, nomeDe, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";

/* O que os amigos estão lendo, no jeito de stories: a capa na moldura, a pessoa embaixo. */

type Leitura = { pessoa: PessoaResumo; livro: LivroSalvo };
const CREME = "#f6f0e5";
const VISTOS = "bookside-amigos-lendo-vistos";
/** muda quando a pessoa troca de livro ou avança: a moldura volta a ficar bordô */
const marca = ({ livro }: Leitura) => `${livro.id}:${percentualDoLivro(livro) ?? ""}`;

function lerVistos(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(VISTOS) ?? "{}");
  } catch {
    return {};
  }
}

function Historia({ lista, inicio, aoVer, aoFechar }: { lista: Leitura[]; inicio: number; aoVer: (x: Leitura) => void; aoFechar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(inicio);
  const livros = usePerfil((s) => s.livros);
  const guardar = usePerfil((s) => s.guardarLivro);
  const x = lista[i];
  const { pessoa, livro } = x;
  // a conversa acontece na atividade mais recente da pessoa com este livro
  const conversa = useConsulta(async () => (await atividadesDe(pessoa.id).catch(() => [])).find((a) => a.livro.id === livro.id)?.id ?? null, [pessoa.id, livro.id]);
  const meu = livroNaEstante(livros, livro);
  const pct = percentualDoLivro(livro);
  useEffect(() => {
    const d = dialogo.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  useEffect(() => aoVer(x), [x]); // eslint-disable-line react-hooks/exhaustive-deps
  const ir = (passo: number) => (i + passo >= lista.length ? aoFechar() : setI(Math.max(0, i + passo)));
  const botao = "flex h-11 flex-1 items-center justify-center rounded-full px-4 text-[14px] font-semibold whitespace-nowrap";
  return (
    <dialog
      ref={dialogo}
      aria-label={`${nomeDe(pessoa)} está lendo ${livro.titulo}`}
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
      onClick={(e) => e.target === dialogo.current && aoFechar()}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") ir(1);
        if (e.key === "ArrowLeft") ir(-1);
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden p-0 outline-none backdrop:bg-black/70 sm:m-auto sm:h-[min(720px,94dvh)] sm:w-[420px] sm:rounded-[28px]"
      style={{ background: "#1d1416", color: CREME }}
    >
      {/* o fundo são as cores da capa, como no foco; o transform prende o fundo dentro do painel */}
      <div className="absolute inset-0 translate-z-0 overflow-hidden"><Ambiente key={livro.id} livro={livro} andando /></div>
      <div className="relative flex h-full flex-col px-5 pt-[max(14px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
        <div aria-hidden className="flex gap-1">
          {lista.map((y, n) => <span key={y.pessoa.id} className="h-0.5 flex-1 rounded-full" style={{ background: n <= i ? CREME : "#ffffff4d" }} />)}
        </div>
        <button type="button" tabIndex={-1} aria-label="anterior" onClick={() => ir(-1)} className="absolute top-20 bottom-28 left-0 w-[35%] outline-none focus:outline-none focus-visible:outline-none" />
        <button type="button" aria-label="próxima leitura" onClick={() => ir(1)} className="absolute top-20 right-0 bottom-28 w-[65%] outline-none focus:outline-none focus-visible:outline-none" />
        <div className="mt-3 flex items-center gap-2.5">
          <Link href={pessoa.usuario ? `/u/${pessoa.usuario}` : "/pessoas"} className="flex min-w-0 flex-1 items-center gap-2.5">
            <Avatar pessoa={pessoa} tamanho={32} />
            <span className="truncate text-[14px]"><b className="font-semibold">{nomeDe(pessoa)}</b> está lendo</span>
          </Link>
          <button type="button" onClick={aoFechar} aria-label="fechar" className="-mr-2.5 grid size-11 flex-none place-items-center">
            <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div className="pointer-events-none flex min-h-0 flex-1 flex-col items-center justify-center py-4 text-center">
          <div style={{ width: "min(220px, 29dvh)" }}>
            <CapaAuto key={livro.id} livro={livro} className="w-full !rounded-[6px] !shadow-[0_24px_50px_-14px_rgba(0,0,0,.7)] [&>span:last-child]:hidden" />
          </div>
          <p className={`mt-8 line-clamp-3 max-w-[320px] font-revista leading-[1.15] ${livro.titulo.length > 28 ? "text-[22px]" : "text-[28px]"}`}>{livro.titulo}</p>
          <p className="mt-1.5 text-[15px] opacity-80">{livro.autor}</p>
          <div className="mt-6 flex items-center gap-3 rounded-full bg-white/12 py-2 pr-4 pl-4 backdrop-blur-sm">
            {pct !== null ? <span aria-hidden className="block h-1.5 w-24 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: CREME }} /></span> : null}
            <span className="text-[13px] font-semibold">{pct !== null ? `${pct}%` : rotuloDoProgresso(livro).replace(/^./, (c) => c.toLowerCase())}</span>
          </div>
        </div>
        <div className="relative flex gap-2.5">
          {meu ? (
            <Link href={`/livro/${meu.id}`} className={botao} style={{ background: CREME, color: "#272725" }}>Na sua estante</Link>
          ) : (
            <button type="button" onClick={() => guardar({ id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa, genero: livro.genero, paginas: livro.paginas, status: "quero" })} className={botao} style={{ background: CREME, color: "#272725" }}>Quero ler</button>
          )}
          {conversa.dados ? (
            <Link href={`/atividade/${conversa.dados}`} className={`${botao} border border-white/40`}>Comentar</Link>
          ) : (
            <Link href={`/livro/${livro.id}`} onClick={() => lembrarLivros([livro])} className={`${botao} border border-white/40`}>Ver o livro</Link>
          )}
        </div>
      </div>
    </dialog>
  );
}

export function AmigosLendo() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const dados = await lendoEntreAmigas();
    lembrarLivros(dados.map((x) => x.livro));
    const vistos = lerVistos();
    // quem tem novidade vem primeiro
    return dados.sort((a, b) => Number(vistos[a.pessoa.id] === marca(a)) - Number(vistos[b.pessoa.id] === marca(b)));
  }, [eu]);
  const [vistos, setVistos] = useState<Record<string, string>>(() => lerVistos());
  const [aberta, setAberta] = useState<number | null>(null);
  const lista = consulta.dados ?? [];
  const ver = (x: Leitura) =>
    setVistos((v) => {
      const novo = { ...v, [x.pessoa.id]: marca(x) };
      try {
        localStorage.setItem(VISTOS, JSON.stringify(novo));
      } catch {
        /* sem armazenamento */
      }
      return novo;
    });
  if (consulta.erro) return null;
  return (
    <section aria-labelledby="amigos-lendo">
      <Titulo id="amigos-lendo" className="px-5 lg:px-0">amigos lendo</Titulo>
      {consulta.carregando && !lista.length ? (
        <p role="status" className="h-[150px] px-5 pt-3 text-[14px] text-cinza lg:px-0">Carregando</p>
      ) : lista.length ? (
        <ul className="mt-3 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:gap-4 lg:px-0">
          {lista.map((x, i) => (
            <li key={x.pessoa.id} className="w-[76px] flex-none lg:w-[70px]">
              <button type="button" onClick={() => setAberta(i)} aria-label={`${nomeDe(x.pessoa)} está lendo ${x.livro.titulo}`} className="block w-full text-center">
                <span className={`block rounded-[15px] border-2 p-[3px] ${vistos[x.pessoa.id] === marca(x) ? "border-bege" : "border-bordo"}`}>
                  <CapaAuto livro={x.livro} className="w-full !rounded-[10px] !shadow-none [&>span:last-child]:hidden" />
                </span>
                <span className="relative -mt-[17px] grid place-items-center"><Avatar pessoa={x.pessoa} tamanho={34} className="border-[3px] border-creme" /></span>
                <span className="mt-0.5 block truncate text-[13px]">{nomeDe(x.pessoa).split(" ")[0]}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 px-5 text-[15px] text-cinza lg:px-0">
          Ninguém que você segue está lendo agora. <Link href="/pessoas" className="font-semibold text-bordo">Encontrar pessoas</Link>
        </p>
      )}
      {aberta !== null ? <Historia lista={lista} inicio={aberta} aoVer={ver} aoFechar={() => setAberta(null)} /> : null}
    </section>
  );
}
