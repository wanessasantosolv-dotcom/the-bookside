"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { IconeDoClube } from "@/components/clube/Topo";
import { totalDe, naLeitura, pctDe, encerrada, type Coread } from "@/components/coread/calculos";
import { ConvitesDoInicio } from "@/components/coread/LerJunto";
import { DesafioEmUmaLinha } from "@/components/inicio/novo/DesafioEmUmaLinha";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Titulo } from "@/components/ui/Titulo";
import { meusClubes, type ResumoClube } from "@/lib/clubes";
import { estiloDaIdentidade, lerIdentidade } from "@/lib/identidade";
import { useModoEscuro } from "@/lib/modo-escuro";
import { minhasLeiturasJuntas, recadosRecentes, vistoEm } from "@/lib/lerjunto";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";
import { Estrela } from "@/components/numeros/jornada/Pecas";

/* juntos: o que se faz com mais gente. em dupla, clubes e desafios. */

const acao = "flex min-h-11 items-center text-[13px] font-bold text-bordo";

function Secao({ id, titulo, link, children }: { id: string; titulo: string; link?: { href: string; nome: string }; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <Titulo id={id}>{titulo}</Titulo>
        {link ? <Link href={link.href} className={acao}>{link.nome}</Link> : null}
      </div>
      {children}
    </section>
  );
}

/** o cartão de quem ainda não tem nada naquela seção (e o dos desafios) */
function Convite({ cor, chamada, destaque, texto, href, botao }: { cor: "bordo" | "manteiga" | "rosa"; chamada: string; destaque: string; texto: string; href: string; botao: string }) {
  const tom = {
    bordo: { fundo: "inverso bg-bordo text-creme", estrela: "text-manteiga opacity-20", botao: "bg-manteiga text-[#3b0716]" },
    manteiga: { fundo: "bg-manteiga text-[#3b0716]", estrela: "text-bordo opacity-15", botao: "bg-bordo text-creme" },
    rosa: { fundo: "bg-rosa-claro text-[#3b0716]", estrela: "text-bordo opacity-15", botao: "bg-bordo text-creme" },
  }[cor];
  return (
    <div className={`relative overflow-hidden rounded-[22px] p-4 ${tom.fundo}`}>
      <Estrela className={`absolute -top-5 -right-4 size-28 ${tom.estrela}`} />
      <p className="relative font-revista text-[21px] leading-tight">{chamada} <i>{destaque}</i></p>
      <p className="relative mt-1 text-[13px] opacity-80">{texto}</p>
      <Link href={href} className={`relative mt-3 inline-flex min-h-11 items-center rounded-full px-5 text-[13px] font-bold ${tom.botao}`}>{botao}</Link>
    </div>
  );
}

/** a leitura a dois numa linha, como os clubes: capa, nome, com quem e onde cada um está */
function Dupla({ l, eu, recados }: { l: Coread; eu: string; recados: number }) {
  const total = totalDe(l);
  const minha = l.pessoas.find((p) => p.usuario_id === eu)!;
  const outras = naLeitura(l).filter((p) => p.usuario_id !== eu);
  const primeiro = (p: (typeof outras)[number]) => nomeDe(p.pessoa).split(" ")[0];
  const nomes = outras.length > 1 ? `${primeiro(outras[0])} e mais ${outras.length - 1}` : outras.length ? primeiro(outras[0]) : null;
  const outra = outras.length === 1 ? pctDe(outras[0], total) : null;
  return (
    <li className="min-w-0">
      <Link href={`/co-read/${l.id}`} className="flex h-full min-h-[76px] items-center gap-3 rounded-[20px] bg-creme-quente px-3.5 py-2.5">
        <CapaAuto livro={l.livro} className="h-[56px] w-[38px] flex-none rounded-[4px] shadow-sm [&>span:last-child]:hidden" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-revista text-[16px] leading-tight">{l.nome || l.livro.titulo}</span>
          <span className="mt-0.5 block truncate text-[12px] text-cinza">{nomes ? `com ${nomes}` : "esperando alguém"}</span>
          <span className="block truncate text-[12px] text-cinza tabular-nums">você {pctDe(minha, total)}%{outra !== null ? ` · ${primeiro(outras[0])} ${outra}%` : ""}</span>
        </span>
        {recados ? <span className="grid h-6 min-w-6 flex-none place-items-center rounded-full bg-bordo px-1.5 text-[11px] font-bold text-creme" aria-label={`${recados} ${recados === 1 ? "recado novo" : "recados novos"}`}>{recados}</span> : null}
      </Link>
    </li>
  );
}

