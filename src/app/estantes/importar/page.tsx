"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import { FotoDaEstante, limparFoto } from "@/components/estantes/FotoDaEstante";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { TelaApp } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { TrocarCapa } from "@/components/TrocarCapa";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { buscaDoApp, CATALOGO_INDISPONIVEL, type LivroBusca } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { ESTANTES, estanteDe, resolverItem, resumo, useImportacao, type ItemFila } from "@/lib/importacao";
import { normalizar, type EstanteImport, type ItemImport } from "@/lib/importar";
import { usePerfil } from "@/lib/perfil-store";
import { lerComoTexto, lerCsv, lerTextoQualquer, lerXlsx, planilhaParaItens, planilhaPessoal, listaPessoal } from "@/lib/planilha";

/*
 * Importar livros, no estilo dos apps que já fazem isso bem:
 * origem → resumo do arquivo (escolher estantes) → importação em segundo plano → revisar só o que precisa.
 */

type Origem = "goodreads" | "storygraph" | "skoob" | "lista";

const ORIGENS: { id: Origem | "kindle"; nome: string; detalhe: string; cls: string; icone: string }[] = [
  { id: "goodreads", nome: "Goodreads", detalhe: "Também Maratona e outros no mesmo formato", cls: "bg-citacao-suave text-citacao-tinta", icone: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7" },
  { id: "storygraph", nome: "StoryGraph", detalhe: "Arquivo exportado do StoryGraph", cls: "bg-meta-suave text-meta-tinta", icone: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { id: "skoob", nome: "Skoob", detalhe: "Com uma extensão gratuita do navegador", cls: "bg-descoberta-suave text-descoberta-tinta", icone: "M4 5h4v14H4zM10 5h4v14h-4zM16 6l3.5-1 3 13-3.5 1z" },
  { id: "kindle", nome: "Kindle", detalhe: "Livros e trechos destacados", cls: "bg-diario-suave text-diario-tinta", icone: "M6 2h12a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM9 18h6" },
  { id: "lista", nome: "Planilha ou lista", detalhe: "Excel, CSV ou um livro por linha", cls: "bg-papel text-tinta-suave", icone: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" },
];

const PASSOS: Record<Origem, string[]> = {
  goodreads: ["No site do Goodreads, abra My Books e depois Import and export.", "Toque em Export Library e baixe o arquivo .csv quando ficar pronto.", "Envie o arquivo aqui. Lidos, quero ler, lendo e abandonados entram com notas, datas e resenhas."],
  storygraph: ["No StoryGraph, abra Manage Account e depois Export StoryGraph Library.", "Baixe o arquivo .csv que chega por e-mail ou fica disponível na página.", "Envie o arquivo aqui."],
  skoob: ["O Skoob não tem exportação própria. No computador, instale uma extensão gratuita que exporta a estante do Skoob em formato Goodreads (procure “Skoob para Goodreads” na Chrome Web Store).", "Com o Skoob aberto e logado, use a extensão para gerar o arquivo .csv.", "Envie o arquivo aqui."],
  lista: ["Use Excel (.xlsx) ou CSV com quatro colunas: título, data de início, data de fim e estrelas. Autor e ISBN são opcionais e ajudam a encontrar a edição correta.", "Use datas completas (DD/MM/AAAA) e notas de 0,5 a 5, por exemplo 4,5. Se não souber a data ou a nota, deixe vazio. Sem fim nem nota, o livro entra em lendo (com início) ou quero ler (sem início).", "Para colar uma lista, use um livro por linha e separe os quatro campos com |, exatamente como no exemplo abaixo."],
};

function Ic({ d, tamanho = 20 }: { d: string; tamanho?: number }) {
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const CONTAGEM: Record<EstanteImport, [string, string]> = { lido: ["lido", "lidos"], quero: ["quero ler", "quero ler"], lendo: ["lendo", "lendo"], abandonado: ["abandonado", "abandonados"], tenho: ["só tenho", "só tenho"] };

const cartao = "rounded-[16px] bg-creme-quente shadow-[0_0_0_1px_var(--color-linha)]";
const botao = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme hover:bg-bordo-suave disabled:opacity-40 sm:w-auto";
const botaoLinha = "inline-flex h-11 items-center justify-center rounded-full border border-bege px-5 text-[14px] font-semibold text-ameixa hover:border-bordo";

// ───────── 1. origem e arquivo ─────────

function Escolher({ aoLer, naFoto }: { aoLer: (itens: ItemImport[], arquivo: string, origem: string) => void; naFoto?: boolean }) {
  const [origem, setOrigem] = useState<Origem | null>(null);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [lendo, setLendo] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const [foto, setFoto] = useState(!!naFoto);
  // veio de "escanear estante": o cartão da foto já abre
  useEffect(() => { if (new URLSearchParams(window.location.search).get("foto")) setFoto(true); }, []);
  const nomeOrigem = ORIGENS.find((o) => o.id === origem)?.nome ?? "Arquivo";

  async function abrir(f: File | undefined) {
    if (!f) return;
    setErro(null);
    setLendo(true);
    const nome = f.name.toLowerCase();
    try {
      let itens: ItemImport[];
      const cabeca = new Uint8Array(await f.slice(0, 4).arrayBuffer());
      if (/\.xls$/.test(nome)) throw new Error("xls");
      if (/\.(xlsx|xlsm)$/.test(nome) || (cabeca[0] === 0x50 && cabeca[1] === 0x4b)) {
        const linhas = await lerXlsx(await f.arrayBuffer());
        itens = origem === "lista" ? planilhaPessoal(linhas) : planilhaParaItens(linhas, { todasEstantes: true });
      }
      else {
        const conteudo = await lerComoTexto(f);
        itens = origem === "lista" ? (/\.(csv|tsv)$/.test(nome) ? planilhaPessoal(lerCsv(conteudo)) : listaPessoal(conteudo)) : /\.(csv|tsv)$/.test(nome) ? planilhaParaItens(lerCsv(conteudo), { todasEstantes: true }) : lerTextoQualquer(conteudo, { todasEstantes: true });
      }
      if (!itens.length) throw new Error("vazio");
      aoLer(itens, f.name, nomeOrigem);
    } catch (e) {
      setErro(
        (e as Error).message.startsWith("revisar:") ? (e as Error).message.replace("revisar:", "Revise") : (e as Error).message === "xls"
          ? "Esse é o formato antigo do Excel (.xls). No Excel, use “Salvar como” .xlsx ou .csv e tente de novo."
          : (e as Error).message === "vazio"
            ? "Não encontramos livros nesse arquivo. Confira se é o arquivo exportado e tente de novo."
            : "Não conseguimos ler esse arquivo. Aceitamos .csv, .xlsx, .json e .txt.",
      );
    } finally {
      setLendo(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  if (foto) return <FotoDaEstante aoLer={aoLer} voltar={() => setFoto(false)} />;

  return (
    <div>
      <Titulo nivel="tela">importar livros</Titulo>
      <p className="mt-1 text-[14px] text-cinza">Traga sua estante, por foto ou de outro app.</p>

      <button type="button" onClick={() => { setFoto(true); setOrigem(null); setErro(null); window.scrollTo(0, 0); }} className="mt-5 flex w-full items-center gap-3 rounded-[16px] bg-bordo p-4 text-left text-creme hover:bg-bordo-suave">
        <span className="grid size-11 flex-none place-items-center rounded-[12px] bg-creme text-bordo">
          <Ic d="M4 8h3l1.5-2h7L17 8h3v11H4zM12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Escanear estante</span>
          <span className="block text-[13px] opacity-85">Seus livros físicos, lidos pela câmera</span>
        </span>
        <Ic d="M9 6l6 6-6 6" tamanho={18} />
      </button>

      <ul className="mt-2 space-y-2">
        {ORIGENS.map((o) => {
          const ativa = origem === o.id;
          const conteudo = (
            <>
              <span className={`grid size-11 flex-none place-items-center rounded-[12px] ${o.cls}`}>
                <Ic d={o.icone} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-ameixa">{o.nome}</span>
                <span className="block text-[13px] text-cinza">{o.detalhe}</span>
              </span>
              <Ic d={ativa ? "M6 15l6-6 6 6" : "M9 6l6 6-6 6"} tamanho={18} />
            </>
          );
          return (
            <li key={o.id}>
              {o.id === "kindle" ? (
                <Link href="/estantes/kindle" className={`flex items-center gap-3 p-3 text-cinza hover:text-bordo ${cartao}`}>
                  {conteudo}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOrigem(ativa ? null : (o.id as Origem));
                    setErro(null);
                  }}
                  aria-expanded={ativa}
                  className={`flex w-full items-center gap-3 p-3 text-left text-cinza hover:text-bordo ${cartao} ${ativa ? "shadow-[0_0_0_2px_var(--color-bordo)]" : ""}`}
                >
                  {conteudo}
                </button>
              )}
              {ativa ? (
                <div className="mt-2 rounded-[16px] bg-papel p-4">
                  {o.id === "lista" ? <div className="mb-3 rounded-xl bg-citacao-suave p-3 text-[13px] leading-relaxed text-citacao-tinta"><strong className="block">método menos confiável</strong> Planilhas e listas são mais propensas a erros de identificação e datas. Prefira o arquivo exportado pelo app de origem e revise os dados e as correspondências antes de finalizar.</div> : null}
                  <ol className="space-y-2 text-[14px] leading-snug text-tinta-suave">
                    {PASSOS[o.id as Origem].map((p, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="grid size-6 flex-none place-items-center rounded-full bg-creme-quente text-[12px] font-semibold text-bordo">{i + 1}</span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ol>
                  <input ref={entrada} type="file" hidden accept=".csv,.tsv,.xlsx,.xlsm,.xls,.json,.txt,text/csv,application/json,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(e) => abrir(e.target.files?.[0])} />
                  <button type="button" onClick={() => entrada.current?.click()} disabled={lendo} className={`mt-4 ${botao}`}>
                    <Ic d="M12 16V4M7 9l5-5 5 5M5 20h14" tamanho={18} />
                    {lendo ? "Lendo o arquivo…" : "Escolher arquivo"}
                  </button>
                  {o.id === "lista" ? (
                    <div className="mt-4">
                      <label htmlFor="lista" className="text-[13px] font-semibold text-ameixa">
                        Ou cole a lista
                      </label>
                      <textarea id="lista" value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} placeholder={"Torto arado | 01/04/2026 | 14/04/2026 | 4\nKindred | 10/05/2026 | 20/05/2026 | 4,5"} className="mt-1.5 w-full resize-y rounded-[12px] border border-bege bg-creme-quente p-3 font-mono text-[13px] text-ameixa outline-none focus:border-bordo" />
                      <button
                        type="button"
                        disabled={!texto.trim()}
                        onClick={() => {
                          try {
                            const itens = listaPessoal(texto);
                            if (!itens.length) return setErro("Não encontramos livros na lista.");
                            aoLer(itens, "Lista colada", "Planilha ou lista");
                          } catch (e) { setErro((e as Error).message.replace("revisar:", "Revise")); }
                        }}
                        className={`mt-2 ${botaoLinha}`}
                      >
                        Usar esta lista
                      </button>
                    </div>
                  ) : null}
                  {erro ? (
                    <p role="alert" className="mt-3 text-[13px] font-semibold text-erro">
                      {erro}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ───────── 2. resumo do arquivo ─────────

function Resumo({ itens, arquivo, origem, voltar }: { itens: ItemImport[]; arquivo: string; origem: string; voltar: () => void }) {
  const livros = usePerfil((s) => s.livros);
  const iniciar = useImportacao((s) => s.iniciar);
  const [incluir, setIncluir] = useState<Record<EstanteImport, boolean>>({ lido: true, quero: true, lendo: true, abandonado: true, tenho: true });
  const [duplicados, setDuplicados] = useState<"manter" | "atualizar">("manter");

  // o mesmo livro duas vezes no arquivo vira um só
  const unicos = useMemo(() => {
    const m = new Map<string, ItemImport>();
    for (const i of itens) m.set(`${normalizar(i.titulo)}|${normalizar(i.autor ?? "")}`, i);
    return [...m.values()];
  }, [itens]);
  const porEstante = useMemo(() => {
    const c: Record<EstanteImport, number> = { lido: 0, quero: 0, lendo: 0, abandonado: 0, tenho: 0 };
    for (const i of unicos) c[estanteDe(i)]++;
    return c;
  }, [unicos]);
  const titulos = useMemo(() => new Set(livros.map((l) => normalizar(l.titulo))), [livros]);
  const escolhidos = unicos.filter((i) => incluir[estanteDe(i)]);
  const repetidos = escolhidos.filter((i) => titulos.has(normalizar(i.titulo))).length;
  const comNota = unicos.filter((i) => i.nota).length;

  return (
    <div>
      <button type="button" onClick={voltar} className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo">
        {origem === "Foto da estante" ? "‹ Voltar aos livros da foto" : "‹ Escolher outro arquivo"}
      </button>
      <p className="mt-2 truncate text-[13px] text-cinza">
        {origem} · {arquivo}
      </p>
      <h1 className="mt-1 font-revista text-[32px] leading-none text-ameixa tabular-nums">
        {unicos.length} {unicos.length === 1 ? "livro" : "livros"}
      </h1>
      <p className="mt-1.5 text-[14px] text-cinza">
        Escolha o que entra na sua estante{comNota ? `. ${comNota} têm nota` : ""}.
      </p>

      <ul className="mt-5 space-y-2">
        {ESTANTES.map((e) =>
          porEstante[e.id] ? (
            <li key={e.id}>
              <label className={`flex min-h-14 cursor-pointer items-center gap-3 px-4 ${cartao}`}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-ameixa">{e.nome}</span>
                  <span className="block text-[13px] text-cinza tabular-nums">{porEstante[e.id]}</span>
                </span>
                <input type="checkbox" checked={incluir[e.id]} onChange={(ev) => setIncluir({ ...incluir, [e.id]: ev.target.checked })} className="peer sr-only" />
                <span aria-hidden className="relative h-7 w-12 flex-none rounded-full bg-bege transition-colors peer-checked:bg-bordo peer-focus-visible:ring-2 peer-focus-visible:ring-bordo peer-focus-visible:ring-offset-2 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-creme after:transition-transform peer-checked:after:translate-x-5" />
              </label>
            </li>
          ) : null,
        )}
      </ul>

      {repetidos ? (
        <fieldset className="mt-6">
          <legend className="text-[14px] font-semibold text-ameixa">
            {repetidos} {repetidos === 1 ? "livro já está" : "livros já estão"} na sua estante
          </legend>
          <div role="radiogroup" className="mt-2 grid grid-cols-2 gap-1 rounded-[12px] bg-papel p-1">
            {(
              [
                ["manter", "Manter os meus"],
                ["atualizar", "Atualizar com o arquivo"],
              ] as const
            ).map(([id, nome]) => (
              <button key={id} type="button" role="radio" aria-checked={duplicados === id} onClick={() => setDuplicados(id)} className={`min-h-11 rounded-[9px] px-2 text-[13px] ${duplicados === id ? "bg-creme-quente font-semibold text-bordo shadow-[0_0_0_1px_var(--color-linha)]" : "text-cinza"}`}>
                {nome}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[12px] text-cinza">{duplicados === "manter" ? "Nada muda nos livros que você já tem." : "Datas, notas e resenhas do arquivo completam esses livros."}</p>
        </fieldset>
      ) : null}

      {origem === "Planilha ou lista" ? <details className="mt-5 rounded-xl border border-linha p-3" open><summary className="cursor-pointer text-[14px] font-semibold text-bordo">conferir dados da planilha ({escolhidos.length})</summary><p className="mt-2 text-[12px] text-cinza">Confira título, datas e estrelas. Se houver algo errado, volte para corrigir o arquivo ou a lista.</p><div className="mt-2 max-h-64 overflow-y-auto divide-y divide-linha">{escolhidos.map((i,k)=><div key={k} className="py-2"><p className="text-[13px] font-semibold">{i.titulo}</p><p className="text-[11px] text-cinza">início: {i.iniciadoEm?.split("-").reverse().join("/")??"—"} · fim: {i.lidoEm?.split("-").reverse().join("/")??"—"} · estrelas: {i.nota??"—"}</p></div>)}</div></details> : null}
      <button type="button" disabled={!escolhidos.length} onClick={() => { iniciar({ itens: escolhidos, arquivo, origem, duplicados }); if (origem === "Foto da estante") limparFoto(); }} className={`mt-7 ${botao}`}>
        Importar {escolhidos.length} {escolhidos.length === 1 ? "livro" : "livros"}
      </button>
      <p className="mt-2 text-[12px] text-cinza">A importação continua enquanto você usa o app. Se fechar, ela continua de onde parou quando você voltar.</p>
    </div>
  );
}

// ───────── 3 e 4. andamento, resultado e revisão ─────────

function Revisar({ x }: { x: ItemFila }) {
  const [termo, setTermo] = useState(x.item.titulo);
  const [opcoes, setOpcoes] = useState<LivroBusca[]>(x.opcoes ?? []);
  const [buscando, setBuscando] = useState(false);
  const [buscou, setBuscou] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [trocando, setTrocando] = useState(false);
  const [capa, setCapa] = useState<string>();
  // achado com certeza, só sem capa: escolher a capa já resolve
  const certo = x.semCapa ? x.opcoes?.[0] : undefined;
  const visiveis = certo && !buscou ? opcoes.filter((o) => o.capa) : opcoes;
  function usarCapa(nova: string) {
    if (certo) resolverItem(x.chave, certo, nova);
    else setCapa(nova);
  }
  async function buscar() {
    if (termo.trim().length < 2) return;
    setBuscando(true);
    setFalhou(false);
    setOpcoes((await buscaDoApp(termo.trim()).catch((e: unknown) => {
      if ((e as Error).message === CATALOGO_INDISPONIVEL) setFalhou(true);
      return [] as LivroBusca[];
    })).slice(0, 8));
    setBuscando(false);
    setBuscou(true);
  }
  const estante = { lido: "Lido", quero: "Quero ler", lendo: "Lendo", abandonado: "Abandonado", tenho: "Só tenho" }[estanteDe(x.item)];
  return (
    <li className={`p-4 ${cartao}`}>
      <div className="flex gap-3">
        {/* a capa da sugestão mais provável; sem nenhuma, uma capa com o título do arquivo */}
        <span className="w-[52px] flex-none">
          <CapaLivro titulo={x.item.titulo} capa={capa ?? opcoes[0]?.capa} cor={corDoLivro(normalizar(x.item.titulo))} className="w-full" />
        </span>
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold text-ameixa">{x.item.titulo}</span>
          <span className="block text-[13px] text-cinza">{[x.item.autor, estante].filter(Boolean).join(" · ")}</span>
          <span className="mt-1 block text-[12px] text-tinta-suave">
            {certo && !buscou ? (x.buscaIncompleta ? "Achamos o livro. A busca de capas não respondeu agora" : "Achamos o livro, mas não a capa") : x.estado === "nao-achado" && !buscou ? "Não encontrado no catálogo" : opcoes.length > 1 ? "Escolha a edição abaixo" : opcoes.length ? "Confirme se é este" : ""}
            {x.item.nota ? ` · nota ${String(x.item.nota).replace(".", ",")}` : ""}
            {x.item.iniciadoEm ? ` · começou em ${x.item.iniciadoEm.split("-").reverse().join("/")}` : ""}
            {x.item.lidoEm ? ` · lido em ${x.item.lidoEm.split("-").reverse().join("/")}` : ""}
          </span>
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setTrocando(true)} className={botaoLinha}>
          {capa ? "Trocar a capa" : "Enviar ou escolher capa"}
        </button>
        {certo && !capa ? (
          <button type="button" onClick={() => useImportacao.getState().buscarDeNovo([x.chave])} className={botaoLinha}>
            Procurar de novo
          </button>
        ) : null}
        {capa ? (
          <button type="button" onClick={() => resolverItem(x.chave, "como-esta", capa)} className={botaoLinha}>
            Adicionar com esta capa
          </button>
        ) : null}
      </div>
      {capa && visiveis.length ? <p className="mt-2 text-[13px] text-cinza">Toque na edição para adicionar com a sua capa.</p> : null}
      {trocando ? <TrocarCapa titulo={x.item.titulo} autor={x.item.autor ?? certo?.autor ?? ""} atual={capa} onFechar={() => setTrocando(false)} onEscolher={usarCapa} /> : null}
      {visiveis.length ? (
        <ul className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {visiveis.map((o) => (
            <li key={o.id} className="w-[84px] flex-none">
              <button type="button" onClick={() => resolverItem(x.chave, o, capa)} className="group block w-full text-left">
                <span className="block overflow-hidden rounded-[2px_5px_5px_2px] ring-bordo group-hover:ring-2 group-focus-visible:ring-2">
                  <CapaLivro titulo={o.titulo} capa={o.capa} cor={corDoLivro(o.id)} className="w-full [&>span:last-child]:hidden" />
                </span>
                <span className="mt-1 line-clamp-2 block text-[12px] leading-tight text-ameixa">{o.titulo}</span>
                <span className="line-clamp-1 block text-[11px] text-cinza">{o.autor}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {visiveis.length ? <p className="mt-3 text-[12.5px] font-semibold text-cinza">não é nenhuma dessas? busque pelo título, autor ou ISBN:</p> : null}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void buscar();
        }}
      >
        <input value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="título, autor ou ISBN" aria-label={`Buscar ${x.item.titulo}`} className="h-11 min-w-0 flex-1 rounded-[10px] border border-bege bg-creme px-3 text-[14px] text-ameixa outline-none focus:border-bordo" />
        <button type="submit" disabled={buscando} className={botaoLinha}>
          {buscando ? "Buscando…" : "Buscar"}
        </button>
      </form>
      {buscou && !opcoes.length ? <p className="mt-2 text-[13px] text-cinza">{falhou ? "O catálogo de livros não respondeu agora (às vezes ele chega no limite de buscas do dia). Tente de novo mais tarde: seu livro não sumiu." : "Nada encontrado. Tente outro título ou o nome da autoria."}</p> : null}
      <div className="mt-2 flex flex-wrap gap-x-4">
        <button type="button" onClick={() => resolverItem(x.chave, certo ?? "como-esta", capa)} className="min-h-10 text-[13px] font-semibold text-bordo hover:underline">
          {certo ? (capa ? "Adicionar o livro" : "Adicionar sem capa") : "Adicionar como está no arquivo"}
        </button>
        <button type="button" onClick={() => resolverItem(x.chave, "ignorar")} className="min-h-10 text-[13px] text-cinza hover:text-ameixa">
          Não importar
        </button>
      </div>
    </li>
  );
}

function Andamento() {
  const imp = useImportacao((s) => s.atual)!;
  const descartar = useImportacao((s) => s.descartar);
  const desfazer = useImportacao((s) => s.desfazer);
  const r = resumo(imp);
  const pendentes = imp.itens.filter((x) => x.estado === "revisar" || x.estado === "nao-achado");
  const naoAchados = pendentes.filter((x) => x.estado === "nao-achado");
  const buscarDeNovo = useImportacao((s) => s.buscarDeNovo);
  const interromper = useImportacao((s) => s.interromper);
  const retomar = useImportacao((s) => s.retomar);
  const porEstante = useMemo(() => {
    const c: Record<EstanteImport, number> = { lido: 0, quero: 0, lendo: 0, abandonado: 0, tenho: 0 };
    for (const x of imp.itens) if (x.estado === "importado") c[estanteDe(x.item)]++;
    return c;
  }, [imp.itens]);

  if (imp.situacao === "desfeita")
    return (
      <div>
        <Titulo nivel="tela">importação desfeita</Titulo>
        <p className="mt-1.5 text-[14px] text-cinza">Sua estante voltou a ser como era antes de importar {imp.arquivo ? `“${imp.arquivo}”` : "o arquivo"}.</p>
        <button type="button" onClick={descartar} className={`mt-6 ${botao}`}>
          Importar outro arquivo
        </button>
      </div>
    );

  const importando = imp.situacao === "importando";
  return (
    <div>
      {importando ? <p className="truncate text-[13px] text-cinza">{imp.origem} · {imp.arquivo}</p> : null}
      {importando ? (
        <>
          <Titulo nivel="tela" className="mt-1">importando seus livros</Titulo>
          <p className="mt-4 flex justify-between text-[14px] text-tinta-suave tabular-nums" aria-live="polite">
            <span>
              {r.feitos} de {r.total}
            </span>
            <span>{r.pct}%</span>
          </p>
          <span className="mt-2 block h-2 overflow-hidden rounded-full bg-papel" role="progressbar" aria-valuenow={r.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Andamento da importação">
            <span className="block h-full rounded-full bg-bordo transition-[width] duration-500" style={{ width: `${Math.max(2, r.pct)}%` }} />
          </span>
          <p className="mt-3 text-[13px] text-cinza">
            {r.importado} na estante{r.mantido ? ` · ${r.mantido} ${r.mantido === 1 ? "já estava" : "já estavam"} lá` : ""}
            {pendentes.length ? ` · ${pendentes.length} para revisar no fim` : ""}
          </p>
          <div className="mt-5 rounded-[16px] bg-descoberta-suave p-4 text-[14px] leading-snug text-ameixa">Pode sair desta tela. A importação continua enquanto o app estiver aberto, e uma faixa no topo mostra o andamento.</div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link href="/estantes" className={botaoLinha}>
              Ir para as estantes
            </Link>
            <button type="button" onClick={async () => { if (await confirmar("interromper a importação? o que já entrou fica na estante e você pode continuar depois.", { sim: "interromper" })) interromper(); }} className="min-h-11 px-3 text-[14px] font-semibold text-bordo hover:underline">
              Interromper importação
            </button>
          </div>
        </>
      ) : (
        <Concluida imp={imp} r={r} porEstante={porEstante} revisar={pendentes.length - naoAchados.length} naoAchados={naoAchados.length}
          faltam={imp.interrompida ? r.fila : 0}
          retomar={retomar}
          procurarDeNovo={() => buscarDeNovo(naoAchados.map((x) => x.chave))}
          desfazer={imp.antes.length ? async () => { if (await confirmar(`desfazer a importação? ${imp.antes.length} ${imp.antes.length === 1 ? "livro volta" : "livros voltam"} a ser como eram antes.`, { sim: "desfazer importação", perigo: true })) desfazer(); } : undefined} />
      )}

      {pendentes.length && !importando ? (
        <section aria-labelledby="t-revisar" className="mt-8">
          <h2 id="t-revisar" className="text-[17px] font-semibold text-ameixa">
            {pendentes.length} {pendentes.length === 1 ? "precisa" : "precisam"} de você
          </h2>
          <p className="mt-0.5 text-[13px] text-cinza">Faltou confirmar a edição, achar o livro ou a capa.</p>
          <ul className="mt-3 space-y-3">
            {pendentes.map((x) => (
              <Revisar key={x.chave} x={x} />
            ))}
          </ul>
        </section>
      ) : null}

      {!importando ? (
        <button type="button" onClick={descartar} className="mt-8 min-h-11 text-[13px] font-semibold text-bordo hover:underline">
          {pendentes.length ? "Terminar depois e importar outro arquivo" : "Importar outro arquivo"}
        </button>
      ) : null}
    </div>
  );
}


/** cores de cada estante no anel do fim da importação */
const COR_ESTANTE: Record<EstanteImport, string> = { lido: "#711427", quero: "#ECAABB", lendo: "#8297D1", abandonado: "#C17F41", tenho: "#8A5A3C" };

/** o fim da importação: um anel com o que entrou em cada estante e fitas com o que ainda falta */
function Concluida({ imp, r, porEstante, revisar, naoAchados, faltam, retomar, procurarDeNovo, desfazer }: {
  imp: { origem: string; arquivo?: string };
  r: ReturnType<typeof resumo>;
  porEstante: Record<EstanteImport, number>;
  revisar: number;
  naoAchados: number;
  faltam: number;
  retomar: () => void;
  procurarDeNovo: () => void;
  desfazer?: () => void;
}) {
  const fatias = [...ESTANTES.filter((e) => porEstante[e.id]).map((e) => ({ id: e.id as string, nome: CONTAGEM[e.id][porEstante[e.id] === 1 ? 0 : 1], n: porEstante[e.id], cor: COR_ESTANTE[e.id] })),
    ...(r.mantido ? [{ id: "mantido", nome: r.mantido === 1 ? "já estava" : "já estavam", n: r.mantido, cor: "#C7B8AA" }] : [])];
  const total = fatias.reduce((t, f) => t + f.n, 0);
  let acc = 0;
  const anel = total
    ? `conic-gradient(${fatias.map((f) => { const de = (acc / total) * 100; acc += f.n; return `${f.cor} ${de}% ${(acc / total) * 100}%`; }).join(",")})`
    : "conic-gradient(var(--color-linha) 0 100%)";
  return (
    <div>
      <p className="truncate text-[13px] text-cinza">{imp.origem} · {imp.arquivo}</p>
      <h1 className="mt-1 text-[30px] leading-[1.05] text-ameixa" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>
        {faltam ? <>importação <i>interrompida</i></> : r.importado ? <>sua estante <i>chegou</i> ✦</> : <>importação <i>concluída</i></>}
      </h1>
      <div className="mt-4 flex items-center gap-4 rounded-[24px] border border-linha bg-creme-quente p-4">
        <div className="relative grid size-[118px] flex-none place-items-center rounded-full animate-[pop_.6s_ease-out_both]" style={{ background: anel }}>
          <span className="absolute inset-[14px] rounded-full bg-creme-quente" />
          <span className="relative text-center">
            <b className="block text-[32px] leading-none font-extrabold tracking-tight text-ameixa tabular-nums">{r.importado + r.mantido}</b>
            <small className="text-[11px] font-semibold text-cinza">{r.importado + r.mantido === 1 ? "livro" : "livros"}</small>
          </span>
        </div>
        <ul className="min-w-0 flex-1 text-[13px] text-ameixa">
          {fatias.length ? fatias.map((f) => (
            <li key={f.id} className={`flex items-center gap-2 border-b border-dotted border-linha py-1.5 last:border-0 ${f.id === "mantido" ? "text-cinza" : ""}`}>
              <i className="size-[9px] flex-none rounded-full" style={{ background: f.cor }} />
              <span className="truncate">{f.nome}</span>
              <b className="ml-auto text-[15px] font-extrabold tabular-nums">{f.n}</b>
            </li>
          )) : <li className="py-1.5 text-cinza">nenhum livro novo entrou desta vez.</li>}
        </ul>
      </div>
      {faltam ? (
        <div className="mt-2.5 flex items-center gap-3 rounded-[18px] border border-linha bg-creme-quente px-4 py-3 text-[13px] leading-snug text-ameixa">
          <i className="text-[22px] leading-none font-extrabold text-cinza not-italic tabular-nums">{faltam}</i>
          <span className="flex-1"><b>{faltam === 1 ? "livro ficou de fora." : "livros ficaram de fora."}</b></span>
          <button type="button" onClick={retomar} className="min-h-9 flex-none rounded-full border border-bordo px-3 text-[12px] font-bold whitespace-nowrap text-bordo">continuar importando</button>
        </div>
      ) : null}
      {revisar ? (
        <a href="#t-revisar" className="mt-2.5 flex items-center gap-3 rounded-[18px] bg-manteiga px-4 py-3 text-[13px] leading-snug text-[#711427]">
          <i className="text-[22px] leading-none font-extrabold not-italic tabular-nums">{revisar}</i>
          <span><b>{revisar === 1 ? "livro para revisar." : "livros para revisar."}</b> falta confirmar a edição ou a capa.</span>
        </a>
      ) : null}
      {naoAchados ? (
        <div className="mt-2 flex items-center gap-3 rounded-[18px] border border-linha bg-creme-quente px-4 py-3 text-[13px] leading-snug text-ameixa">
          <i className="text-[22px] leading-none font-extrabold text-cinza not-italic tabular-nums">{naoAchados}</i>
          <span className="flex-1"><b>{naoAchados === 1 ? "não achado." : "não achados."}</b> o catálogo pode ter falhado.</span>
          <button type="button" onClick={procurarDeNovo} className="min-h-9 flex-none rounded-full border border-bordo px-3 text-[12px] font-bold whitespace-nowrap text-bordo">procurar de novo</button>
        </div>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Link href="/estantes" className={botao}>ver minha estante →</Link>
        {desfazer ? <button type="button" onClick={desfazer} className="inline-flex h-11 items-center px-3 text-[14px] text-cinza hover:text-bordo">desfazer importação</button> : null}
      </div>
    </div>
  );
}

// ───────── tela ─────────

export default function ImportarPage() {
  const hidratado = useHidratado();
  const email = usePerfil((s) => s.email);
  const imp = useImportacao((s) => s.atual);
  const [lido, setLido] = useState<{ itens: ItemImport[]; arquivo: string; origem: string } | null>(null);
  const [daFoto, setDaFoto] = useState(false);
  const minha = !!imp && !!imp.dono && imp.dono === email;
  // vindo do cadastro: a importação segue em segundo plano, então dá para continuar
  const [doCadastro, setDoCadastro] = useState(false);
  useEffect(() => { setDoCadastro(new URLSearchParams(window.location.search).get("de") === "cadastro"); }, []);
  // quem pede para escanear não deve cair no resumo de uma importação já resolvida
  useEffect(() => {
    if (!hidratado || !minha || !new URLSearchParams(window.location.search).get("foto")) return;
    const { atual, descartar } = useImportacao.getState();
    if (atual?.situacao !== "importando" && !atual?.itens.some((x) => x.estado === "revisar" || x.estado === "nao-achado")) descartar();
  // só na chegada: não apaga o resumo da importação feita agora
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidratado]);

  return (
    <TelaApp aba="estantes">
      <div data-topo-proprio className="flex flex-1 flex-col px-5 pt-[calc(env(safe-area-inset-top,0px)+8px)] pb-10 lg:px-0 lg:pt-0">
        {doCadastro ? (
          <div className="flex items-center justify-between">
            <Link href="/criar-perfil/estante" className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo">‹ voltar</Link>
            <Link href="/criar-perfil/privacidade" className="flex min-h-11 items-center px-2 text-[13px] font-bold text-bordo">continuar o cadastro ›</Link>
          </div>
        ) : <Voltar padrao="/estantes" rotulo="estantes" className="-ml-2 flex min-h-11 items-center self-start px-2 text-[13px] font-semibold text-bordo" />}
        <div className="mt-3 max-w-[560px]">
          {!hidratado ? null : minha ? (
            <Andamento />
          ) : lido ? (
            <Resumo {...lido} voltar={() => setLido(null)} />
          ) : (
            <Escolher naFoto={daFoto} aoLer={(itens, arquivo, origem) => { setDaFoto(origem === "Foto da estante"); setLido({ itens, arquivo, origem }); }} />
          )}
        </div>
      </div>
    </TelaApp>
  );
}
