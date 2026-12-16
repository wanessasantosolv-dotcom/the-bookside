"use client";

import countries from "i18n-iso-countries";
import pt from "i18n-iso-countries/langs/pt.json";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { formatos } from "@/lib/formatos";
import { generosParaClassificar, useClassificacoes } from "@/lib/generos";
import { autoresDoLivro, rotuloAutoria } from "@/lib/jornada";
import type { GeneroAutoria } from "@/lib/nacionalidade";
import { generoDoLivro, paginasDoLivro } from "@/lib/numeros";
import { usePerfil, type FormatoLivro, type LivroSalvo } from "@/lib/perfil-store";
import { familias } from "@/lib/taxonomia";
import type { PaisLido } from "./Detalhes";
import { nomeDePessoa, tituloLimpo } from "./Pecas";

countries.registerLocale(pt);
const PAISES = Object.entries(countries.getNames("pt", { select: "official" })).sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
const AUTORIAS: GeneroAutoria[] = ["feminina", "masculina", "nao-binaria", "outra"];
const GERAL = "ficção geral";
const daTaxonomia = new Set(Object.values(familias).flatMap((f) => Object.keys(f)));
const outrosGeneros = generosParaClassificar.filter((g) => !daTaxonomia.has(g) && g !== GERAL);

const simples = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const campo = "mt-1 block h-12 w-full rounded-xl border border-linha bg-creme-quente px-3 text-[16px] font-medium text-ameixa";

