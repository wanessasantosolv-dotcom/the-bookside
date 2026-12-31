"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { ComConta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { Alternar } from "@/components/ui/Alternar";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { TelaCheia, useFundoDaCapa } from "@/components/ui/TelaCheia";
import { Titulo } from "@/components/ui/Titulo";
import { CLASSE_VOLTAR, SetaVoltar, Voltar } from "@/components/Voltar";
import { useBuscaLivros } from "@/lib/catalogo";
import { criarLeituraJunta, type LivroJunto } from "@/lib/lerjunto";
import { tirarDoCaminho } from "@/lib/navegacao";
import { usePerfil } from "@/lib/perfil-store";
import { idsQueSigo, nomeDe, pessoasPorId, useConsulta, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

const hoje = () => new Date().toLocaleDateString("sv-SE");
const daqui = (dia: string, n: number) => { const d = new Date(`${dia}T12:00:00`); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };

/** começar uma leitura junto em três passos: o livro, quem vai e os combinados */
function Criador() {
  const router = useRouter();
  const params = useSearchParams();
  const livros = usePerfil((s) => s.livros);


  // 1 · livro
  const inicial = livros.find((l) => l.id === params.get("livro"));
  const [livro, setLivro] = useState<LivroJunto | null>(
    inicial ? { id: inicial.id, titulo: inicial.titulo, autor: inicial.autor, capa: inicial.capa, paginas: inicial.paginas } : null,
  );
  const [busca, setBusca] = useState("");
  const procurando = busca.trim().length >= 2;
  const { estado, resultados } = useBuscaLivros(procurando ? busca : "", { sugerir: false });
  // primeiro o que está em andamento, depois o que quer ler, e o resto da estante
  const daEstante = useMemo(() => {
    const vez = (l: { status?: string }) => ["lendo", "pausado", "quero", "tenho"].indexOf(l.status ?? "lendo");
    const peso = (l: { status?: string }) => (vez(l) < 0 ? 9 : vez(l));
    return livros.filter((l) => l.titulo && !l.oculto).sort((x, y) => peso(x) - peso(y));
  }, [livros]);
  const [quantos, setQuantos] = useState(12);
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
  const estilo = "rosa" as const;
  const [nome, setNome] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const totalPaginas = livro?.paginas ?? (Number(paginas) > 0 ? Math.round(Number(paginas)) : undefined);
  const podeCriar = !!livro && !!inicio && (!comPrazo || (!!prazo && prazo >= inicio)) && (!publica || amigas.length + 1 <= limitePessoas);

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
      // o formulário já usado sai do caminho: o voltar da leitura não cai nele
      tirarDoCaminho(location.pathname + location.search);
      router.replace(`/co-read/${id}?criada=1`);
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

  const fundo = useFundoDaCapa(livro?.capa);
  const [passo, setPasso] = useState(0);
  function escolher(l: { id: string; titulo: string; autor: string; capa?: string; paginas?: number }) {
    setLivro({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas });
    setPaginas("");
  }
  const seguidos = sigo.dados ?? [];
  const convidados = amigas.length;
  const dias = comPrazo && prazo && prazo >= inicio ? Math.round((Date.parse(prazo) - Date.parse(inicio)) / 864e5) + 1 : 0;
  const porDia = dias && totalPaginas ? Math.ceil(totalPaginas / dias) : 0;
  const lotada = publica && convidados + 1 > limitePessoas;
  const titulo = (antes: string, destaque: string) => <h1 className="text-[29px] leading-tight font-semibold tracking-[-.03em]">{antes} <em className="font-accent font-normal">{destaque}</em></h1>;
  const cartao = "rounded-[26px] bg-(--bloco) p-4";
  const campo = "h-12 w-full rounded-2xl bg-papel/80 px-4 text-[16px] text-texto-post outline-none placeholder:text-cinza focus:outline-2 focus:outline-bordo";
  const topo = (
    <header>
      <div role="img" aria-label={`passo ${passo + 1} de 3`} className="flex gap-1.5 pt-2">{[0, 1, 2].map((i) => <i key={i} className={`h-[3px] flex-1 rounded-full transition-colors ${i <= passo ? "bg-bordo" : "bg-ameixa/15"}`} />)}</div>
      <div className="flex min-h-12 items-center">
        {passo ? <button type="button" aria-label="voltar" onClick={() => setPasso(passo - 1)} className={CLASSE_VOLTAR}><SetaVoltar /></button> : <Voltar padrao="/juntos?ver=leituras" rotulo="juntos" />}
      </div>
    </header>
  );
  const botao = "flex min-h-[54px] w-full items-center justify-center rounded-full bg-bordo px-5 text-[16px] font-semibold text-creme disabled:opacity-45";
  const rodape = passo === 0
    ? <button type="button" disabled={!livro} onClick={() => setPasso(1)} className={botao}><span className="truncate">{livro ? `continuar com ${tituloLimpo(livro.titulo)}` : "escolha um livro"}</span></button>
    : passo === 1
      ? <button type="button" disabled={lotada} onClick={() => setPasso(2)} className={botao}>{convidados ? `convidar ${convidados} ${convidados === 1 ? "pessoa" : "pessoas"}` : publica ? "continuar" : "continuar sem convidar agora"}</button>
      : <>{erro ? <p role="alert" className="mb-3 text-center text-[14px] text-erro">{erro}</p> : null}<button type="button" disabled={!podeCriar || enviando} onClick={criar} className={botao}>{enviando ? "começando…" : "começar a leitura"}</button></>;

  return (
    <TelaCheia chave={passo} fundo={passo && livro ? fundo.css : undefined} topo={topo} rodape={rodape}>
      {passo === 0 ? (
        <section aria-label="o livro">
          {titulo("o que vocês", "vão ler?")}
          <label className="mt-5 flex h-[52px] items-center gap-3 rounded-full bg-papel px-5 focus-within:outline-2 focus-within:outline-bordo">
            <svg aria-hidden className="size-5 flex-none text-cinza" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" /></svg>
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="título ou autoria" aria-label="procurar um livro" className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-texto-post !outline-none placeholder:text-cinza" />
          </label>
          <Titulo className="mt-6 mb-3">{procurando ? "resultados" : "da sua estante"}</Titulo>
          {procurando && estado === "carregando" && !resultados.length ? <Carregamento texto="buscando livros…" /> : null}
          <ul className="grid grid-cols-3 gap-x-3 gap-y-4 px-1 sm:grid-cols-4">
            {(procurando ? resultados.slice(0, 18) : daEstante.slice(0, quantos)).map((l) => {
              const on = livro?.id === l.id;
              return (
                <li key={l.id} className="min-w-0">
                  <button type="button" aria-pressed={on} aria-label={tituloLimpo(l.titulo)} onClick={() => escolher({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas })} className={`block w-full rounded-lg transition-transform active:scale-[.97] motion-reduce:transition-none ${on ? "outline-3 outline-offset-3 outline-bordo" : ""}`}>
                    <CapaAuto livro={l} className="w-full !rounded-lg [&>span:last-child]:text-[11px]" />
                  </button>
                </li>
              );
            })}
          </ul>
          {procurando && estado !== "carregando" && !resultados.length ? <p className="text-[15px] text-cinza">nenhum livro com esse nome.</p> : null}
          {!procurando && !daEstante.length ? <p className="text-[15px] text-cinza">sua estante ainda está vazia. procure pelo título.</p> : null}
          {!procurando && daEstante.length > quantos ? <button type="button" onClick={() => setQuantos((n) => n + 12)} className="mx-auto mt-4 block min-h-11 px-4 text-[13px] font-semibold text-cinza">mostrar mais</button> : null}
        </section>
      ) : passo === 1 && livro ? (
        <section aria-label="quem vai com você" className="text-center">
          {titulo("quem vai", "com você?")}
          <CapaAuto livro={livro} className="mx-auto mt-4 w-[104px] !rounded-lg shadow-[0_18px_30px_-16px_rgba(30,5,10,.6)]" />
          <div className={`${cartao} mt-5`}>
            {seguidos.length > 8 ? <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="procurar entre quem você segue" aria-label="procurar entre quem você segue" className={`${campo} mb-4`} /> : null}
            {sigo.carregando && !sigo.dados ? <Carregamento texto="buscando pessoas…" /> : seguidos.length ? (
              <ul className="grid max-h-[264px] grid-cols-4 gap-x-1 gap-y-4 overflow-y-auto p-1 [scrollbar-width:none]">
                {seguidos.filter((x) => !filtro || nomeDe(x).toLowerCase().includes(filtro.toLowerCase())).map((x) => {
                  const on = amigas.includes(x.id);
                  return (
                    <li key={x.id} className="min-w-0">
                      <button type="button" aria-pressed={on} onClick={() => setAmigas((v) => (on ? v.filter((y) => y !== x.id) : [...v, x.id]))} className="flex w-full flex-col items-center gap-2 text-[12px] font-semibold text-texto-post">
                        <span className={`relative rounded-full transition-shadow ${on ? "shadow-[0_0_0_3px_var(--color-bordo)]" : ""}`}><Avatar pessoa={x} tamanho={58} />{on ? <span aria-hidden className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-bordo text-creme"><svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg></span> : null}</span>
                        <span className="w-full truncate">{nomeDe(x)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="py-2 text-[15px] text-cinza">você ainda não segue ninguém. dá para chamar pelo link, no fim.</p>}
          </div>
          <button type="button" role="switch" aria-checked={publica} onClick={() => { setPublica(!publica); if (!publica) setSemSpoiler(true); }} className={`${cartao} mt-3 flex w-full items-center gap-4 text-left`}>
            <span className="min-w-0 flex-1"><b className="block text-[15px] font-semibold text-texto-post">deixar aberta</b><span className="block text-[13px] text-cinza">outras pessoas do app também podem entrar</span></span>
            <Chave ligada={publica} />
          </button>
          {publica ? (
            <label className={`${cartao} mt-3 flex items-center justify-between gap-3 text-left text-[15px] font-semibold text-texto-post`}>quantas pessoas, no máximo
              <select value={limitePessoas} onChange={(e) => setLimitePessoas(Number(e.target.value))} className="h-11 rounded-full bg-papel/80 px-4 text-[16px]">{Array.from({ length: 19 }, (_, i) => i + 2).map((v) => <option key={v} value={v}>{v}</option>)}</select>
            </label>
          ) : null}
          {lotada ? <p role="alert" className="mt-3 text-[14px] text-erro">aumente o limite ou desmarque alguém.</p> : null}
          <p className="mt-4 text-[13px] text-cinza">prefere mandar um link? ele aparece no fim.</p>
        </section>
      ) : (
        <section aria-label="os combinados">
          <div className="text-center">{titulo("como vocês", "combinam?")}</div>
          <div className={`${cartao} mt-6 text-texto-post`}>
            <b className="text-[15px] font-semibold">ritmo</b>
            <Alternar rotulo="ritmo" className="mt-3" valor={comPrazo ? "prazo" : "livre"} aoMudar={(v) => { setComPrazo(v === "prazo"); if (v === "prazo" && !prazo) setPrazo(daqui(inicio, 30)); }} opcoes={[{ id: "livre", nome: "cada um no seu" }, { id: "prazo", nome: "com prazo" }]} />
            <div className={`mt-4 grid gap-3 ${comPrazo ? "grid-cols-2" : ""}`}>
              <label className="min-w-0 text-[12px] text-cinza">começa<input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className={`${campo} mt-1 !px-3`} /></label>
              {comPrazo ? <label className="min-w-0 text-[12px] text-cinza">termina<input type="date" min={inicio} value={prazo} onChange={(e) => setPrazo(e.target.value)} className={`${campo} mt-1 !px-3`} /></label> : null}
            </div>
            {comPrazo && prazo && prazo < inicio ? <p role="alert" className="mt-3 text-[13px] text-erro">o fim precisa ser depois do começo.</p> : porDia ? <p className="mt-3 text-[13px] font-semibold text-bordo">dá {porDia === 1 ? "1 página" : `umas ${porDia} páginas`} por dia</p> : null}
          </div>
          <button type="button" role="switch" aria-checked={semSpoiler} onClick={() => setSemSpoiler(!semSpoiler)} className={`${cartao} mt-3 flex w-full items-center gap-4 text-left`}>
            <span className="min-w-0 flex-1"><b className="block text-[15px] font-semibold text-texto-post">sem spoiler</b><span className="block text-[13px] text-cinza">cada recado só abre quando a pessoa chega naquela página</span></span>
            <Chave ligada={semSpoiler} />
          </button>
          {livro && !livro.paginas ? (
            <label className={`${cartao} mt-3 block text-[13px] text-cinza`}>quantas páginas tem a edição de vocês?<input inputMode="numeric" value={paginas} onChange={(e) => setPaginas(e.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="ex.: 320" className={`${campo} mt-2`} /></label>
          ) : null}
          <label className={`${cartao} mt-3 block text-[13px] text-cinza`}>nome da leitura, se quiser<input value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} placeholder="leitura de verão" className="mt-1 h-9 w-full bg-transparent text-[17px] font-semibold text-texto-post !outline-none placeholder:font-medium placeholder:text-cinza/70" /></label>
        </section>
      )}
    </TelaCheia>
  );
}

function Chave({ ligada }: { ligada: boolean }) {
  return <span aria-hidden className={`relative h-7 w-12 flex-none rounded-full transition-colors ${ligada ? "bg-bordo" : "bg-ameixa/15"}`}><span className={`absolute top-1 size-5 rounded-full bg-creme transition-[left] ${ligada ? "left-6" : "left-1"}`} /></span>;
}

export default function NovoCoreadPage() {
  return (
    <AppShell aba="clubes">
      <ComConta>
        <Suspense fallback={<Carregamento painel texto="abrindo…" forma="ficha" />}>
          <Criador />
        </Suspense>
      </ComConta>
    </AppShell>
  );
}
