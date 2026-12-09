"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { CapaLivro } from "@/components/CapaLivro";
import { Carregando, ErroOuFalta, Vazio } from "@/components/social/Estados";
import { GrupoFeed, ItemFeed } from "@/components/feed/ItemFeed";
import { Publicar } from "@/components/feed/Publicar";
import { Avatar } from "@/components/social/Pessoas";
import { lembrarLivros } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import {
  feedDeAmigas,
  feedDeTodos,
  listaDeSeguidores,
  lendoEntreAmigas,
  lendoOMesmo,
  nomeDe,
  pessoasPorId,
  useConsulta,
  useMeuId,
  type Atividade,
  type PessoaResumo,
} from "@/lib/social";

/* O feed inteiro das pessoas que você segue (antes ficava no início). */

/** Junta atualizações seguidas da mesma pessoa e do mesmo tipo (ex.: "quer ler 4 livros"). */
type ItemFeed =
  | { tipo: "um"; a: Atividade }
  | { tipo: "grupo"; itens: Atividade[] };
const agrupaveis = new Set(["quer", "comecou", "terminou"]);
function agrupar(lista: Atividade[]): ItemFeed[] {
  const saida: ItemFeed[] = [];
  for (const a of lista) {
    const ultimo = saida[saida.length - 1];
    const base =
      ultimo?.tipo === "grupo"
        ? ultimo.itens[0]
        : ultimo?.tipo === "um"
          ? ultimo.a
          : null;
    const simples = (x: Atividade) =>
      agrupaveis.has(x.tipo) && !x.texto && !x.nota && !x.clube_id;
    const junta =
      !!base &&
      simples(a) &&
      simples(base) &&
      base.autor === a.autor &&
      base.tipo === a.tipo &&
      Math.abs(
        new Date(base.criado_em).getTime() - new Date(a.criado_em).getTime(),
      ) <
        12 * 3600e3;
    // o mesmo livro publicado duas vezes seguidas: fica uma só
    const mesmoLivro = (x: Atividade) => x.livro.id === a.livro.id || x.livro.titulo.trim().toLowerCase() === a.livro.titulo.trim().toLowerCase();
    if (junta && ultimo.tipo === "grupo" && ultimo.itens.some(mesmoLivro)) continue;
    if (junta && ultimo.tipo === "um" && mesmoLivro(ultimo.a)) continue;
    if (junta && ultimo.tipo === "grupo") ultimo.itens.push(a);
    else if (junta && ultimo.tipo === "um")
      saida[saida.length - 1] = { tipo: "grupo", itens: [ultimo.a, a] };
    else saida.push({ tipo: "um", a });
  }
  return saida;
}

/** Destaques do topo do feed: lembrança e amigas lendo o mesmo livro. */
function Destaques({
  mesmos,
  mostrarLembranca,
}: {
  mostrarLembranca: boolean;
  mesmos: { pessoa: PessoaResumo; livro: LivroSalvo }[];
}) {
  const livros = usePerfil((s) => s.livros);
  const agora = new Date();
  const ano = agora.getFullYear();

  // lembrança: um livro terminado nesta mesma época (até 3 dias de diferença) em outro ano
  const lembranca = livros
    .filter((l) => l.status === "lido" && l.lidoEm)
    .map((l) => ({ l, d: new Date(l.lidoEm!) }))
    .filter(({ d }) => {
      if (d.getFullYear() >= ano) return false;
      const mesmoDia = new Date(ano, d.getMonth(), d.getDate());
      return Math.abs(mesmoDia.getTime() - agora.getTime()) <= 3 * 864e5;
    })
    .sort((x, y) => y.d.getTime() - x.d.getTime())[0];

  const cartao =
    "flex min-w-0 items-center gap-3 rounded-2xl bg-diario-suave p-3.5 text-ameixa hover:underline";
  const rotulo =
    "block text-[10px] font-semibold tracking-[.16em] text-bordo uppercase";

  const itens = [];
  if (mostrarLembranca && lembranca) {
    const anos = ano - lembranca.d.getFullYear();
    itens.push(
      <Link
        key="lembranca"
        href={`/livro/${lembranca.l.id}`}
        className={cartao}
      >
        <CapaLivro
          titulo={lembranca.l.titulo}
          capa={lembranca.l.capa}
          cor={corDoLivro(lembranca.l.id)}
          className="w-10 flex-none [&>span:last-child]:hidden"
        />
        <span className="min-w-0">
          <span className={rotulo}>lembrança ✦</span>
          <span className="mt-0.5 block text-[13px]">
            há {anos === 1 ? "1 ano" : `${anos} anos`} você terminou{" "}
            <i className="font-accent">{lembranca.l.titulo}</i>
            {lembranca.l.nota ? (
              <span className="ml-1 text-bordo">
                {"★".repeat(Math.floor(lembranca.l.nota))}{lembranca.l.nota % 1 ? "½" : ""}
              </span>
            ) : null}
          </span>
        </span>
      </Link>,
    );
  }
  for (const { pessoa, livro } of mesmos.slice(0, 2))
    itens.push(
      <Link
        key={`mesmo-${pessoa.id}`}
        href={pessoa.usuario ? `/u/${pessoa.usuario}` : "#"}
        className={cartao}
      >
        <Avatar pessoa={pessoa} tamanho={34} />
        <span className="min-w-0">
          <span className={rotulo}>lendo junto</span>
          <span className="mt-0.5 block text-[13px]">
            <b className="font-semibold">{nomeDe(pessoa)}</b> também está lendo{" "}
            <i className="font-accent">{livro.titulo}</i>
          </span>
        </span>
      </Link>,
    );
  if (!itens.length) return null;
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {itens}
    </div>
  );
}

