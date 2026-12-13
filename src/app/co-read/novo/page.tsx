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
  const [publica, setPublica] = useState(params.get("publica") === "1");
  const [limitePessoas, setLimitePessoas] = useState(6);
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
  const podeCriar = !!livro && !!inicio && (!comPrazo || (!!prazo && prazo >= inicio)) && (!publica || amigas.length + 1 <= limitePessoas);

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
        { prazo: comPrazo ? prazo || null : null, inicio, nome, estilo, sem_spoiler: semSpoiler, publica, limite_pessoas: limitePessoas },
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

  const rotulo = "mb-2 block text-[13px] font-semibold text-ameixa";
  const campo = "h-12 w-full rounded-xl border border-linha bg-creme px-4 text-[15px] outline-none focus:border-bordo";
  const chip = (on: boolean) =>
    `inline-flex h-10 flex-none items-center rounded-pill px-4 text-[13px] font-semibold ${on ? "bg-bordo text-creme" : "bg-creme-quente text-ameixa ring-1 ring-linha hover:ring-bordo"}`;
  const [passo, setPasso] = useState(1);
  const TOTAL = 3;
  const cor = ESTILOS[estilo];

  function escolher(l: { id: string; titulo: string; autor: string; capa?: string; paginas?: number }) {
    setLivro({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas });
    setPaginas("");
  }

  const botaoPasso = "h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-45";
  const Cabeca = ({ titulo, children }: { titulo: string; children?: React.ReactNode }) => (
    <header className="mb-5">
      <h1 className="font-revista text-[30px] leading-[1.05] text-ameixa">{titulo}</h1>
      {children ? <p className="mt-1.5 text-[14px] leading-relaxed text-tinta-suave">{children}</p> : null}
    </header>
  );

  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] lg:items-start lg:gap-12">
      <div className="min-w-0">
        <div role="img" aria-label={`Passo ${passo} de ${TOTAL}`} className="mb-6 flex gap-1.5">
          {Array.from({ length: TOTAL }, (_, i) => (
            <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < passo ? cor.destaque : "var(--color-linha)" }} />
          ))}
        </div>

        {passo === 1 ? (
          <section aria-labelledby="t-livro">
            <Cabeca titulo="qual livro vocês vão ler?">Escolha da sua estante ou busque pelo título.</Cabeca>
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {([["lendo", "lendo agora"], ["quero", "quero ler"], ["todos", "minha biblioteca"], ["buscar", "buscar"]] as const).map(([id, n]) => (
                <button key={id} type="button" aria-pressed={fonte === id} onClick={() => setFonte(id)} className={chip(fonte === id)}>
                  {n}
                </button>
              ))}
            </div>
            {fonte === "buscar" ? (
              <input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="título ou autoria" aria-label="buscar livro" className={`mt-4 ${campo}`} />
            ) : null}
            <ul className="mt-4 grid max-h-[360px] grid-cols-3 gap-x-3 gap-y-4 overflow-y-auto p-1 sm:grid-cols-4">
              {(fonte === "buscar" ? (busca.trim().length >= 2 ? resultados : []) : daBiblioteca).slice(0, 24).map((l) => {
                const on = livro?.id === l.id;
                const capa = (l as LivroBusca).capa ?? (l as { capa?: string }).capa;
                return (
                  <li key={l.id}>
                    <button type="button" aria-pressed={on} onClick={() => escolher({ id: l.id, titulo: l.titulo, autor: l.autor, capa, paginas: l.paginas })} className="block w-full text-left">
                      <CapaLivro titulo={l.titulo} capa={capa} cor={corDoLivro(l.id)} className={`w-full [&>span:last-child]:text-[9px] ${on ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`} />
                      <span className={`mt-1.5 line-clamp-2 block text-[12px] leading-tight ${on ? "font-bold text-bordo" : "font-semibold text-ameixa"}`}>{l.titulo}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {fonte === "buscar" && estado === "carregando" ? <p className="mt-3 text-sm text-cinza">procurando…</p> : null}
            {fonte === "buscar" && busca.trim().length < 2 ? <p className="mt-3 text-sm text-cinza">digite pelo menos duas letras.</p> : null}
            {fonte !== "buscar" && !daBiblioteca.length ? <p className="mt-3 text-sm text-cinza">nada por aqui ainda. tente buscar pelo título.</p> : null}
            {livro && !livro.paginas ? (
              <label className="mt-6 block max-w-[320px]">
                <span className={rotulo}>quantas páginas tem a edição de vocês?</span>
                <input inputMode="numeric" value={paginas} onChange={(e) => setPaginas(e.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="ex.: 320" className={campo} />
                <span className="mt-1 block text-[12px] text-cinza">é a referência do progresso de todo mundo. dá para preencher depois.</span>
              </label>
            ) : null}
            <button type="button" disabled={!livro} onClick={() => setPasso(2)} className={`${botaoPasso} mt-7`}>
              {livro ? "Continuar" : "Escolha um livro"}
            </button>
          </section>
        ) : null}

        {passo === 2 ? (
          <section aria-labelledby="t-companhia">
            <Cabeca titulo="quem lê com você?">Escolha como encontrar companhia para este livro.</Cabeca>
            <fieldset className="mb-5 space-y-2">
              <legend className={rotulo}>visibilidade</legend>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" aria-pressed={!publica} onClick={() => setPublica(false)} className={chip(!publica)}>privada</button>
                <button type="button" aria-pressed={publica} onClick={() => { setPublica(true); setSemSpoiler(true); }} className={chip(publica)}>pública</button>
              </div>
              <p className="text-[13px] text-tinta-suave">{publica ? "Outros leitores poderão encontrar este livro em Juntos e participar enquanto houver vagas." : "Apenas quem receber um convite ou o código poderá entrar."}</p>
              {publica ? <label className="block text-[13px] font-semibold text-ameixa">total de leitores, incluindo você
                <select value={limitePessoas} onChange={(e) => setLimitePessoas(Number(e.target.value))} className={`${campo} mt-1`}>
                  {Array.from({ length: 19 }, (_, i) => i + 2).map((v) => <option key={v} value={v}>{v} leitores</option>)}
                </select>
              </label> : null}
              {publica && amigas.length + 1 > limitePessoas ? <p role="alert" className="text-sm text-bordo">Aumente o limite ou desmarque alguns convites.</p> : null}
            </fieldset>
            <p className="mb-3 text-[13px] font-semibold text-ameixa">convidar quem você segue (opcional)</p>
            {(sigo.dados?.length ?? 0) > 8 ? (
              <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="procurar entre quem você segue" className={`mb-4 ${campo}`} />
            ) : null}
            {sigo.dados?.length ? (
              <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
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
                          className={`flex w-full flex-col items-center gap-2 rounded-2xl px-2 py-3.5 text-[13px] font-semibold ${on ? "bg-bordo text-creme" : "bg-creme-quente text-ameixa ring-1 ring-linha"}`}
                        >
                          <span className={`block rounded-full ring-2 ${on ? "ring-creme" : "ring-transparent"}`}><Avatar pessoa={p} tamanho={48} /></span>
                          <span className="max-w-full truncate">{nomeDe(p)}</span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            ) : (
              <p className="rounded-2xl bg-creme-quente p-4 text-sm text-tinta-suave">
                {sigo.carregando ? "procurando quem você segue…" : "Você ainda não segue ninguém. Sem problema: depois de criar, mande o link do convite."}
              </p>
            )}
            <button type="button" disabled={publica && amigas.length + 1 > limitePessoas} onClick={() => setPasso(3)} className={`${botaoPasso} mt-7`}>
              {publica ? "Continuar" : escolhidas.length ? `Continuar com ${escolhidas.length} ${escolhidas.length === 1 ? "pessoa" : "pessoas"}` : "Continuar sem convidar agora"}
            </button>
          </section>
        ) : null}

        {passo === 3 ? (
          <section aria-labelledby="t-combinados" className="space-y-6">
            <Cabeca titulo="como vai ser?">Ritmo, spoilers e a cara da leitura.</Cabeca>
            <label className="block max-w-[260px]">
              <span className={rotulo}>começa em</span>
              <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className={campo} />
            </label>
            <fieldset>
              <legend className={rotulo}>ritmo</legend>
              <div className="grid grid-cols-2 gap-2.5">
                {([[false, "ritmo livre", "cada um no seu tempo"], [true, "com prazo", "uma data para terminar"]] as const).map(([v, t, d]) => (
                  <button key={t} type="button" aria-pressed={comPrazo === v} onClick={() => setComPrazo(v)} className={`rounded-2xl p-3.5 text-left ${comPrazo === v ? "bg-bordo text-creme" : "bg-creme-quente text-ameixa ring-1 ring-linha"}`}>
                    <span className="block text-[15px] font-semibold">{t}</span>
                    <span className={`block text-[12px] ${comPrazo === v ? "text-creme/80" : "text-cinza"}`}>{d}</span>
                  </button>
                ))}
              </div>
              {comPrazo ? (
                <label className="mt-3 block max-w-[260px]">
                  <span className="sr-only">terminar até</span>
                  <input type="date" min={inicio} value={prazo} onChange={(e) => setPrazo(e.target.value)} className={campo} />
                  {prazo && prazo < inicio ? <span className="mt-1 block text-[12px] text-bordo">o prazo precisa ser depois do início.</span> : null}
                </label>
              ) : null}
            </fieldset>
            <button type="button" role="switch" aria-checked={semSpoiler} onClick={() => setSemSpoiler(!semSpoiler)} className="flex w-full items-center gap-3 rounded-2xl bg-creme-quente p-4 text-left ring-1 ring-linha">
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-ameixa">proteção contra spoilers</span>
                <span className="block text-[13px] text-tinta-suave">as mensagens abrem conforme cada pessoa avança</span>
              </span>
              <span aria-hidden className={`relative h-7 w-12 flex-none rounded-full transition-colors ${semSpoiler ? "bg-bordo" : "bg-linha"}`}>
                <span className={`absolute top-1 size-5 rounded-full bg-creme transition-[left] ${semSpoiler ? "left-6" : "left-1"}`} />
              </span>
            </button>
            <details className="rounded-2xl bg-creme-quente px-4 py-3 ring-1 ring-linha">
              <summary className="min-h-8 cursor-pointer text-[14px] font-semibold text-ameixa">personalizar cores e nome</summary>
              <div className="mt-4 space-y-5">
                <fieldset>
                  <legend className={rotulo}>cores</legend>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(Object.keys(ESTILOS) as Estilo[]).map((k) => {
                      const e = ESTILOS[k];
                      const on = estilo === k;
                      return (
                        <button key={k} type="button" aria-pressed={on} onClick={() => setEstilo(k)} className={`flex items-center gap-2.5 rounded-xl py-2 pr-3 pl-2 text-[13px] ${on ? "bg-creme text-bordo ring-2 ring-bordo" : "bg-creme text-ameixa ring-1 ring-linha"}`}>
                          <span className="flex size-8 items-center justify-center rounded-[6px]" style={{ background: e.fundo }}>
                            <Marcadores tamanho={30} cores={[e.tinta, e.destaque]} linha={false} />
                          </span>
                          {e.nome}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <label className="block">
                  <span className={rotulo}>nome da leitura (opcional)</span>
                  <input value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} placeholder="ex.: leitura de verão" className={campo} />
                </label>
                <p className="flex flex-wrap items-center gap-3 text-[13px] text-tinta-suave">
                  {["você", ...escolhidas.map((p) => nomeDe(p))].slice(0, 8).map((n, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5">
                      <MarcadorLeitora cor={CORES_LEITORAS[i % CORES_LEITORAS.length]} tamanho={16} />
                      {n}
                    </span>
                  ))}
                </p>
              </div>
            </details>
            {livro ? (
              <div className="lg:hidden">
                <p className="mb-2 text-[13px] font-semibold text-cinza">como o convite vai ficar</p>
                <CartaoConvite l={previa} deQuem={{ id: eu ?? "", nome: nomeMeu || "Você", usuario: null, foto: null }} compacto />
              </div>
            ) : null}
            {erro ? <p role="alert" className="text-sm text-bordo">{erro}</p> : null}
            <button type="button" disabled={!podeCriar || enviando} onClick={criar} className={botaoPasso}>
              {enviando ? "Criando…" : publica ? "Publicar leitura" : "Criar leitura compartilhada"}
            </button>
          </section>
        ) : null}
      </div>
      <aside className="hidden min-w-0 lg:sticky lg:top-[calc(var(--topo)+24px)] lg:block">
        <p className="mb-3 text-xs font-semibold text-cinza">Prévia do convite</p>
        {livro ? <CartaoConvite l={previa} deQuem={{ id: eu ?? "", nome: nomeMeu || "Você", usuario: null, foto: null }} compacto /> : <p className="rounded-2xl bg-creme-quente p-5 text-sm text-cinza">Escolha um livro para ver o convite.</p>}
      </aside>
    </div>
  );
}

export default function NovoCoreadPage() {
  return (
    <AppShell aba="clubes">
      <div className="flex flex-1 flex-col px-5 pt-2 pb-10 lg:bg-jornal lg:px-12 lg:pt-8">
        <div className="mx-auto w-full max-w-[560px] lg:max-w-[1080px]">
          <Voltar padrao="/co-read" rotulo="ler junto" className="mb-3 -ml-2 flex min-h-11 w-fit items-center px-2 text-[13px] font-semibold text-bordo" />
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