/** corrigir o que a jornada usa de cada livro; o que falta preencher vem primeiro */
export function Corrigir({ lidos, paises, fechar }: { lidos: LivroSalvo[]; paises: PaisLido[]; fechar: () => void }) {
  const livros = usePerfil((s) => s.livros);
  const [id, setId] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const caixa = useRef<HTMLDivElement>(null);
  const classificar = useClassificacoes(lidos, generoDoLivro);

  useEffect(() => { caixa.current?.focus({ preventScroll: true }); }, [id]);
  useEffect(() => {
    // na fase de captura: o Esc fecha só a folha, não a tela da jornada
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (id) setId(null);
      else fechar();
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [id, fechar]);

  const lista = [...new Map(lidos.map((l) => [l.id, livros.find((x) => x.id === l.id) ?? l])).values()].map((l) => {
    const genero = classificar(l).genero?.toLowerCase();
    const pais = paises.find((p) => p.livros.some((x) => x.id === l.id))?.pais.nome;
    const formato = formatos.find((f) => f.id === l.formato)?.curto;
    const faltam = [!genero || genero === GERAL ? "gênero" : "", pais ? "" : "país", formato ? "" : "formato"].filter(Boolean);
    return { l, genero, pais, formato, faltam };
  });
  const aberto = lista.find((x) => x.l.id === id);
  const termo = simples(busca);
  const visiveis = lista.filter((x) => simples(`${tituloLimpo(x.l.titulo)} ${x.l.autor}`).includes(termo)).sort((a, b) => b.faltam.length - a.faltam.length);

  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-end lg:flex-row">
      <button type="button" aria-label="Fechar correção" tabIndex={-1} onClick={fechar} className="absolute inset-0 bg-black/40" />
      <div ref={caixa} tabIndex={-1} role="dialog" aria-label="Corrigir dados dos livros" className="pb-[var(--altura-menu)] relative flex max-h-[92%] w-full animate-subir flex-col rounded-t-3xl bg-creme text-ameixa outline-none lg:h-full lg:max-h-none lg:max-w-[440px] lg:rounded-none">
        <header className="flex flex-none items-center justify-between gap-3 px-5 pt-4 pb-2">
          <h3 className="text-[22px] font-bold tracking-[-.02em]">corrigir</h3>
          <button type="button" onClick={() => (aberto ? setId(null) : fechar())} className="min-h-11 text-[15px] font-semibold text-bordo">{aberto ? "voltar" : "fechar"}</button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
          {aberto ? (
            <Formulario key={aberto.l.id} livro={aberto.l} genero={aberto.genero} generos={classificar(aberto.l).generos} pais={aberto.pais} pronto={() => setId(null)} />
          ) : (
            <>
              {lista.length > 8 ? <input type="search" aria-label="Buscar livro" placeholder="Buscar livro" value={busca} onChange={(e) => setBusca(e.target.value)} className={campo} /> : null}
              <ul className="mt-2">
                {visiveis.map(({ l, genero, pais, formato, faltam }) => (
                  <li key={l.id} className="border-b border-linha last:border-0">
                    <button type="button" onClick={() => setId(l.id)} className="flex w-full items-center gap-3 py-2.5 text-left">
                      <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-10 flex-none" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-semibold">{tituloLimpo(l.titulo)}</span>
                        <span className="block text-[13px] leading-snug text-cinza">{[genero, pais, formato].filter(Boolean).join(" · ")}</span>
                        {faltam.length ? <span className="block text-[13px] leading-snug font-semibold text-bordo">falta {faltam.join(", ")}</span> : null}
                      </span>
                      <span aria-hidden className="text-[20px] text-cinza">›</span>
                    </button>
                  </li>
                ))}
              </ul>
              {!visiveis.length ? <p className="py-4 text-[15px] text-cinza">Nenhum livro encontrado.</p> : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Campo({ rotulo, ajuda, children }: { rotulo: string; ajuda?: string; children: ReactNode }) {
  return (
    <label className="block text-[14px] font-semibold">
      {rotulo}
      {children}
      {ajuda ? <span className="mt-1 block text-[12px] font-normal text-cinza">{ajuda}</span> : null}
    </label>
  );
}

function Formulario({ livro, genero, generos, pais, pronto }: { livro: LivroSalvo; genero?: string; generos: string[]; pais?: string; pronto: () => void }) {
  const editarLivro = usePerfil((s) => s.editarLivro);
  const escolhido = livro.classificacao?.genero && genero !== GERAL ? (genero ?? "") : "";
  const paginasAntes = String(paginasDoLivro(livro) ?? "");
  const [g, setG] = useState(escolhido);
  const [formato, setFormato] = useState<string>(livro.formato ?? "");
  const [paginas, setPaginas] = useState(paginasAntes);
  const [codigo, setCodigo] = useState(livro.autoriaPais?.codigo ?? "");
  const [autoria, setAutoria] = useState<string>(livro.autoriaGenero ?? "");
  const pessoas = autoresDoLivro(livro.autor);
  const quem = nomeDePessoa(livro.autor);

  function salvar(e: FormEvent) {
    e.preventDefault();
    const dados: Partial<LivroSalvo> = {};
    if (g !== escolhido) {
      const tags = livro.classificacao?.tags ?? [];
      dados.classificacao = g
        ? { genero: g, secundarios: generos.filter((x) => x.toLowerCase() !== g && x.toLowerCase() !== GERAL), tags }
        : tags.length ? { genero: "", tags } : undefined;
    }
    if (formato !== (livro.formato ?? "")) dados.formato = (formato || undefined) as FormatoLivro | undefined;
    if (paginas !== paginasAntes && Number(paginas) > 0) dados.paginas = Math.round(Number(paginas));
    if (Object.keys(dados).length) editarLivro(livro, dados);

    // país e autoria são de quem escreveu: valem para todos os livros dessa pessoa
    const daPessoa: Partial<LivroSalvo> = {};
    if (codigo !== (livro.autoriaPais?.codigo ?? "")) daPessoa.autoriaPais = codigo ? { nome: countries.getName(codigo, "pt") ?? codigo, codigo } : undefined;
    if (autoria !== (livro.autoriaGenero ?? "")) daPessoa.autoriaGenero = (autoria || undefined) as GeneroAutoria | undefined;
    if (Object.keys(daPessoa).length)
      for (const l of usePerfil.getState().livros) if (simples(l.autor ?? "") === simples(livro.autor)) editarLivro(l, daPessoa);
    pronto();
  }

  return (
    <form onSubmit={salvar} className="space-y-4">
      <div className="flex items-center gap-3">
        <CapaLivro titulo={tituloLimpo(livro.titulo)} capa={livro.capa} cor={corDoLivro(livro.id)} className="w-12 flex-none" />
        <p className="min-w-0"><span className="block text-[17px] leading-tight font-semibold break-words">{tituloLimpo(livro.titulo)}</span><span className="text-[14px] text-cinza">{quem}</span></p>
      </div>
      <Campo rotulo="Gênero principal">
        <select value={g} onChange={(e) => setG(e.target.value)} className={campo}>
          <option value="">{escolhido ? "Usar o do catálogo" : `Do catálogo: ${genero ?? "não encontrado"}`}</option>
          {g && !daTaxonomia.has(g) && !outrosGeneros.includes(g) ? <option value={g}>{g}</option> : null}
          {Object.entries(familias).map(([nome, itens]) => (
            <optgroup key={nome} label={nome}>{Object.keys(itens).filter((x) => x !== GERAL).map((x) => <option key={x} value={x}>{x}</option>)}</optgroup>
          ))}
          <optgroup label="Outros">{outrosGeneros.map((x) => <option key={x} value={x}>{x}</option>)}</optgroup>
        </select>
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Formato">
          <select value={formato} onChange={(e) => setFormato(e.target.value)} className={campo}>
            <option value="">Não informado</option>
            {formatos.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Páginas">
          <input type="number" inputMode="numeric" min={1} max={20000} value={paginas} onChange={(e) => setPaginas(e.target.value)} className={campo} />
        </Campo>
      </div>
      <Campo rotulo="País de quem escreveu" ajuda={pessoas.length === 1 ? `Vale para todos os seus livros de ${quem}.` : undefined}>
        <select value={codigo} onChange={(e) => setCodigo(e.target.value)} className={campo}>
          <option value="">{livro.autoriaPais ? "Usar o do Wikidata" : `Do Wikidata: ${pais ?? "não encontrado"}`}</option>
          {PAISES.map(([c, nome]) => <option key={c} value={c}>{nome}</option>)}
        </select>
      </Campo>
      {pessoas.length === 1 ? (
        <Campo rotulo="Autoria">
          <select value={autoria} onChange={(e) => setAutoria(e.target.value)} className={campo}>
            <option value="">Usar a do Wikidata</option>
            {AUTORIAS.map((a) => <option key={a} value={a}>{rotuloAutoria[a]}</option>)}
          </select>
        </Campo>
      ) : null}
      <button type="submit" className="h-12 w-full rounded-full bg-bordo text-[16px] font-semibold text-creme-quente">Salvar</button>
      <Link href={`/livro/${livro.id}`} className="flex min-h-11 items-center justify-center text-[15px] font-semibold text-bordo">Mudar nota ou datas na página do livro</Link>
    </form>
  );
}