function Publicacoes({ lista, pessoas, limite }: { lista: Atividade[]; pessoas: Map<string, PessoaResumo>; limite?: number }) {
  return agrupar(lista).slice(0, limite).map((item) => item.tipo === "grupo" ? (
    <GrupoFeed key={item.itens[0].id} itens={item.itens} pessoa={pessoas.get(item.itens[0].autor) ?? null} />
  ) : (
    <ItemFeed key={item.a.id} a={item.a} pessoa={pessoas.get(item.a.autor) ?? null} />
  ));
}

const PORCAO = 12;

/** o feed dentro do início: a lista, o publicar e "ver mais" */
export function FeedDoInicio() {
  const eu = useMeuId();
  const [versao, setVersao] = useState(0);
  const [limite, setLimite] = useState(PORCAO);
  // amigos (quem eu sigo e meus clubes) ou todo mundo; a escolha fica lembrada no aparelho
  const [quem, setQuem] = useState<"amigos" | "todos">(() => {
    try {
      return localStorage.getItem("bookside-feed-quem") === "todos" ? "todos" : "amigos";
    } catch {
      return "amigos";
    }
  });
  const escolher = (q: "amigos" | "todos") => {
    setQuem(q);
    setLimite(PORCAO);
    try {
      localStorage.setItem("bookside-feed-quem", q);
    } catch {
      /* sem armazenamento */
    }
  };
  const feed = useConsulta(async () => {
    const atividades = quem === "todos" ? await feedDeTodos(40) : await feedDeAmigas(undefined, 40);
    lembrarLivros(atividades.map((a) => a.livro));
    return { eu, quem, atividades, pessoas: await pessoasPorId(atividades.map((a) => a.autor)) };
  }, [eu, versao, quem]);
  const dados = feed.dados?.eu === eu && feed.dados.quem === quem ? feed.dados : undefined;
  return (
    <section aria-labelledby="titulo-feed" className="rounded-[24px] bg-creme-quente px-4 pt-3 pb-1">
      <div className="flex min-h-11 items-center justify-between">
        <h2 id="titulo-feed" className="text-[16px] font-semibold">feed</h2>
        <Publicar discreto onPublicado={() => setVersao((v) => v + 1)} />
      </div>
      <div role="group" aria-label="de quem ver" className="mb-1 flex w-fit rounded-full bg-creme p-[3px]">
        {(["amigos", "todos"] as const).map((q) => (
          <button key={q} type="button" aria-pressed={quem === q} onClick={() => escolher(q)} className={`h-[34px] rounded-full px-4 text-[14px] font-semibold transition-colors ${quem === q ? "bg-bordo text-creme" : "text-cinza hover:text-ameixa"}`}>
            {q === "amigos" ? "amigos" : "todo mundo"}
          </button>
        ))}
      </div>
      {feed.erro ? (
        <ErroOuFalta erro={feed.erro} onTentar={feed.recarregar} />
      ) : !dados ? (
        <Carregando />
      ) : !dados.atividades.length ? (
        quem === "todos" ? (
          <p className="pt-2 pb-5 text-[15px] leading-[22px] text-cinza">Ninguém publicou nada ainda. Que tal começar?</p>
        ) : <p className="pt-1 pb-5 text-[15px] leading-[22px] text-cinza">
          Quando as pessoas que você segue lerem, avaliarem ou publicarem, aparece aqui. <Link href="/pessoas" className="font-semibold text-bordo">Encontrar pessoas</Link>
        </p>
      ) : (
        <>
          <Publicacoes lista={dados.atividades} pessoas={dados.pessoas} limite={limite} />
          {agrupar(dados.atividades).length > limite ? (
            <button type="button" onClick={() => setLimite((l) => l + PORCAO)} className="h-12 w-full border-t border-linha text-[15px] font-semibold text-bordo">ver mais</button>
          ) : null}
        </>
      )}
    </section>
  );
}

