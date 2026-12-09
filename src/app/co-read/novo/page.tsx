"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { ComConta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { Voltar } from "@/components/Voltar";
import { CartaoConvite, botaoPrincipal, botaoSecundario, botaoTexto } from "@/components/coread/Convite";
import { COR, ESTILOS, MarcadorLeitora, Marcadores, Wordmark, CORES_LEITORAS, type Estilo } from "@/components/coread/Marca";
import type { Coread } from "@/components/coread/calculos";
import { useBuscaLivros, type LivroBusca } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { criarLeituraJunta, type LivroJunto } from "@/lib/lerjunto";
import { usePerfil } from "@/lib/perfil-store";
import { idsQueSigo, nomeDe, pessoasPorId, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";

const hoje = () => new Date().toLocaleDateString("sv-SE");

/** criar um co-read em poucas etapas: livro, companhia, combinados, cores e revisão */
function Criador() {
  const router = useRouter();
  const params = useSearchParams();
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const nomeMeu = usePerfil((s) => s.nome);


  // 1 · livro
  const inicial = livros.find((l) => l.id === params.get("livro"));
  const [livro, setLivro] = useState<LivroJunto | null>(
    inicial ? { id: inicial.id, titulo: inicial.titulo, autor: inicial.autor, capa: inicial.capa, paginas: inicial.paginas } : null,
  );
  const [fonte, setFonte] = useState<"lendo" | "quero" | "todos" | "buscar">(livros.some((l) => l.status === "lendo") ? "lendo" : "quero");
  const [busca, setBusca] = useState("");
  const { estado, resultados } = useBuscaLivros(fonte === "buscar" ? busca : "", { sugerir: false });
  const daBiblioteca = useMemo(
    () =>
      livros.filter((l) =>
        fonte === "lendo" ? l.status === "lendo" || l.status === "pausado" : fonte === "quero" ? l.status === "quero" : fonte === "todos",
      ),
    [livros, fonte],
  );
  const [paginas, setPaginas] = useState("");

  // 2 · companhia
  const sigo = useConsulta(async () => {
    const ids = [...(await idsQueSigo())];
    const pessoas = await pessoasPorId(ids);
    return ids.map((id) => pessoas.get(id)).filter((p): p is PessoaResumo => !!p);
  }, []);
  const [amigas, setAmigas] = useState<string[]>([]);
  const [filtro, setFiltro] = useState("");

  // 3 · combinados
  const [inicio, setInicio] = useState(hoje());
  const [comPrazo, setComPrazo] = useState(false);
  const [prazo, setPrazo] = useState("");
  const [semSpoiler, setSemSpoiler] = useState(true);

  // 4 · personalizar
  const [estilo, setEstilo] = useState<Estilo>("rosa");
  const [nome, setNome] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const totalPaginas = livro?.paginas ?? (Number(paginas) > 0 ? Math.round(Number(paginas)) : undefined);
  const podeCriar = !!livro && !!inicio && (!comPrazo || (!!prazo && prazo >= inicio));

  const escolhidas = (sigo.dados ?? []).filter((p) => amigas.includes(p.id));
  const previa: Coread = {
    id: "previa",
    livro: livro ? { ...livro, paginas: totalPaginas } : { id: "x", titulo: "", autor: "" },
    prazo: comPrazo ? prazo || null : null,
    inicio,
    nome: nome.trim() || null,
    estilo,
    codigo: null,
    criado_por: eu ?? "",
    criado_em: new Date().toISOString(),
    pessoas: [],
  };

  async function criar() {
    if (!livro || !podeCriar || enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      const id = await criarLeituraJunta(
        { ...livro, paginas: totalPaginas },
        { prazo: comPrazo ? prazo || null : null, inicio, nome, estilo, sem_spoiler: semSpoiler },
        amigas,
      );
      router.push(`/co-read/${id}?criada=1`);
    } catch (x) {
      const e = x as { code?: string };
      setErro(
        e?.code === "42P01" || e?.code === "PGRST205"
          ? "o banco ainda não tem a leitura compartilhada: rode o arquivo supabase/atualizacao-2026-11-coread.sql no SQL Editor do Supabase."
          : "não deu para começar agora. tente de novo.",
      );
      setEnviando(false);
    }
  }

  const rotulo = "mb-2 block text-xs font-semibold text-ameixa";
  const chip = (on: boolean) =>
    `inline-flex h-10 flex-none items-center rounded-pill border px-4 text-[13px] font-semibold ${on ? "border-bordo bg-bordo text-creme" : "border-linha text-ameixa hover:border-bordo"}`;

  function escolher(l: { id: string; titulo: string; autor: string; capa?: string; paginas?: number }) {
    setLivro({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas });
    setPaginas("");
  }

  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] lg:items-start lg:gap-12">
      <div className="min-w-0 space-y-7">
        <section aria-labelledby="t-livro">
          <h2 id="t-livro" className="font-revista text-[21px] leading-tight text-bordo">
            Escolha o livro
          </h2>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {(
              [
                ["lendo", "lendo agora"],
                ["quero", "quero ler"],
                ["todos", "minha biblioteca"],
                ["buscar", "buscar"],
              ] as const
            ).map(([id, n]) => (
              <button key={id} type="button" aria-pressed={fonte === id} onClick={() => setFonte(id)} className={chip(fonte === id)}>
                {n}
              </button>
            ))}
          </div>
          {fonte === "buscar" ? (
            <input
              autoFocus
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="título ou autoria"
              aria-label="buscar livro"
              className="mt-4 h-12 w-full rounded-[4px] border border-linha bg-transparent px-4 text-[15px] outline-none focus:border-bordo"
            />
          ) : null}
          <ul className="mt-4 grid max-h-[330px] grid-cols-4 gap-3 overflow-y-auto pr-1 sm:grid-cols-5">
            {(fonte === "buscar" ? (busca.trim().length >= 2 ? resultados : []) : daBiblioteca).slice(0, 24).map((l) => {
              const on = livro?.id === l.id;
              const capa = (l as LivroBusca).capa ?? (l as { capa?: string }).capa;
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => escolher({ id: l.id, titulo: l.titulo, autor: l.autor, capa, paginas: l.paginas })}
                    className="block w-full text-left"
                  >
                    <CapaLivro
                      titulo={l.titulo}
                      capa={capa}
                      cor={corDoLivro(l.id)}
                      className={`w-full [&>span:last-child]:text-[9px] ${on ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`}
                    />
                    <span className="mt-1.5 line-clamp-2 block text-[12px] leading-tight font-semibold text-ameixa">{l.titulo}</span>
                    <span className="block truncate text-[11px] text-cinza">{l.autor}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {fonte === "buscar" && estado === "carregando" ? <p className="mt-3 font-accent text-sm text-cinza italic">procurando…</p> : null}
          {fonte !== "buscar" && !daBiblioteca.length ? (
            <p className="mt-3 font-accent text-sm text-cinza italic">nada por aqui ainda. tente buscar pelo título.</p>
          ) : null}
          {livro && !livro.paginas ? (
            <label className="mt-6 block max-w-[300px]">
              <span className={rotulo}>quantas páginas tem a edição que vocês vão usar?</span>
              <input
                inputMode="numeric"
                value={paginas}
                onChange={(e) => setPaginas(e.target.value.replace(/\D/g, "").slice(0, 5))}
                placeholder="ex.: 320"
                className="h-12 w-full rounded-[4px] border border-linha bg-transparent px-4 text-[15px] outline-none focus:border-bordo"
              />
              <span className="mt-1 block text-[12px] text-cinza">é a referência do progresso de todo mundo. dá para preencher depois.</span>
            </label>
          ) : null}
        </section>
        <section aria-labelledby="t-companhia" className="border-t border-linha pt-6">
          <h2 id="t-companhia" className="font-revista text-[21px] leading-tight text-bordo">
            Quem vai ler com você?
          </h2>
          <p className="mt-1 text-[14px] text-tinta-suave">
            Selecione pessoas que você segue ou compartilhe o link depois de criar.
          </p>
          {escolhidas.length ? (
            <p className="mt-4 flex items-center gap-1.5 text-[13px] text-ameixa">
              {escolhidas.slice(0, 8).map((p) => (
                <Avatar key={p.id} pessoa={p} tamanho={26} />
              ))}
              <span className="ml-1">
                {escolhidas.length} {escolhidas.length === 1 ? "pessoa convidada" : "pessoas convidadas"}
              </span>
            </p>
          ) : null}
          {(sigo.dados?.length ?? 0) > 8 ? (
            <input
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="procurar entre quem você segue"
              className="mt-4 h-11 w-full max-w-[360px] rounded-[4px] border border-linha bg-transparent px-4 text-[14px] outline-none focus:border-bordo"
            />
          ) : null}
          {sigo.dados?.length ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {sigo.dados
                .filter((p) => !filtro || nomeDe(p).toLowerCase().includes(filtro.toLowerCase()))
                .map((p) => {
                  const on = amigas.includes(p.id);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => setAmigas((a) => (on ? a.filter((x) => x !== p.id) : [...a, p.id]))}
                        className={`flex h-11 items-center gap-2 rounded-pill border py-1 pr-4 pl-1 text-[13px] font-semibold ${on ? "border-bordo bg-bordo text-creme" : "border-linha text-ameixa hover:border-bordo"}`}
                      >
                        <Avatar pessoa={p} tamanho={32} />
                        {nomeDe(p)}
                      </button>
                    </li>
                  );
                })}
            </ul>
          ) : (
            <p className="mt-4 font-accent text-sm text-cinza italic">
              {sigo.carregando ? "procurando quem você segue…" : "você ainda não segue ninguém. sem problema: depois de começar, mande o link do convite."}
            </p>
          )}
        </section>
        <section aria-labelledby="t-combinados" className="space-y-4 border-t border-linha pt-6">
          <div>
            <h2 id="t-combinados" className="font-revista text-[21px] leading-tight text-bordo">
              Combinados
            </h2>
            <p className="mt-1 text-[14px] text-tinta-suave">Defina o ritmo e a proteção contra spoilers.</p>
          </div>
          <label className="block max-w-[260px]">
            <span className={rotulo}>começa em</span>
            <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className="h-12 w-full rounded-[4px] border border-linha bg-transparent px-4 text-[15px] outline-none focus:border-bordo" />
          </label>
          <fieldset>
            <legend className={rotulo}>ritmo</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={!comPrazo} onClick={() => setComPrazo(false)} className={chip(!comPrazo)}>
                ritmo livre
              </button>
              <button type="button" aria-pressed={comPrazo} onClick={() => setComPrazo(true)} className={chip(comPrazo)}>
                com prazo
              </button>
            </div>
            {comPrazo ? (
              <label className="mt-3 block max-w-[260px]">
                <span className="sr-only">terminar até</span>
                <input
                  type="date"
                  min={inicio}
                  value={prazo}
                  onChange={(e) => setPrazo(e.target.value)}
                  className="h-12 w-full rounded-[4px] border border-linha bg-transparent px-4 text-[15px] outline-none focus:border-bordo"
                />
                {prazo && prazo < inicio ? <span className="mt-1 block text-[12px] text-bordo">o prazo precisa ser depois do início.</span> : null}
              </label>
            ) : null}
          </fieldset>
          <label className="flex max-w-[520px] items-start gap-3">
            <input type="checkbox" checked={semSpoiler} onChange={(e) => setSemSpoiler(e.target.checked)} className="mt-1 size-4 accent-bordo" />
            <span>
              <span className="block text-[14px] font-semibold text-ameixa">Proteção contra spoilers</span>
              <span className="block text-[13px] text-tinta-suave">
                As mensagens são liberadas conforme cada pessoa avança.
              </span>
            </span>
          </label>
        </section>
        <details className="rounded-xl border border-linha px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-ameixa">Personalizar leitura</summary>
          <section className="mt-4 space-y-4">
          <h2 id="t-personalizar" className="font-revista text-[21px] leading-tight text-bordo">
            Cores e nome
          </h2>
          <fieldset>
            <legend className={rotulo}>cores</legend>
            <div className="flex flex-wrap gap-3">
              {(Object.keys(ESTILOS) as Estilo[]).map((k) => {
                const e = ESTILOS[k];
                const on = estilo === k;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setEstilo(k)}
                    className={`flex items-center gap-2.5 rounded-[4px] border py-2 pr-3.5 pl-2 text-[13px] ${on ? "border-bordo text-bordo" : "border-linha text-ameixa"}`}
                  >
                    <span className="flex size-8 items-center justify-center rounded-[3px]" style={{ background: e.fundo }}>
                      <Marcadores tamanho={30} cores={[e.tinta, e.destaque]} linha={false} />
                    </span>
                    {e.nome}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="block max-w-[420px]">
            <span className={rotulo}>nome da leitura (opcional)</span>
            <input
              value={nome}
              maxLength={60}
              onChange={(e) => setNome(e.target.value)}
              placeholder="ex.: leitura de verão"
              className="h-12 w-full rounded-[4px] border border-linha bg-transparent px-4 text-[15px] outline-none focus:border-bordo"
            />
          </label>
          <div>
            <span className={rotulo}>marcadores</span>
            <p className="flex flex-wrap items-center gap-3 text-[13px] text-tinta-suave">
              {["você", ...escolhidas.map((p) => nomeDe(p))].slice(0, 8).map((n, i) => (
                <span key={i} className="inline-flex items-center gap-1.5">
                  <MarcadorLeitora cor={CORES_LEITORAS[i % CORES_LEITORAS.length]} tamanho={16} />
                  {n}
                </span>
              ))}
            </p>
            <p className="mt-1 text-[12px] text-cinza">cada pessoa ganha uma cor de marcador pela ordem em que entra.</p>
          </div>
          </section>
        </details>
        {erro ? <p role="alert" className="text-sm text-bordo">{erro}</p> : null}
        <div className="flex justify-end border-t border-linha pt-4">
          <button type="button" disabled={!podeCriar || enviando} onClick={criar} className="flex h-11 w-full items-center justify-center rounded-full bg-bordo px-5 text-sm font-semibold text-creme disabled:opacity-45 sm:w-auto">
            {enviando ? "Criando…" : "Criar leitura compartilhada"}
          </button>
        </div>
      </div>
      <aside className="hidden min-w-0 lg:sticky lg:top-[calc(var(--topo)+24px)] lg:block">
        <p className="mb-3 text-xs font-semibold text-cinza">Prévia do convite</p>
        {livro ? <CartaoConvite l={previa} deQuem={{id:eu??"",nome:nomeMeu||"Você",usuario:null,foto:null}} compacto/> : <p className="rounded-xl border border-linha p-5 text-sm text-cinza">Escolha um livro para visualizar o convite.</p>}
        {escolhidas.length ? <p className="mt-3 text-xs text-cinza">{escolhidas.length} {escolhidas.length===1?"pessoa selecionada":"pessoas selecionadas"}</p>:null}
      </aside>
    </div>
  );
}

export default function NovoCoreadPage() {
  return (
    <AppShell aba="clubes">
      <div className="flex flex-1 flex-col px-5 pt-2 pb-10 lg:bg-jornal lg:px-12 lg:pt-8">
        <div className="mx-auto w-full max-w-[1080px]">
          <Voltar padrao="/co-read" rotulo="leituras compartilhadas" className="-ml-2 flex min-h-11 w-fit items-center px-2 text-[13px] font-semibold text-bordo" />
          <header className="mt-1 mb-6"><h1 className="font-revista text-[28px] leading-tight text-bordo">Ler junto</h1><p className="mt-1 text-sm text-cinza">Nova leitura compartilhada</p></header>
          <ComConta>
            <Suspense fallback={null}>
              <Criador />
            </Suspense>
          </ComConta>
        </div>
      </div>
    </AppShell>
  );
}