function EmDupla() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const todas = (await minhasLeiturasJuntas()) as Coread[];
    const abertas = todas.filter((l) => !encerrada(l) && l.pessoas.some((p) => p.usuario_id === eu && p.estado !== "convidada"));
    const recados = await recadosRecentes(abertas.map((l) => l.id)).catch(() => []);
    return { abertas, recados };
  }, [eu]);
  const novos = (id: string) => {
    const visto = vistoEm(id);
    return (consulta.dados?.recados ?? []).filter((m) => m.leitura_id === id && m.autor !== eu && (!visto || m.criado_em > visto)).length;
  };
  return (
    <Secao id="em-dupla" titulo="em dupla" link={consulta.dados?.abertas.length ? { href: "/co-read/novo", nome: "convidar" } : undefined}>
      <ConvitesDoInicio className="mb-2" />
      {consulta.erro ? <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /> : !consulta.dados || !eu ? (
        <div aria-busy className="h-[76px] animate-pulse rounded-[18px] bg-creme-quente" />
      ) : consulta.dados.abertas.length ? (
        <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">{consulta.dados.abertas.map((l) => <Dupla key={l.id} l={l} eu={eu} recados={novos(l.id)} />)}</ul>
      ) : (
        <Convite cor="manteiga" chamada="leia em" destaque="dupla" texto="escolha um livro e chame alguém para ler com você" href="/co-read/novo" botao="convidar alguém" />
      )}
      <Link href="/co-read?aba=convites" className="flex min-h-11 items-center text-[12px] text-cinza">entrar numa leitura com código</Link>
    </Secao>
  );
}

/** o clube numa linha, na cor dele: foto, nome, o que se lê e a capa */
function Clube({ c }: { c: ResumoClube }) {
  const escuro = useModoEscuro();
  const n = c.membros.length;
  return (
    <li className="min-w-0" style={estiloDaIdentidade(lerIdentidade(c.identidade), escuro)}>
      <Link href={`/clubes/${c.id}`} className="flex h-full min-h-[76px] items-center gap-3 rounded-[20px] bg-[var(--club-claro,var(--color-rosa-claro))] px-3.5 py-2.5 text-ameixa">
        <IconeDoClube foto={c.foto} nome={c.nome} tamanho={48} />
        <span className="min-w-0 flex-1">
          <span className="nome-do-clube block truncate text-[16px] leading-tight">{c.nome}</span>
          <span className="mt-0.5 block truncate text-[12px] opacity-70">{n} {n === 1 ? "pessoa" : "pessoas"}</span>
          {c.lendo ? <span className="block truncate text-[12px] opacity-70">lendo {c.lendo.livro.titulo}</span> : null}
        </span>
        {c.lendo ? <CapaAuto livro={c.lendo.livro} className="h-[56px] w-[38px] flex-none rounded-[4px] shadow-sm [&>span:last-child]:hidden" /> : null}
      </Link>
    </li>
  );
}

function Clubes() {
  const eu = useMeuId();
  const consulta = useConsulta(meusClubes, [eu]);
  const clubes = consulta.dados ?? [];
  return (
    <Secao id="clubes" titulo="clubes" link={clubes.length ? { href: "/clubes/novo", nome: "novo clube" } : undefined}>
      {consulta.erro ? <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /> : consulta.carregando && !consulta.dados ? (
        <div aria-busy className="h-[76px] animate-pulse rounded-[18px] bg-creme-quente" />
      ) : clubes.length ? (
        <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">{clubes.map((c) => <Clube key={c.id} c={c} />)}</ul>
      ) : (
        <Convite cor="rosa" chamada="comece um" destaque="clube" texto="junte a sua turma para ler o mesmo livro" href="/clubes/novo" botao="criar um clube" />
      )}
      <Link href="/clubes/entrar" className="flex min-h-11 items-center text-[12px] text-cinza">entrar em um clube com convite</Link>
    </Secao>
  );
}

function Desafios() {
  return (
    <Secao id="desafios" titulo="desafios" link={{ href: "/desafios/novo", nome: "criar" }}>
      <Convite cor="bordo" chamada="participe de" destaque="desafios" texto="escolha um modelo e chame quem quiser" href="/desafios" botao="ver desafios" />
      <DesafioEmUmaLinha className="mt-2" />
    </Secao>
  );
}

export function Juntos() {
  return (
    <AppShell aba="juntos">
      <div className="mx-auto w-full max-w-[760px] px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-8 lg:max-w-[1120px] lg:px-10 lg:pt-8">
        <Titulo nivel="tela" className="mb-3">juntos</Titulo>
        <ComConta>
          <div className="space-y-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10 lg:space-y-0">
            <div className="min-w-0 space-y-5 lg:space-y-8">
              <EmDupla />
              <Clubes />
            </div>
            <Desafios />
          </div>
        </ComConta>
      </div>
    </AppShell>
  );
}
