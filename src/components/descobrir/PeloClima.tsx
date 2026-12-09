"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { AdicionarALista } from "@/components/descoberta/AdicionarALista";
import { daSemana } from "@/components/descoberta/Selecoes";
import { chaveTitulo, livrosDoGoogle, sinopseDaObra } from "@/lib/catalogo";
import { CURADORIAS } from "@/lib/curadorias";
import { livrosDaCuradoria } from "@/lib/curadoria-visual";
import { pistaDe } from "@/lib/livreiro-acervo";
import { usePerfil } from "@/lib/perfil-store";
import { Fileira } from "@/components/descobrir/Secoes";

const limpar = (t?: string) => (t ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

/**
 * O que contar sobre um livro: a frase do livreiro, quando ele conhece o livro,
 * ou a sinopse. Sem nenhuma das duas, não mostra nada (nada de "indisponível").
 */
export function TextoDoLivro({ livro, grande = false }: { livro: { id: string; titulo: string; autor: string; sinopse?: string }; grande?: boolean }) {
  const pista = pistaDe(livro.titulo);
  const [buscada, setBuscada] = useState<string | null>(null);
  const [aberta, setAberta] = useState(false);
  const original = limpar(livro.sinopse);
  useEffect(() => {
    if (pista || original) return;
    const c = new AbortController();
    (async () => {
      const daObra = await sinopseDaObra(livro.id, c.signal).catch(() => undefined);
      if (daObra) return setBuscada(limpar(daObra));
      const titulo = livro.titulo.replace(/"/g, "");
      const autor = livro.autor.split(" ").pop()?.replace(/"/g, "") ?? "";
      const lista = await livrosDoGoogle(`intitle:"${titulo}" inauthor:"${autor}"`, "pt").catch(() => []);
      const achado = lista.find((l) => chaveTitulo(l.titulo) === chaveTitulo(livro.titulo) && l.sinopse?.trim() && l.idioma === "pt");
      if (!c.signal.aborted) setBuscada(limpar(achado?.sinopse));
    })();
    return () => c.abort();
  }, [pista, original, livro.id, livro.titulo, livro.autor]);
  if (pista) return <p className={`font-revista text-ameixa ${grande ? "text-[19px] leading-[1.35] lg:text-[16px] lg:leading-[1.45]" : "text-[16px] leading-[1.4]"}`}>{pista}</p>;
  const sinopse = original || buscada;
  if (!sinopse) return null;
  return (
    <div>
      <p className={`text-[14px] leading-[1.6] text-tinta-suave ${aberta ? "" : "line-clamp-4"}`}>{sinopse}</p>
      {sinopse.length > 200 ? (
        <button type="button" aria-expanded={aberta} onClick={() => setAberta(!aberta)} className="min-h-9 text-[13px] font-semibold text-bordo">
          {aberta ? "ler menos" : "ler mais"}
        </button>
      ) : null}
    </div>
  );
}


/** a frase de cada clima: o título das seções fala do momento, e o nome do clima fica pequeno */
export const FRASE_DO_CLIMA: Record<string, [string, string]> = {
  "pequenos-refugios": ["para quando você", "quer colo"],
  "delicadeza-do-cotidiano": ["para reparar", "nas coisas pequenas"],
  "uma-tarde-chuvosa": ["para ler", "com chuva lá fora"],
  "alem-do-possivel": ["para quando a realidade", "não basta"],
  "o-peso-do-silencio": ["para os dias", "mais quietos"],
  "literatura-sem-fronteiras": ["para viajar", "sem sair do lugar"],
  "entre-livros-e-segredos": ["para quem gosta de", "biblioteca e mistério"],
  "uma-vida-nao-basta": ["para viver", "outras vidas"],
  "o-que-permanece": ["para levar", "depois da última página"],
  "o-lado-obscuro-do-afeto": ["para olhar", "o lado difícil do amor"],
};

/** fundo claro pede letra escura */
const CLAROS = ["--color-meta", "--color-citacao", "--color-creme", "--color-manteiga", "--color-citrico"];
const tintaSobre = (cor: string) => (CLAROS.some((c) => cor.includes(c)) ? "#2b1420" : "#fbf8f2");

/**
 * Escolher pelo clima: uma vitrine que se arrasta para o lado, um cartão por
 * clima, na cor dele e com três capas em leque. "ver os 10 livros" abre a lista
 * do clima ali embaixo; tocar numa capa abre o livro.
 */
export function PeloClima({ explorar }: { explorar: (q: string) => void }) {
  const [semana] = useState(daSemana);
  const climas = useMemo(() => [semana, ...CURADORIAS.filter((c) => c.id !== semana.id)], [semana]);
  const [atual, setAtual] = useState(0);
  const [limites, setLimites] = useState({ anterior: false, proxima: false });
  const [lista, setLista] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const trilho = useRef<HTMLUListElement>(null);
  const livros = usePerfil((s) => s.livros);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const meus = useMemo(() => new Set(livros.map((l) => chaveTitulo(l.titulo))), [livros]);
  const daVez = useMemo(() => climas.map((c) => livrosDaCuradoria(c.sementes, meus)), [climas, meus]);
  const clima = climas[atual];
  const itens = daVez[atual];
  const livro = itens.find((l) => l.id === aberto) ?? null;

  // qual cartão está no meio da vitrine
  useEffect(() => {
    const el = trilho.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout>;
    const medir = () => {
      clearTimeout(t);
      setLimites({ anterior: el.scrollLeft > 2, proxima: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
      if (window.matchMedia("(min-width: 1024px)").matches) return;
      t = setTimeout(() => {
        const meio = el.getBoundingClientRect().left + el.clientWidth / 2;
        let melhor = 0;
        let distancia = Infinity;
        Array.from(el.children).forEach((filho, i) => {
          const r = filho.getBoundingClientRect();
          const d = Math.abs(r.left + r.width / 2 - meio);
          if (d < distancia) {
            distancia = d;
            melhor = i;
          }
        });
        setAtual((a) => {
          if (a !== melhor) {
            setAberto(null);
            setLista(false);
          }
          return melhor;
        });
      }, 120);
    };
    medir();
    el.addEventListener("scroll", medir, { passive: true });
    const observer = new ResizeObserver(medir);
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(t);
      el.removeEventListener("scroll", medir);
    };
  }, []);
  const irPara = (i: number) => {
    const el = trilho.current;
    const alvo = el?.children[i] as HTMLElement | undefined;
    if (!el || !alvo) return;
    const suave = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    const r = alvo.getBoundingClientRect();
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    el.scrollTo({ left: el.scrollLeft + (r.left - el.getBoundingClientRect().left) - (desktop ? 0 : (el.clientWidth - r.width) / 2), behavior: suave });
  };

  const mover = (direcao: number) => {
    const el = trilho.current;
    if (!el) return;
    const passo = (el.firstElementChild?.getBoundingClientRect().width ?? 320) + 12;
    el.scrollBy({ left: direcao * passo, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <section aria-labelledby="d-clima" className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <h2 id="d-clima" className="text-[19px] font-semibold text-ameixa lg:text-[16px]">
          escolha pelo <span className="font-revista font-normal text-bordo italic">clima</span>
        </h2>
        <div className="hidden gap-1 lg:flex">
          <button type="button" aria-label="Climas anteriores" disabled={!limites.anterior} onClick={() => mover(-1)} className="grid size-8 place-items-center rounded-full border border-linha text-cinza disabled:opacity-30">‹</button>
          <button type="button" aria-label="Próximos climas" disabled={!limites.proxima} onClick={() => mover(1)} className="grid size-8 place-items-center rounded-full border border-linha text-cinza disabled:opacity-30">›</button>
        </div>
      </div>
      <ul ref={trilho} aria-label="Climas" className="-mx-5 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[7%] pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {climas.map((c, i) => {
          const tinta = tintaSobre(c.cor);
          const tres = daVez[i].slice(0, 3);
          return (
            <li key={c.id} className="w-[86%] flex-none snap-center sm:w-[420px] lg:w-[calc((100%_-_24px)/3)] lg:min-w-[280px] lg:snap-start">
              <div role="group" aria-label={c.nome} onClick={() => { irPara(i); if (window.matchMedia("(min-width: 1024px)").matches && i !== atual) { setAtual(i); setAberto(null); setLista(false); } }} className="relative flex h-[188px] cursor-pointer flex-col overflow-hidden rounded-[22px] p-4 lg:h-[174px] lg:rounded-xl lg:p-3.5" style={{ background: c.cor, color: tinta }}>
                <p className="text-[11.5px] opacity-85">{i === 0 ? "clima da semana" : `clima ${i + 1} de ${climas.length}`}</p>
                <p className="mt-0.5 max-w-[56%] font-revista text-[23px] leading-[1.08] lg:text-[19px]">{c.nome.toLowerCase()}</p>
                <p className="mt-1.5 line-clamp-3 max-w-[48%] text-[12px] leading-snug opacity-85 lg:line-clamp-2">{c.descricao}</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (i !== atual) irPara(i);
                    setAtual(i);
                    setAberto(null);
                    setLista((v) => (i === atual ? !v : true));
                  }}
                  aria-expanded={i === atual && lista}
                  className="mt-auto w-fit shrink-0 rounded-pill px-3.5 py-2 text-[12.5px] font-semibold"
                  style={{ background: tinta, color: tinta === "#2b1420" ? "#fbf8f2" : "#2b1420" }}
                >
                  {i === atual && lista ? "fechar a lista" : `ver os ${daVez[i].length} livros`}
                </button>
                <span aria-hidden className="pointer-events-none absolute right-3 bottom-4 flex items-end">
                  {tres.map((l, k) => (
                    <span key={l.id} className="block w-[56px] sm:w-[62px] lg:w-[49px]" style={{ marginLeft: k ? -20 : 0, transform: k === 1 ? "translateY(-9px)" : `rotate(${k ? 8 : -8}deg)`, zIndex: k === 1 ? 2 : 1 }}>
                      <CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor} carregarLogo={i < 2} className="!w-full" />
                    </span>
                  ))}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="mt-2.5 flex justify-center gap-1.5 lg:hidden">
        {climas.map((c, i) => (
          <span key={c.id} className={`h-1.5 rounded-full transition-all ${i === atual ? "w-4 bg-bordo" : "w-1.5 bg-linha"}`} />
        ))}
      </div>
      {lista ? (
        <div className="mt-4 animate-subir">
          <ul aria-label={`Os livros de ${clima.nome.toLowerCase()}`} className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
            {itens.map((l) => (
              <li key={l.id}>
                <button type="button" aria-expanded={aberto === l.id} aria-label={l.titulo} onClick={() => setAberto(aberto === l.id ? null : l.id)} className={`block w-full overflow-hidden rounded-[4px] ${aberto === l.id ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`}>
                  <span className="block aspect-[2/3]">
                    <CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor} className="!h-full !w-full" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {livro ? (
            <div className="mt-4 animate-subir rounded-2xl bg-creme-quente p-4">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/livro/${livro.id}`} prefetch={false} className="min-w-0 font-revista text-[20px] leading-tight text-bordo">
                  {livro.titulo}
                </Link>
                <button type="button" aria-label="Fechar" onClick={() => setAberto(null)} className="-mt-1 -mr-2 grid size-9 flex-none place-items-center text-[18px] text-cinza">
                  ×
                </button>
              </div>
              <p className="mb-2 text-[13px] text-cinza">{livro.autor}</p>
              <TextoDoLivro key={livro.id} livro={livro} />
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  onClick={() => {
                    guardarLivro({ id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa, paginas: livro.paginas, genero: livro.genero, status: "quero" });
                    setAviso(`${livro.titulo} está no seu quero ler.`);
                    setAberto(null);
                  }}
                  className="min-h-11 rounded-pill bg-bordo px-6 text-[14px] font-semibold text-creme"
                >
                  Quero ler
                </button>
                <Link href={`/livro/${livro.id}`} prefetch={false} className="text-[13px] font-semibold text-bordo">
                  ver o livro
                </Link>
                <AdicionarALista livro={livro} onFeito={setAviso} />
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[12px] text-cinza">Toque numa capa para ver o livro.</p>
          )}
          <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
            <p role="status" className="text-[12px] text-progresso">{aviso}</p>
            <button type="button" onClick={() => explorar(clima.consulta)} className="min-h-11 flex-none text-[13px] font-semibold text-bordo">
              procurar mais deste clima →
            </button>
          </div>
        </div>
      ) : aviso ? (
        <p role="status" className="mt-2 text-[12px] text-progresso">{aviso}</p>
      ) : null}
    </section>
  );
}

/**
 * Mais climas para ir rolando: cada um vira uma fileira de capas. Usa a mesma
 * curadoria local (rápida, sem depender de busca) e tira o que já está na estante.
 */
export function FileirasDeClimas({ quantas = 6 }: { quantas?: number }) {
  const [semana] = useState(daSemana);
  const livros = usePerfil((s) => s.livros);
  const meus = useMemo(() => new Set(livros.map((l) => chaveTitulo(l.titulo))), [livros]);
  const fileiras = useMemo(
    () =>
      CURADORIAS.filter((c) => c.id !== semana.id)
        .map((c) => ({ c, itens: livrosDaCuradoria(c.sementes, meus) }))
        .filter((f) => f.itens.length >= 4)
        .slice(0, quantas),
    [semana, meus, quantas],
  );
  return (
    <>
      {fileiras.map(({ c, itens }) => (
        <section key={c.id} aria-labelledby={`f-${c.id}`} className="min-w-0">
          <div className="mb-2.5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 id={`f-${c.id}`} className="text-[18px] leading-tight font-semibold text-ameixa lg:text-[16px]">
                {(FRASE_DO_CLIMA[c.id] ?? ["para", "ler agora"])[0]} <span className="font-revista font-normal text-bordo italic">{(FRASE_DO_CLIMA[c.id] ?? ["para", "ler agora"])[1]}</span>
              </h2>
              <p className="mt-0.5 text-[12px] text-cinza">{c.nome.toLowerCase()} · {itens.length} livros</p>
            </div>
            <Link href={`/buscar?q=${encodeURIComponent(c.consulta)}`} prefetch={false} className="flex-none text-[12px] font-semibold text-bordo">
              ver mais
            </Link>
          </div>
          <Fileira itens={itens.map((l) => ({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, cor: l.cor }))} prefetch={false} />
        </section>
      ))}
    </>
  );
}
