"use client";

import { diaDaData } from "@/lib/datas";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { MapaPaises } from "@/components/numeros/MapaPaises";
import { useHidratado } from "@/components/PerfilHidratacao";
import { corDoLivro } from "@/lib/cores";
import { diasDeLeituraNoAno, MESES } from "@/lib/jornada";
import { leiturasConcluidas } from "@/lib/leituras";
import { paisesDasAutoras, type Pais } from "@/lib/nacionalidade";
import { useClassificacoes } from "@/lib/generos";
import { anoDaRetrospectiva, calcularNumeros, generoDoLivro, mesDoReview, numero } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { Compartilhar } from "./Compartilhar";
import { Corrigir } from "./Corrigir";
import { DetalheAno, DetalheFormatos, DetalheGeneros, DetalheMarcantes, DetalheMeses, DetalhePaises, marcantesDoAno, type GeneroLido, type PaisLido } from "./Detalhes";
import { contar, Estrela, mesDe, tituloLimpo } from "./Pecas";
import css from "./Jornada.module.css";

/*
 * A jornada: os principais dados do ano em faixas coloridas, como lombadas
 * empilhadas. Tocar numa faixa faz a cor crescer até tomar a tela, com o
 * detalhe dentro; no pé aparece a próxima faixa. Assunto sem dado não aparece.
 */

type Id = "ano" | "meses" | "generos" | "marcantes" | "paises" | "formatos";
type Faixa = { id: Id; categoria: string; titulo: string; sub: string; tela: string; peso: string; visual?: ReactNode; detalhe: ReactNode };
type Aberta = { id: Id; recorte: string; fechando?: boolean };

/** o maior corpo em que o título cabe numa linha num celular estreito; abaixo disso, duas linhas */
const corpoDoTitulo = (f: Faixa) => {
  const cabe = Math.floor((f.visual ? 218 : 320) / (f.titulo.length * 0.56));
  return cabe >= 23 ? Math.min(30, cabe) : 22;
};

