"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { acompanharTeclado } from "@/components/PainelContextual";
import { CapaLivro } from "@/components/CapaLivro";
import { TrocarCapa } from "@/components/TrocarCapa";
import { corDoLivro } from "@/lib/cores";
import { generosParaClassificar, useClassificacoes } from "@/lib/generos";
import { paginasCorrigidas } from "@/lib/jornada-leitura";
import { generoDoLivro } from "@/lib/numeros";
import type { LivroSalvo } from "@/lib/perfil-store";
import { LivroOculto } from "./LivroOculto";
import { familias } from "@/lib/taxonomia";
import { tituloLimpo } from "@/lib/titulo-limpo";
import css from "./Livro.module.css";

const chave = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR").trim();
const TRACO = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return <label className="block rounded-[18px] bg-papel px-4 pt-2.5 pb-2 focus-within:outline-2 focus-within:outline-bordo"><span className="block text-[12px] text-cinza">{rotulo}</span>{children}</label>;
}
const entrada = "w-full bg-transparent !text-[16px] leading-snug font-semibold text-texto-post outline-none";

/** editar o livro: a capa em cima, nas cores dela, e tudo o que a pessoa pode corrigir na sua estante */
export function EditarLivro({ livro, pintura, aoSalvar, aoFechar }: { livro: LivroSalvo; /** as cores da capa, as mesmas da página */ pintura: CSSProperties; aoSalvar: (dados: Partial<LivroSalvo>) => void; aoFechar: () => void }) {
  const janela = useRef<HTMLDialogElement>(null);
  const doCatalogo = useClassificacoes([livro], generoDoLivro)(livro).generos;
  const [titulo, setTitulo] = useState(livro.titulo);
  const [autor, setAutor] = useState(livro.autor ?? "");
  const [paginas, setPaginas] = useState(String(livro.paginas ?? ""));
  const [capa, setCapa] = useState(livro.capa);
  const [oculto, setOculto] = useState(!!livro.oculto);
  /** null = ninguém mexeu: continua o que já aparecia */
  const [mexidos, setMexidos] = useState<string[] | null>(null);
  const [juntando, setJuntando] = useState(false);
  const [termo, setTermo] = useState("");
  const [naCapa, setNaCapa] = useState(false);
  const generos = mexidos ?? doCatalogo;

  useEffect(() => {
    if (naCapa) return;
    const d = janela.current;
    if (d && !d.open) d.showModal();
    const soltar = acompanharTeclado(d);
    return () => { soltar(); d?.close(); };
  }, [naCapa]);

  const minimo = (livro.status ?? "lendo") === "lendo" ? (livro.paginaAtual ?? 0) : 0;
  const n = Number(paginas);
  const poucas = !!paginas && n < minimo;
  const paginasOk = !paginas || (Number.isInteger(n) && n >= Math.max(1, minimo) && n <= 100000);
  const pode = !!titulo.trim() && paginasOk;
  const mudar = (d: number) => setPaginas(String(Math.max(1, Math.min(100000, (Number(paginas) || 0) + d))));

  const tem = (g: string) => generos.some((x) => chave(x) === chave(g));
  const por = (g: string) => { if (!tem(g)) setMexidos([...generos, g]); setTermo(""); };
  const q = chave(termo);
  // primeiro o que começa com o que foi escrito; a família do gênero também acha os seus
  const daFamilia = q ? Object.entries(familias).filter(([f]) => chave(f).includes(q)).flatMap(([, o]) => Object.keys(o)) : [];
  const achados = [...new Set([...generosParaClassificar.filter((g) => chave(g).includes(q)).sort((a, b) => Number(chave(b).startsWith(q)) - Number(chave(a).startsWith(q))), ...daFamilia])].filter((g) => !tem(g)).slice(0, 12);
  const novo = termo.trim();
  const inedito = !!novo && !generosParaClassificar.some((g) => chave(g) === q) && !tem(novo);

  function salvar() {
    if (!pode) return;
    const [genero, ...secundarios] = generos;
    const tags = livro.classificacao?.tags ?? [];
    aoSalvar({
      titulo: titulo.trim(),
      autor: autor.trim(),
      ...(mexidos ? { classificacao: genero ? { genero, secundarios, tags } : tags.length ? { genero: "", tags } : undefined } : {}),
      ...(capa !== livro.capa ? { capa, capaEscolhida: true } : {}),
      ...(oculto !== !!livro.oculto ? { oculto } : {}),
      ...(paginas ? paginasCorrigidas(livro, n) : {}),
    });
  }

  if (naCapa) return <TrocarCapa titulo={tituloLimpo(titulo || livro.titulo)} autor={autor} atual={capa} onFechar={() => setNaCapa(false)} onEscolher={setCapa} />;
  return (
    <dialog ref={janela} aria-label="editar livro" onCancel={(e) => { e.preventDefault(); aoFechar(); }} onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-creme p-0 text-texto-post backdrop:bg-[#110d11]/50 sm:m-auto sm:h-fit sm:max-h-[92dvh] sm:max-w-[480px] sm:rounded-[32px]">
      <div style={pintura} className="relative rounded-b-[34px] px-5 pt-[max(12px,env(safe-area-inset-top))] pb-6 [background:var(--fundo)] [color:var(--tinta)]">
        <header className="flex min-h-12 items-center justify-between gap-3 text-[15px] font-semibold">
          <button type="button" onClick={aoFechar} className="-ml-2 min-h-11 px-2">cancelar</button>
          <h2 className="!text-[16px] !font-semibold [color:var(--tinta)]">editar livro</h2>
          <button type="button" onClick={salvar} disabled={!pode} className={`min-h-10 rounded-full px-4 disabled:opacity-45 ${css.cheio}`}>salvar</button>
        </header>
        <button type="button" onClick={() => setNaCapa(true)} aria-label="trocar a capa" className="relative mx-auto mt-3 block w-[124px]">
          <CapaLivro key={capa} titulo={tituloLimpo(titulo || livro.titulo)} capa={capa} autor={autor} cor={corDoLivro(livro.id)} className="w-full !rounded-lg shadow-[0_20px_34px_-16px_rgba(30,5,10,.65)] [&>span:last-child]:text-sm" />
          <span aria-hidden className="absolute -right-3 -bottom-3 grid size-10 place-items-center rounded-full bg-creme-quente text-ameixa shadow-[0_6px_14px_-6px_rgba(0,0,0,.5)]"><svg viewBox="0 0 24 24" className="size-5" {...TRACO}><path d="M4 8h3l1.500-2h7L17 8h3v11H4z M12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z" /></svg></span>
        </button>
      </div>

      <div className="px-5 pt-5 pb-[max(28px,env(safe-area-inset-bottom))]">
        <div className="grid gap-2.5">
          <Campo rotulo="título"><input value={titulo} maxLength={300} onChange={(e) => setTitulo(e.target.value)} className={entrada} /></Campo>
          <Campo rotulo="quem escreveu"><input value={autor} maxLength={200} onChange={(e) => setAutor(e.target.value)} className={entrada} /></Campo>
          <div className="flex items-center gap-2 rounded-[18px] bg-papel pr-3 focus-within:outline-2 focus-within:outline-bordo">
            <label className="min-w-0 flex-1 px-4 pt-2.5 pb-2"><span className="block text-[12px] text-cinza">páginas da sua edição</span><input aria-label="páginas da sua edição" type="number" inputMode="numeric" min={1} max={100000} placeholder="quantas?" value={paginas} onChange={(e) => setPaginas(e.target.value)} className={`${entrada} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`} /></label>
            {([["uma página a menos", -1, "M6 12h12"], ["uma página a mais", 1, "M12 6v12M6 12h12"]] as const).map(([r, d, p]) => <button key={r} type="button" aria-label={r} onClick={() => mudar(d)} className="grid size-11 flex-none place-items-center rounded-full bg-creme-quente"><svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" {...TRACO}><path d={p} /></svg></button>)}
          </div>
          {poucas ? <p role="alert" className="px-1 text-[13px] text-erro">você está na página {livro.paginaAtual}. ajuste o progresso antes de diminuir o total.</p> : null}
        </div>

        <h3 className="mt-6 !text-[17px] !font-semibold tracking-tight">gêneros</h3>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {generos.map((g) => (
            <button key={g} type="button" aria-label={`tirar ${g}`} onClick={() => setMexidos(generos.filter((x) => x !== g))} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-rosa-fundo pr-3 pl-4 text-[14px] font-semibold text-ameixa">{g.toLowerCase()}<svg aria-hidden viewBox="0 0 24 24" className="size-3.5" {...TRACO} strokeWidth={2.4}><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          ))}
          <button type="button" aria-expanded={juntando} onClick={() => { setJuntando((v) => !v); setTermo(""); }} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-current/35 px-4 text-[14px] font-semibold text-cinza">{juntando ? "pronto" : "+ adicionar"}</button>
        </div>
        {juntando ? (
          <div className="mt-3 rounded-[22px] bg-creme-quente p-3">
            <input autoFocus maxLength={48} value={termo} onChange={(e) => setTermo(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && novo) { e.preventDefault(); por(generosParaClassificar.find((g) => chave(g) === q) ?? novo.toLocaleLowerCase("pt-BR")); } }} placeholder="procure ou crie o seu" aria-label="procurar ou criar um gênero" className="h-11 w-full rounded-full bg-papel px-4 !text-[16px] outline-none focus:outline-2 focus:outline-bordo" />
            <div className="mt-3 flex max-h-52 flex-wrap gap-2 overflow-y-auto">
              {inedito ? <button type="button" onClick={() => por(novo.toLocaleLowerCase("pt-BR"))} className="min-h-10 rounded-full bg-bordo px-4 text-[13px] font-semibold text-creme">criar “{novo.toLocaleLowerCase("pt-BR")}”</button> : null}
              {achados.map((g) => <button key={g} type="button" onClick={() => por(g)} className="min-h-10 rounded-full bg-papel px-4 text-[13px] font-semibold">{g.toLowerCase()}</button>)}
            </div>
          </div>
        ) : null}
        {livro.classificacao?.genero ? <button type="button" onClick={() => setMexidos([])} className={`mt-2 min-h-11 text-[13px] font-semibold text-cinza ${mexidos?.length === 0 ? "hidden" : ""}`}>voltar aos gêneros do catálogo</button> : null}
        {mexidos?.length === 0 ? <p className="mt-3 text-[13px] text-cinza">ao salvar, voltam os gêneros do catálogo.</p> : null}
        <div className="mt-6 rounded-[18px] bg-papel"><LivroOculto oculto={oculto} onMudar={setOculto} /></div>
        <p className="mt-6 text-center text-[13px] text-cinza">título, capa, páginas e gêneros mudam só na sua estante.</p>
      </div>
    </dialog>
  );
}
