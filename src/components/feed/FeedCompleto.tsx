"use client";

import Link from "next/link";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { CapaLivro } from "@/components/CapaLivro";
import { Carregando, ErroOuFalta, Vazio } from "@/components/social/Estados";
import { Avatar, CartaoAtividade } from "@/components/social/Pessoas";
import { lembrarLivros } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import {
  feedDeAmigas,
  listaDeSeguidores,
  lendoEntreAmigas,
  lendoOMesmo,
  nomeDe,
  pessoasPorId,
  quandoFoi,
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
    if (junta && ultimo.tipo === "grupo") ultimo.itens.push(a);
    else if (junta && ultimo.tipo === "um")
      saida[saida.length - 1] = { tipo: "grupo", itens: [ultimo.a, a] };
    else saida.push({ tipo: "um", a });
  }
  return saida;
}

const rotuloGrupo: Record<string, (n: number) => string> = {
  quer: (n) => `quer ler ${n} livros`,
  comecou: (n) => `começou a ler ${n} livros`,
  terminou: (n) => `terminou ${n} livros`,
};

function CartaoGrupo({
  itens,
  pessoa,
  eu,
}: {
  itens: Atividade[];
  pessoa: PessoaResumo | null;
  eu: string | null;
}) {
  const a = itens[0];
  const perfil = pessoa?.usuario ? `/u/${pessoa.usuario}` : "#";
  return (
    <article className="rounded-[22px] border border-linha bg-creme-quente p-4 sm:p-5">
      <div className="flex items-center gap-2.5">
        <Link href={perfil}>
          <Avatar pessoa={pessoa} tamanho={30} />
        </Link>
        <p className="min-w-0 truncate text-xs font-semibold lg:text-[13px]">
          <Link href={perfil}>{a.autor === eu ? "você" : nomeDe(pessoa)}</Link>{" "}
          <span className="font-normal text-cinza">
            {rotuloGrupo[a.tipo](itens.length)}
          </span>
        </p>
        <span className="ml-auto flex-none text-[10px] font-semibold tracking-[.12em] text-cinza uppercase">
          {quandoFoi(a.criado_em)}
        </span>
      </div>
      <ul className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
        {itens.map((x) => (
          <li key={x.id} className="w-[64px] flex-none">
            <Link
              href={`/livro/${x.livro.id}`}
              onClick={() => lembrarLivros([x.livro])}
              title={x.livro.titulo}
            >
              <CapaAuto
                livro={x.livro}
                className="w-full [&>span:last-child]:hidden"
              />
              <span className="mt-1 line-clamp-2 block text-[11px] leading-tight text-cinza">
                {x.livro.titulo}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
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
                {"★".repeat(Math.round(lembranca.l.nota))}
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

export function FeedCompleto({ versao = 0, compacto = false }: { versao?: number; compacto?: boolean }) {
  const eu = useMeuId();
  const [abaSocial, setAbaSocial] = useState<"amigos" | "leituras">("amigos");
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
  const visiveis = (dados?.atividades ?? []).slice(0, compacto ? 15 : 60);
  const lendo = (dados?.lendo ?? []).filter(({ pessoa }) => !autor || pessoa.id === autor);
  const mesmos = (dados?.mesmos ?? []).filter(({ pessoa }) => !autor || pessoa.id === autor);

  const amigasLendo = lendo.length ? (
    <ul className="flex gap-4 overflow-x-auto pb-1">
      {lendo.map(({ pessoa, livro }) => (
        <li key={pessoa.id} className="w-[58px] flex-none text-center">
          <Link
            href={`/livro/${livro.id}`}
            aria-label={`${nomeDe(pessoa)} está lendo ${livro.titulo}`}
          >
            <CapaAuto
              livro={livro}
              className="w-full [&>span:last-child]:hidden"
            />
          </Link>
          <Link
            href={pessoa.usuario ? `/u/${pessoa.usuario}` : "#"}
            className="mt-1.5 flex items-center justify-center gap-1"
          >
            <Avatar pessoa={pessoa} tamanho={14} className="!text-[7px]" />
            <span className="truncate font-accent text-xs italic">
              {pessoa.nome || pessoa.usuario}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  ) : null;

  return (
    <div className="space-y-4">
      {compacto ? <div className="flex gap-5 border-b border-linha text-sm" role="group" aria-label="Exibição das atividades"><button type="button" aria-pressed={abaSocial === "amigos"} onClick={() => setAbaSocial("amigos")} className={`min-h-10 border-b-2 ${abaSocial === "amigos" ? "border-bordo font-semibold text-bordo" : "border-transparent text-cinza"}`}>Seguindo</button><button type="button" aria-pressed={abaSocial === "leituras"} onClick={() => setAbaSocial("leituras")} className={`min-h-10 border-b-2 ${abaSocial === "leituras" ? "border-bordo font-semibold text-bordo" : "border-transparent text-cinza"}`}>Lendo agora</button></div> : null}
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
          {!compacto && amigasLendo ? (
            <section className="rounded-[22px] bg-descoberta-suave p-4 lg:hidden">
              <h2 className="text-sm font-semibold text-descoberta-tinta">Lendo agora</h2>
              <div className="mt-2">{amigasLendo}</div>
            </section>
          ) : null}
          {compacto && abaSocial === "leituras" ? <section aria-label="Leituras em andamento" className="space-y-3">{lendo.length ? lendo.map(({ pessoa, livro }) => <article key={pessoa.id} className="flex items-center gap-3 border-b border-linha py-3"><Link href={`/livro/${livro.id}`} className="w-12 flex-none"><CapaAuto livro={livro} className="w-full [&>span:last-child]:hidden"/></Link><div className="min-w-0 flex-1"><Link href={pessoa.usuario ? `/u/${pessoa.usuario}` : "/pessoas"} className="flex items-center gap-2 text-xs text-cinza"><Avatar pessoa={pessoa} tamanho={20}/>{nomeDe(pessoa)}</Link><Link href={`/livro/${livro.id}`} className="mt-1 block text-sm font-semibold text-ameixa">{livro.titulo}</Link><p className="text-xs text-cinza">{livro.autor}</p></div></article>) : <Vazio titulo="Nenhuma leitura em andamento" texto="Siga leitores para acompanhar os livros que estão lendo." acao={{href:"/pessoas",rotulo:"Encontrar leitores"}}/>}<Link href="/pessoas" className="inline-flex min-h-10 items-center text-xs font-semibold text-bordo">Encontrar mais leitores ↗</Link></section> : <section aria-label="Atividades" className="space-y-3">
            {!visiveis.length ? (
              <Vazio
                titulo={autor ? "Nenhuma atividade para este filtro" : "Ainda não há atividades por aqui"}
                texto={autor ? "Escolha outra pessoa ou volte para todas as atividades." : "Siga pessoas ou registre uma leitura para ver as novidades aqui."}
                acao={!autor ? { href: "/pessoas", rotulo: "Buscar pessoas" } : undefined}
              />
            ) : agrupar(visiveis).map((item) => item.tipo === "grupo" ? (
              <CartaoGrupo key={item.itens[0].id} itens={item.itens} pessoa={dados.pessoas.get(item.itens[0].autor) ?? null} eu={eu} />
            ) : (
              <CartaoAtividade key={item.a.id} a={item.a} pessoa={dados.pessoas.get(item.a.autor) ?? null} editorial />
            ))}
          </section>}
        </>
      )}
    </div>
  );
}