const ATALHOS = [
  { href: "/caderno", nome: "caderno", cor: "bg-rosa-claro", icone: "M5 3h13a2 2 0 0 1 2 2v16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 0v18m3-12h6m-6 4h4" },
  { href: "/numeros/calendario", nome: "calendário", cor: "bg-[#c9d3ee]", icone: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 4h1m3 0h1m3 0h1" },
  { href: "/desafios", nome: "desafios", cor: "bg-citrico", icone: "M7 3h10v6a5 5 0 0 1-10 0V3ZM7 5H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4m-4 2v6m-4 1h8" },
  { href: "/journal", nome: "retrôs", cor: "bg-manteiga", icone: "M12 5C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15M6 8h3m6 0h3" },
];

/** os países de quem escreveu os livros; null enquanto consulta */
function usePaises(lidos: LivroSalvo[]): PaisLido[] | null {
  const chave = [...new Set(lidos.map((l) => l.autor).filter(Boolean))].sort().join("|");
  const [r, setR] = useState<{ chave: string; dados: Record<string, Pais | null> } | null>(null);
  useEffect(() => {
    if (!chave) return;
    let vivo = true;
    paisesDasAutoras(chave.split("|"))
      .then((dados) => vivo && setR({ chave, dados: { ...dados } }))
      .catch(() => vivo && setR({ chave, dados: {} }));
    return () => { vivo = false; };
  }, [chave]);
  return useMemo(() => {
    if (!chave) return [];
    if (r?.chave !== chave) return null;
    const por = new Map<string, PaisLido>();
    for (const l of lidos) {
      const achado = l.autoriaPais ?? r.dados[l.autor?.toLowerCase()];
      if (!achado) continue;
      const pais = paisDeHoje(achado);
      // pelo código: o mesmo país pode vir escrito de dois jeitos
      const k = pais.codigo || pais.nome;
      const x = por.get(k) ?? { pais, qtd: 0, livros: [] };
      x.qtd++;
      x.livros.push(l);
      if (pais.nome.length < x.pais.nome.length) x.pais = pais;
      por.set(k, x);
    }
    return [...por.values()].sort((a, b) => b.qtd - a.qtd);
  }, [chave, r, lidos]);
}

/** o gênero principal de cada livro (o mesmo da página do livro); "ficção geral" diz pouco e fica por último */
function useGeneros(lidos: LivroSalvo[]): GeneroLido[] {
  const classificar = useClassificacoes(lidos, generoDoLivro);
  const chave = JSON.stringify(lidos.map((l) => classificar(l).genero?.toLowerCase() ?? ""));
  return useMemo(() => {
    const por = new Map<string, LivroSalvo[]>();
    (JSON.parse(chave) as string[]).forEach((g, i) => {
      if (g && lidos[i]) por.set(g, [...(por.get(g) ?? []), lidos[i]]);
    });
    const geral = (g: GeneroLido) => Number(g.nome === "ficção geral");
    return [...por].map(([nome, livros]) => ({ nome, livros })).sort((a, b) => geral(a) - geral(b) || b.livros.length - a.livros.length || a.nome.localeCompare(b.nome));
  }, [chave, lidos]);
}

/** países que mudaram de nome, ou que o Wikidata separa, contam como o de hoje */
const PAIS_DE_HOJE: [RegExp, Pais][] = [
  [/Grã-Bretanha|^(Inglaterra|Escócia|País de Gales)$/i, { nome: "Reino Unido", codigo: "GB" }],
  [/^(Império Alemão|República de Weimar|Alemanha (Nazista|Ocidental|Oriental))$/i, { nome: "Alemanha", codigo: "DE" }],
  [/^Império do Japão$/i, { nome: "Japão", codigo: "JP" }],
  [/^Império do Brasil$/i, { nome: "Brasil", codigo: "BR" }],
  [/^República Popular da China$/i, { nome: "China", codigo: "CN" }],
];
const paisDeHoje = (p: Pais) => PAIS_DE_HOJE.find(([r]) => r.test(p.nome))?.[1] ?? p;

export function JornadaEmFaixas() {
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const atual = new Date().getFullYear();
  const [ano, setAno] = useState(atual);
  const concluidas = useMemo(() => leiturasConcluidas(livros), [livros]);
  const anos = useMemo(
    () => [...new Set([atual, ...concluidas.map((l) => Number(diaDaData(l.lidoEm)?.slice(0, 4))).filter((a) => a >= 1900 && a <= atual)])].sort((a, b) => b - a),
    [concluidas, atual],
  );
  const visivel = anos.includes(ano) ? ano : atual;
  const n = useMemo(() => calcularNumeros(livros, visivel === atual ? meta : null, visivel), [livros, meta, visivel, atual]);
  const paises = usePaises(n.lidos);
  const generos = useGeneros(n.lidos);

  const faixas = useMemo(() => {
    const lista: Faixa[] = [];
    const estrelas = n.meta ? Math.min(30, n.meta) : 0;
    const cheias = n.meta ? Math.min(estrelas, Math.floor((n.total / n.meta) * estrelas)) : 0;
    lista.push({
      id: "ano", tela: "o seu ano", categoria: "seu ano", titulo: contar(n.total), peso: "min-h-[137px] grow-[15]",
      sub: !n.meta ? `em ${visivel}` : n.faltam ? `${n.faltam === 1 ? "falta 1" : `faltam ${numero(n.faltam)}`} para a meta de ${numero(n.meta)}` : `meta de ${numero(n.meta)} alcançada`,
      visual: estrelas ? (
        <span aria-hidden className="mt-auto grid flex-none grid-cols-[repeat(15,minmax(0,22px))] gap-x-[5px] gap-y-1.5 text-[var(--acento)]">
          {Array.from({ length: estrelas }, (_, i) => <Estrela key={i} className={`w-full ${i < cheias ? "" : "opacity-20"}`} />)}
        </span>
      ) : null,
      detalhe: <DetalheAno n={n} atual={visivel === atual} dias={diasDeLeituraNoAno(livros, visivel)} semData={concluidas.filter((l) => !l.lidoEm).length} />,
    });

    const porMes = MESES.map((_, m) => n.lidos.filter((l) => mesDe(l) === m).length);
    const max = Math.max(...porMes);
    if (max) {
      const cheios = porMes.flatMap((q, m) => (q === max ? [m] : []));
      const altura = Math.min(13, 58 / max - 2);
      lista.push({
        id: "meses", tela: "mês a mês", categoria: cheios.length === 1 ? "mês mais cheio" : "meses mais cheios",
        titulo: cheios.length > 2 ? `${MESES[cheios[0]].toLowerCase()} e mais ${cheios.length - 1}` : cheios.map((m) => MESES[m].toLowerCase()).join(" e "), peso: "min-h-[90px] grow-[10]",
        sub: contar(max),
        visual: (
          <span aria-hidden className="absolute right-5 bottom-4 grid h-[62px] w-[108px] grid-cols-12 items-end gap-[3px] lg:h-[62px] lg:w-[150px]">
            {porMes.map((q, m) => (
              <span key={m} className="flex flex-col gap-[2px]">
                {altura >= 2 ? Array.from({ length: q }, (_, i) => <span key={i} style={{ height: altura, background: q === max ? "var(--acento)" : "var(--apoio)" }} className="rounded-[2px]" />) : <span style={{ height: (q / max) * 60, background: q === max ? "var(--acento)" : "var(--apoio)" }} className="rounded-[2px]" />}
              </span>
            ))}
          </span>
        ),
        detalhe: <DetalheMeses key={visivel} n={n} inicial={cheios[0]} />,
      });
    }

    const genero = generos[0];
    if (n.total)
      lista.push({
        id: "generos", tela: "gêneros e autoria", categoria: genero ? "gênero mais lido" : "autoria", titulo: genero ? genero.nome : "quem você leu", peso: "min-h-[80px] grow-[9]",
        sub: genero ? contar(genero.livros.length) : "",
        detalhe: <DetalheGeneros key={visivel} n={n} generos={generos} />,
      });

    const marcante = marcantesDoAno(n)[0];
    if (marcante)
      lista.push({
        id: "marcantes", tela: "os que marcaram", categoria: marcante.rotulo, titulo: tituloLimpo(marcante.livro.titulo), peso: "min-h-[96px] grow-[11]",
        sub: marcante.valor,
        visual: <span aria-hidden className="absolute top-3.5 right-7"><CapaLivro titulo={marcante.livro.titulo} capa={marcante.livro.capa} cor={corDoLivro(marcante.livro.id)} className="w-[74px] rotate-[7deg] lg:w-[96px]" /></span>,
        detalhe: <DetalheMarcantes key={visivel} n={n} />,
      });

    if (paises?.length)
      lista.push({
        id: "paises", tela: "por onde você leu", categoria: "nacionalidades", titulo: paises.length === 1 ? paises[0].pais.nome : `${paises.length} países`, peso: "min-h-[80px] grow-[9]",
        sub: "",
        visual: (
          <span aria-hidden className="pointer-events-none absolute top-1/2 right-4 w-[112px] -translate-y-1/2 [--color-bege:var(--texto)] [--color-papel:var(--faixa)] lg:top-auto lg:bottom-3 lg:w-[170px] lg:translate-y-0">
            <MapaPaises lista={paises} semMoldura corDoPais={() => "var(--acento)"} />
          </span>
        ),
        detalhe: <DetalhePaises key={visivel} lista={paises} total={n.total} />,
      });

    const formato = n.porFormato.filter((f) => f.qtd).sort((a, b) => b.qtd - a.qtd)[0];
    if (formato)
      lista.push({
        id: "formatos", tela: "seu jeito de ler", categoria: "formato mais lido", titulo: formato.onde, peso: "min-h-[80px] grow-[9]",
        sub: contar(formato.qtd),
        detalhe: <DetalheFormatos key={visivel} n={n} />,
      });
    return lista;
  }, [n, paises, generos, livros, concluidas, visivel, atual]);

  // ── abrir, seguir para a próxima e fechar ──
  const [aberta, setAberta] = useState<Aberta | null>(null);
  const [painel, setPainel] = useState<"corrigir" | "compartilhar" | null>(null);
  const fecharPainel = useCallback(() => setPainel(null), []);
  const [anterior, setAnterior] = useState<Id | null>(null);
  const lugares = useRef(new Map<Id, HTMLButtonElement>());
  const tela = useRef<HTMLElement>(null);
  const empurrou = useRef(false);
  const abertaAgora = useRef<Aberta | null>(null);
  useEffect(() => { abertaAgora.current = aberta; }, [aberta]);

  /** onde a faixa está, como recorte do painel que cobre a tela */
  const recorteDe = useCallback((id: Id) => {
    const f = lugares.current.get(id)?.getBoundingClientRect();
    const main = lugares.current.get(id)?.closest("main")?.getBoundingClientRect();
    if (!f || !main) return "45% 0";
    // o painel termina onde começa o menu do celular
    const menu = window.matchMedia("(min-width: 64rem)").matches ? null : document.querySelector("main nav.fixed");
    const base = menu?.getBoundingClientRect().top ?? window.innerHeight;
    return [f.top, main.right - f.right, base - f.bottom, f.left - main.left].map((v) => `${Math.max(0, Math.round(v))}px`).join(" ");
  }, []);

  const url = (id: Id | null) => {
    const u = new URL(window.location.href);
    if (id) u.searchParams.set("ver", id);
    else u.searchParams.delete("ver");
    return u;
  };
  function abrir(id: Id) {
    setAberta({ id, recorte: recorteDe(id) });
    window.history.pushState(null, "", url(id));
    empurrou.current = true;
  }
  function seguir(id: Id) {
    setAnterior(aberta?.id ?? null);
    setAberta({ id, recorte: "calc(100% - 52px) 0 0 0" });
    window.history.replaceState(null, "", url(id));
  }
  const recolher = useCallback(() => {
    const a = abertaAgora.current;
    if (!a || a.fechando) return;
    setAnterior(null);
    setPainel(null);
    setAberta({ id: a.id, recorte: recorteDe(a.id), fechando: true });
  }, [recorteDe]);
  const fechar = useCallback(() => {
    // o voltar do celular e o X fazem o mesmo caminho
    if (empurrou.current) window.history.back();
    else {
      window.history.replaceState(null, "", url(null));
      recolher();
    }
  }, [recolher]);

  useEffect(() => {
    const ler = (evento?: Event) => {
      const q = new URLSearchParams(window.location.search);
      const y = Number(q.get("ano"));
      setAno(y >= 1900 && y <= atual ? y : atual);
      const ver = q.get("ver") as Id | null;
      if (ver) setAberta({ id: ver, recorte: "0" });
      else if (evento) {
        empurrou.current = false;
        recolher();
      }
    };
    ler();
    window.addEventListener("popstate", ler);
    return () => window.removeEventListener("popstate", ler);
  }, [atual, recolher]);

  const idAberta = aberta?.id;
  const fechando = !!aberta?.fechando;
  useEffect(() => {
    if (!idAberta) return;
    if (fechando) {
      const t = setTimeout(() => {
        setAberta(null);
        requestAnimationFrame(() => lugares.current.get(idAberta)?.focus({ preventScroll: true }));
      }, 310);
      return () => clearTimeout(t);
    }
    tela.current?.focus({ preventScroll: true });
    const t = setTimeout(() => setAnterior(null), 470);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", esc);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", esc);
    };
  }, [idAberta, fechando, fechar]);
  const faixaAberta = faixas.find((f) => f.id === idAberta);
  const travada = !!faixaAberta;
  useEffect(() => {
    if (!travada) return;
    const raiz = document.documentElement;
    raiz.style.overflow = "hidden";
    return () => { raiz.style.overflow = ""; };
  }, [travada]);

  function trocarAno(y: number) {
    setAno(y);
    const u = new URL(window.location.href);
    if (y === atual) u.searchParams.delete("ano");
    else u.searchParams.set("ano", String(y));
    window.history.replaceState(null, "", u);
  }

  if (!hidratado) return null;
  const revista = visivel === atual ? mesDoReview() : null;
  const proxima = faixaAberta && faixas.length > 1 ? faixas[(faixas.indexOf(faixaAberta) + 1) % faixas.length] : null;
  const faixaAnterior = faixas.find((f) => f.id === anterior);

  return (
    <>
      <div inert={travada} className="flex flex-1 flex-col font-sans">
        <header className="flex h-[54px] flex-none items-center justify-between px-5 lg:h-20 lg:px-10">
          <h1 className="text-[26px] leading-tight font-medium text-ameixa">jornada</h1>
          <select aria-label="Ano da jornada" value={visivel} onChange={(e) => trocarAno(Number(e.target.value))} className="h-11 bg-creme text-[16px] font-semibold text-bordo">
            {anos.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </header>
        <div className={n.total ? "flex flex-1 flex-col lg:grid lg:auto-rows-fr lg:grid-cols-3" : "flex-none"}>
          {faixas.map((f, i) => (
            <button
              key={f.id}
              ref={(el) => { if (el) lugares.current.set(f.id, el); else lugares.current.delete(f.id); }}
              type="button"
              onClick={() => abrir(f.id)}
              className={`relative flex w-full basis-auto flex-col overflow-hidden px-5 py-2.5 text-left -outline-offset-4 lg:min-h-[240px] lg:justify-start lg:p-8 ${i ? "justify-center" : ""} ${n.total ? f.peso : "min-h-[148px]"} ${css.cor} ${css[f.id]}`}
            >
              {/* o nome da categoria em destaque, com o detalhe ao lado; embaixo, o resultado */}
              <span className={`block flex-none text-[14px] leading-[22px] font-medium lg:text-[16px] lg:leading-7 ${i && f.visual ? `pr-[122px] ${f.id === "marcantes" ? "" : "lg:pr-0"}` : ""}`}>
                <strong className="text-[17px] font-bold lg:text-[21px]">{f.categoria}</strong>{f.sub ? <span className="whitespace-nowrap">{" "}· {f.sub}</span> : null}
              </span>
              {/* o resultado ocupa a largura que tem; quando não cabe numa linha, fica menor e usa duas */}
              <span style={{ "--t": `${i ? corpoDoTitulo(f) : 42}px`, width: i && f.visual ? "calc(100% - 122px)" : undefined } as CSSProperties} className={`max-w-full flex-none text-[length:var(--t)] leading-[1.2] font-medium tracking-[-.025em] text-[var(--acento)] lg:text-[length:calc(var(--t)*1.25)] ${i ? "line-clamp-2 break-words lg:line-clamp-4" : ""}`}>{f.titulo}</span>
              {f.visual}
            </button>
          ))}
        </div>
        {!n.total ? (
          <p className="px-5 py-6 text-[15px] text-cinza lg:px-10">
            Nenhuma leitura concluída em {visivel}. <Link href="/estantes" className="font-semibold text-bordo">Ir para as estantes</Link>
          </p>
        ) : null}
        {revista ? (
          <Link href={`/retrospectivas/${revista.ano}-${String(revista.mes + 1).padStart(2, "0")}`} className="flex min-h-11 items-center justify-between px-5 pt-2 text-[15px] font-semibold text-bordo lg:px-10">
            retrospectiva de {MESES[revista.mes].toLowerCase()} <span aria-hidden>→</span>
          </Link>
        ) : null}
        {anoDaRetrospectiva() === visivel ? (
          <Link href={`/retrospectivas/${visivel}`} className="flex min-h-11 items-center justify-between px-5 pt-2 text-[15px] font-semibold text-bordo lg:px-10">
            retrospectiva de {visivel} <span aria-hidden>→</span>
          </Link>
        ) : null}
        {/* o respiro à direita é do botão + */}
        <nav aria-label="Seus registros" className="grid flex-none grid-cols-4 gap-2 py-2.5 pr-[84px] pl-5 lg:max-w-[560px] lg:px-10 lg:py-6">
          {ATALHOS.map((a) => (
            <Link key={a.href} href={a.href.startsWith("/caderno") || a.href.startsWith("/numeros") ? `${a.href}?ano=${visivel}` : a.href} className="flex min-w-0 flex-col items-center gap-1.5 text-[12px] font-semibold text-ameixa">
              <span className={`inverso grid h-11 w-full place-items-center rounded-2xl text-ameixa ${a.cor}`}>
                <svg aria-hidden viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="#272725" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={a.icone} /></svg>
              </span>
              {a.nome}
            </Link>
          ))}
        </nav>
      </div>

      {faixaAberta && aberta ? (
        // vai até o fim da tela; a cor da faixa aparece em volta da barra do celular
        <div data-rodape-acao data-jornada-aberta className="fixed inset-x-0 top-[var(--topo)] bottom-0 z-20 mx-auto w-full max-w-[720px] font-sans lg:left-[var(--lateral)] lg:mx-0 lg:w-auto lg:max-w-none">
          {faixaAnterior ? <div aria-hidden className={`absolute inset-0 ${css.cor} ${css[faixaAnterior.id]}`} /> : null}
          <section
            ref={tela}
            tabIndex={-1}
            key={`${aberta.id}-${fechando}`}
            aria-label={faixaAberta.tela}
            style={{ "--recorte": aberta.recorte } as CSSProperties}
            className={`absolute inset-0 flex flex-col pb-[var(--altura-menu)] outline-none! ${css.cor} ${css[faixaAberta.id]} ${fechando ? css.fecha : css.abre}`}
          >
            <div className={`flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain ${fechando ? "" : css.surge}`}>
              <header className="flex h-16 flex-none items-center pr-2 pl-5 lg:h-20 lg:px-10">
                <h2 className="min-w-0 flex-1 text-[24px] leading-tight font-bold tracking-[-.03em] lg:text-[32px]">{faixaAberta.tela}</h2>
                {n.total ? ([["compartilhar", "M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"], ["corrigir", "M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4"]] as const).map(([p, d]) => (
                  // no celular só o ícone; no computador, com o nome
                  <button key={p} type="button" aria-label={p} onClick={() => setPainel(p)} className="flex h-11 min-w-11 flex-none items-center justify-center gap-2 text-[15px] font-semibold lg:px-3">
                    <svg aria-hidden viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
                    <span className="hidden lg:inline">{p}</span>
                  </button>
                )) : null}
                <button type="button" onClick={fechar} aria-label="Voltar para a jornada" className="grid size-11 rounded-full place-items-center">
                  <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                </button>
              </header>
              <div className="flex flex-1 flex-col lg:grid lg:grid-cols-2 lg:content-start [&>*]:min-w-0">{faixaAberta.detalhe}</div>
            </div>
            {proxima ? (
              <button type="button" onClick={() => seguir(proxima.id)} className={`flex h-[52px] flex-none items-center justify-between gap-3 lg:justify-start border-t border-black/15 px-5 text-[16px] font-semibold -outline-offset-4 lg:px-10 ${css.cor} ${css[proxima.id]}`}>
                <span className="truncate"><strong className="font-bold">{proxima.categoria}</strong><span className="font-medium"> · {proxima.titulo}</span></span>
                <svg aria-hidden viewBox="0 0 24 24" className="size-5 flex-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15 6-6 6 6" /></svg>
              </button>
            ) : null}
            {painel === "corrigir" && !fechando ? <Corrigir lidos={n.lidos} paises={paises ?? []} fechar={fecharPainel} /> : null}
            {painel === "compartilhar" && !fechando ? <Compartilhar id={faixaAberta.id} n={n} generos={generos} paises={paises ?? []} fechar={fecharPainel} /> : null}
          </section>
        </div>
      ) : null}
    </>
  );
}
