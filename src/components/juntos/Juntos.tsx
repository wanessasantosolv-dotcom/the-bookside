"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { totalDe, naLeitura, pctDe, encerrada, type Coread } from "@/components/coread/calculos";
import { ConvitesDoInicio } from "@/components/coread/LerJunto";
import { DesafioEmUmaLinha } from "@/components/inicio/novo/DesafioEmUmaLinha";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Titulo } from "@/components/ui/Titulo";
import { meusClubes, type ResumoClube } from "@/lib/clubes";
import { estiloDaIdentidade, lerIdentidade } from "@/lib/identidade";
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
    bordo: { fundo: "bg-bordo text-creme", estrela: "text-manteiga opacity-20", botao: "bg-manteiga text-[#3b0716]" },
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

function Ponto({ pct, letra, minha }: { pct: number; letra: string; minha?: boolean }) {
  return (
    <span aria-hidden className={`absolute top-1/2 grid size-6 -translate-1/2 place-items-center rounded-full border-2 border-creme-quente text-[11px] font-bold ${minha ? "bg-bordo text-creme" : "bg-manteiga text-ameixa"}`} style={{ left: `${pct}%` }}>
      {letra}
    </span>
  );
}

function Dupla({ l, eu, recados }: { l: Coread; eu: string; recados: number }) {
  const total = totalDe(l);
  const minha = l.pessoas.find((p) => p.usuario_id === eu)!;
  const outras = naLeitura(l).filter((p) => p.usuario_id !== eu);
  const primeiro = (p: (typeof outras)[number]) => nomeDe(p.pessoa).split(" ")[0];
  const meuPct = pctDe(minha, total);
  const nomes = outras.length > 1 ? `${primeiro(outras[0])} e mais ${outras.length - 1}` : outras.length ? primeiro(outras[0]) : null;
  return (
    <li>
      <Link href={`/co-read/${l.id}`} className="flex items-center gap-3 rounded-[18px] border border-linha bg-creme-quente p-3">
        <CapaAuto livro={l.livro} className="w-11 flex-none [&>span:last-child]:hidden" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px]"><span className="font-revista text-[16px]">{l.nome || l.livro.titulo}</span> {nomes ? `· com ${nomes}` : "· esperando alguém"}</span>
          <span role="img" aria-label={`você em ${meuPct}%${outras.map((p) => `, ${primeiro(p)} em ${pctDe(p, total)}%`).join("")}`} className="relative mx-3 mt-4 mb-2 block h-1 rounded-full bg-linha">
            {outras.slice(0, 3).map((p) => <Ponto key={p.usuario_id} pct={pctDe(p, total)} letra={primeiro(p).charAt(0).toUpperCase()} />)}
            <Ponto pct={meuPct} letra="v" minha />
          </span>
        </span>
        {recados ? <span className="grid h-6 min-w-6 flex-none place-items-center rounded-full bg-bordo px-1.5 text-[11px] font-bold text-creme" aria-label={`${recados} ${recados === 1 ? "recado novo" : "recados novos"}`}>{recados}</span> : <span aria-hidden className="flex-none text-cinza">›</span>}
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
        <div aria-busy className="h-[90px] animate-pulse rounded-[18px] bg-creme-quente" />
      ) : consulta.dados.abertas.length ? (
        <ul className="grid grid-cols-1 gap-2">{consulta.dados.abertas.slice(0, 3).map((l) => <Dupla key={l.id} l={l} eu={eu} recados={novos(l.id)} />)}</ul>
      ) : (
        <Convite cor="manteiga" chamada="leia em" destaque="dupla" texto="escolha um livro e chame alguém para ler com você" href="/co-read/novo" botao="convidar alguém" />
      )}
      <Link href="/co-read" className="flex min-h-11 items-center text-[12px] text-cinza">ver todas as leituras e códigos de convite</Link>
    </Secao>
  );
}

function Clube({ c, encontro }: { c: ResumoClube; encontro?: string }) {
  const ident = lerIdentidade(c.identidade);
  const n = c.membros.length;
  return (
    <li className="w-[150px] flex-none lg:w-auto" style={ident ? estiloDaIdentidade(ident) : undefined}>
      <Link href={`/clubes/${c.id}`} className="block">
        <span className="grid h-[112px] place-items-center rounded-[18px] bg-bordo text-creme">
          {c.lendo ? <CapaAuto livro={c.lendo.livro} className="w-[50px] [&>span:last-child]:hidden" /> : <Estrela className="size-7" />}
        </span>
        <span className="mt-2 block line-clamp-2 font-revista text-[16px] leading-tight">{c.nome}</span>
        <span className="mt-0.5 block text-[12px] text-cinza">{encontro ?? `${n} ${n === 1 ? "pessoa" : "pessoas"}`}</span>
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
        <div aria-busy className="h-[160px] animate-pulse rounded-[18px] bg-creme-quente" />
      ) : clubes.length ? (
        <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:px-0">{clubes.map((c) => <Clube key={c.id} c={c} />)}</ul>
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
      <div className="mx-auto w-full max-w-[760px] px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-8 lg:px-8 lg:pt-8">
        <Titulo nivel="tela" className="mb-3">juntos</Titulo>
        <ComConta>
          <div className="space-y-5 lg:space-y-8">
            <EmDupla />
            <Clubes />
            <Desafios />
          </div>
        </ComConta>
      </div>
    </AppShell>
  );
}