export function FeedCompleto({ versao = 0, compacto = false }: { versao?: number; compacto?: boolean }) {
  const eu = useMeuId();
  const trilho = useRef<HTMLUListElement>(null);
  const [filtro,setFiltro] = useState<"tudo"|"seguindo"|"clubes"|"meus">("tudo");
  const [escolha, setEscolha] = useState<{ conta: string | null; pessoa: string }>();
  const autor = escolha?.conta === eu ? escolha?.pessoa || undefined : undefined;
  const seguidos = useConsulta(async () => ({ eu, pessoas: eu ? await listaDeSeguidores(eu, "seguindo") : [] }), [eu]);
  const amigos = seguidos.dados?.eu === eu ? (seguidos.dados?.pessoas ?? []).filter((pessoa) => pessoa && pessoa.id !== eu).sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), "pt-BR")) : [];
  const feed = useConsulta(async () => {
    const meusLendo = usePerfil
      .getState()
      .livros.filter((l) => l.status === "lendo")
      .map((l) => ({ id: l.id, titulo: l.titulo }));
    const [atividades, lendo, mesmos] = await Promise.all([
      feedDeAmigas(autor),
      lendoEntreAmigas(),
      lendoOMesmo(meusLendo).catch(() => []),
    ]);
    const pessoas = await pessoasPorId(atividades.map((a) => a.autor));
    lembrarLivros([
      ...atividades.map((a) => a.livro),
      ...lendo.map((l) => l.livro),
    ]);
    return { atividades, lendo, pessoas, mesmos, eu, autor };
  }, [eu, autor, versao]);

  const dados = feed.dados?.eu === eu && feed.dados?.autor === autor ? feed.dados : undefined;
  const visiveis = (dados?.atividades ?? []).filter(a => filtro === "tudo" || (filtro === "seguindo" && amigos.some(p => p.id === a.autor)) || (filtro === "clubes" && !!a.clube_id) || (filtro === "meus" && a.autor === eu));
  const lendo = (dados?.lendo ?? []).filter(({ pessoa }) => !autor || pessoa.id === autor);
  const mesmos = (dados?.mesmos ?? []).filter(({ pessoa }) => !autor || pessoa.id === autor);

  const amigasLendo = lendo.length ? (
    <section aria-label="Lendo agora" className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-texto text-[15px] font-semibold text-ameixa">Lendo agora</h2>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Leituras anteriores" onClick={() => trilho.current?.scrollBy({left:-240,behavior:"auto"})} className="grid size-8 place-items-center rounded-full border border-linha text-cinza hover:text-bordo">‹</button>
          <button type="button" aria-label="Próximas leituras" onClick={() => trilho.current?.scrollBy({left:240,behavior:"auto"})} className="grid size-8 place-items-center rounded-full border border-linha text-cinza hover:text-bordo">›</button>
        </div>
      </div>
      <ul ref={trilho} className="flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
        {lendo.map(({ pessoa, livro }, i) => {
          const percentual = livro.paginas && livro.paginaAtual != null ? Math.min(100, Math.max(0, Math.round(livro.paginaAtual / livro.paginas * 100))) : null;
          return <li key={pessoa.id} className="w-[84px] flex-none snap-start sm:w-[94px]">
            <Link href={`/livro/${livro.id}`} aria-label={`${nomeDe(pessoa)} está lendo ${livro.titulo}`} title={livro.titulo} className="relative block rounded-[12px] border p-[3px]" style={{borderColor:["#52664e","#75132c","#8196ce"][i%3]}}>
              <span className="block overflow-hidden rounded-[8px]"><CapaAuto livro={livro} className="w-full [&>span:last-child]:hidden"/></span>
            </Link>
            <Link href={pessoa.usuario ? `/u/${pessoa.usuario}` : "/pessoas"} className="mt-1.5 flex items-center gap-1.5">
              <Avatar pessoa={pessoa} tamanho={20}/>
              <span className="min-w-0 truncate text-[11px] font-medium text-ameixa">{nomeDe(pessoa)}</span>
            </Link>
            {percentual !== null ? <span className="mt-1 block pl-[26px] text-[10px] tabular-nums text-cinza">{percentual}% lido</span> : <span className="mt-1 block pl-[26px] text-[10px] text-cinza">Lendo</span>}
          </li>;
        })}
      </ul>
    </section>
  ) : null;

  return (
    <div className="space-y-4">
      {!compacto ? <section aria-label="Filtros de atividades" className="rounded-[22px] bg-creme-quente p-3.5 ring-1 ring-linha sm:p-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label className="min-w-0 flex-1 text-sm font-semibold text-ameixa">
            Filtrar por pessoa
            <select value={autor ?? ""} onChange={(e) => setEscolha({ conta: eu, pessoa: e.target.value })} className="mt-1 block min-h-11 w-full rounded-xl border border-linha bg-creme px-3 text-sm font-normal text-ameixa sm:max-w-[340px]">
              <option value="">Todas as atividades</option>
              {eu ? <option value={eu}>Minhas atividades</option> : null}
              {amigos.map((amigo) => <option key={amigo.id} value={amigo.id}>{nomeDe(amigo)}{amigo.usuario ? ` · @${amigo.usuario}` : ""}</option>)}
            </select>
          </label>
          {seguidos.erro ? <button type="button" onClick={seguidos.recarregar} className="min-h-11 text-xs font-semibold text-bordo underline">Recarregar pessoas</button> : null}
          {!seguidos.carregando && !seguidos.erro && !amigos.length ? <Link href="/pessoas" className="inline-flex min-h-11 items-center text-xs font-semibold text-bordo underline">Buscar pessoas</Link> : null}
        </div>
      </section> : null}

      {feed.erro ? <ErroOuFalta erro={feed.erro} onTentar={feed.recarregar} /> : !dados ? <Carregando /> : (
        <>
          {!compacto ? <Destaques mesmos={mesmos} mostrarLembranca={!autor || autor === eu} /> : null}
          {amigasLendo}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar publicações">{([["tudo","Tudo"],["seguindo","Seguindo"],["clubes","Clubes"],["meus","Minhas"]] as const).map(([id,label]) => <button key={id} type="button" aria-pressed={filtro===id} onClick={()=>setFiltro(id)} className={`rounded-full px-3 py-2 text-xs font-medium ${filtro===id ? "bg-bordo text-creme-quente" : "border border-linha text-cinza hover:text-bordo"}`}>{label}</button>)}<label className="ml-auto flex items-center gap-1 text-xs text-cinza"><span className="sr-only">Pessoa</span><select className="max-w-[140px] rounded-md border border-linha bg-creme-quente p-2" value={autor ?? ""} onChange={e=>setEscolha({conta:eu,pessoa:e.target.value})}><option value="">Todas as pessoas</option>{amigos.map(p=><option key={p.id} value={p.id}>{nomeDe(p)}</option>)}</select></label></div>
          <section aria-label="Atividades" className="rounded-[24px] bg-creme-quente px-4 pb-1">
            {!visiveis.length ? (
              <Vazio
                titulo={autor ? "Nenhuma atividade para este filtro" : "Ainda não há atividades por aqui"}
                texto={autor ? "Escolha outra pessoa ou volte para todas as atividades." : "Siga pessoas ou registre uma leitura para ver as novidades aqui."}
                acao={!autor ? { href: "/pessoas", rotulo: "Buscar pessoas" } : undefined}
              />
            ) : <Publicacoes lista={visiveis} pessoas={dados.pessoas} />}
          </section>
        </>
      )}
    </div>
  );
}
