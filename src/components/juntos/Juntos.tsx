"use client";

import Link from "next/link";
import { useState } from "react";
import { LeiturasPublicas } from "@/components/coread/LeiturasPublicas";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { CapaLivro } from "@/components/CapaLivro";
import { Avatar } from "@/components/social/Pessoas";
import { useCapaDoLivro } from "@/lib/catalogo";
import { fundoEscuroSuave, tom, useCorDaCapa } from "@/lib/corDaCapa";
import { corDoLivro } from "@/lib/cores";
import { IconeDoClube } from "@/components/clube/Topo";
import { totalDe, naLeitura, pctDe, encerrada, type Coread } from "@/components/coread/calculos";
import { ConvitesDoInicio } from "@/components/coread/LerJunto";
import { FileiraLeituras } from "@/components/coread/FileiraLeituras";
import { CartaoDesafio } from "@/components/desafios/CartaoDesafio";
import { diasRestantes, meusDesafios } from "@/lib/desafios";
import { usePerfil } from "@/lib/perfil-store";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Titulo } from "@/components/ui/Titulo";
import { meusClubes, type ResumoClube } from "@/lib/clubes";
import { estiloDaIdentidade, lerIdentidade } from "@/lib/identidade";
import { useModoEscuro } from "@/lib/modo-escuro";
import { minhasLeiturasJuntas, recadosRecentes, vistoEm } from "@/lib/lerjunto";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { tituloLimpo } from "@/lib/titulo-limpo";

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
  const escuro = useModoEscuro();
  const tons = {
    bordo: { fundo: "inverso bg-bordo text-creme", estrela: "text-manteiga opacity-20", botao: "bg-manteiga text-[#3b0716]" },
    manteiga: { fundo: "bg-manteiga text-[#3b0716]", estrela: "text-bordo opacity-15", botao: "bg-bordo text-creme" },
    rosa: { fundo: "bg-rosa-claro text-[#3b0716]", estrela: "text-bordo opacity-15", botao: "bg-bordo text-creme" },
    manteigaEscuro: { fundo: "bg-[#33202b] text-[#F6F0E5]", estrela: "text-manteiga opacity-20", botao: "bg-manteiga text-[#3b0716]" },
    rosaEscuro: { fundo: "bg-[#31222f] text-[#F6F0E5]", estrela: "text-rosa-claro opacity-20", botao: "bg-rosa-claro text-[#3b0716]" },
  } as Record<string, { fundo: string; estrela: string; botao: string }>;
  const tom = tons[escuro && cor !== "bordo" ? (cor === "manteiga" ? "manteigaEscuro" : "rosaEscuro") : cor];
  return (
    <div className={`relative overflow-hidden rounded-[22px] p-4 ${tom.fundo}`}>
      <Estrela className={`absolute -top-5 -right-4 size-28 ${tom.estrela}`} />
      <p className="relative font-revista text-[21px] leading-tight">{chamada} <i>{destaque}</i></p>
      <p className="relative mt-1 text-[13px] opacity-80">{texto}</p>
      <Link href={href} className={`relative mt-3 inline-flex min-h-11 items-center rounded-full px-5 text-[13px] font-bold ${tom.botao}`}>{botao}</Link>
    </div>
  );
}

/** A pista usa a porcentagem real de cada leitor, com espaço para avatares próximos. */
function Dupla({ l, eu, recados }: { l: Coread; eu: string; recados: number }) {
  const escuro = useModoEscuro();
  const [quebrada, setQuebrada] = useState<string>();
  const capa = useCapaDoLivro(l.livro, quebrada);
  const corExtraida = useCorDaCapa(capa);
  const cor = capa ? corExtraida : null;
  const fundo = cor ? (escuro ? fundoEscuroSuave(cor) : tom(cor, 0.68)) : escuro ? "#2D2533" : "#F1DFA0";
  const tinta = escuro ? "#F6F0E5" : "#75132C";
  const corCompanhia = escuro ? "#F5A5C6" : cor ? tom(cor, -0.45) : "#4B6091";
  const total = totalDe(l);
  const minha = l.pessoas.find((p) => p.usuario_id === eu);
  const outras = naLeitura(l).filter((p) => p.usuario_id !== eu);
  const primeiro = (p: (typeof outras)[number]) => nomeDe(p.pessoa).split(" ")[0];
  const nomes = outras.length > 1 ? `${primeiro(outras[0])} e mais ${outras.length - 1}` : outras.length ? primeiro(outras[0]) : null;
  if (!minha) return null;

  const leitores = [minha, ...outras.slice(0, 2)].map((p, i) => ({
    pessoa: p,
    nome: i === 0 ? "você" : primeiro(p),
    pct: pctDe(p, total),
    cor: i === 0 ? tinta : i === 1 ? corCompanhia : escuro ? "#99BFE4" : "#51623E",
    rotulo: total || p.terminou ? `${pctDe(p, total)}%` : `p. ${p.pagina}`,
  }));
  // Se dois leitores estão na mesma página (ou muito próximos), distribui os
  // avatares verticalmente, preservando a posição horizontal de cada um.
  const marcadores: (typeof leitores[number] & { faixa: number })[] = [];
  for (const leitor of leitores) {
    const faixa = [0, -1, 1].find((f) => !marcadores.some((m) => m.faixa === f && Math.abs(m.pct - leitor.pct) < 15)) ?? 0;
    marcadores.push({ ...leitor, faixa });
  }
  const acima = marcadores.some((m) => m.faixa === -1);
  const abaixo = marcadores.some((m) => m.faixa === 1);
  const eixo = acima ? 38 : 14;
  const altura = eixo + (abaixo ? 38 : 14);
  const maior = Math.max(...leitores.map((p) => p.pct));

  return (
    <li className="min-w-0">
      <Link href={`/co-read/${l.id}`} className="block h-full rounded-[20px] p-3.5 transition-colors" style={{ backgroundColor: fundo, color: tinta }}>
        <div className="flex items-center gap-3">
          <CapaLivro key={capa} titulo={tituloLimpo(l.livro.titulo)} capa={capa} cor={corDoLivro(l.livro.id)} className="w-[52px] flex-none rounded-[4px] [&>span:last-child]:hidden" onFalha={setQuebrada} />
          <span className="min-w-0 flex-1">
            <span className="block line-clamp-2 font-revista text-[18px] leading-tight">{l.nome || tituloLimpo(l.livro.titulo)}</span>
            <span className="mt-0.5 block truncate text-[11px] opacity-75">{l.nome && l.nome !== l.livro.titulo ? `${tituloLimpo(l.livro.titulo)} · ` : ""}{l.livro.autor}</span>
            <span className="mt-1 block truncate text-[12px] font-medium">{nomes ? `lendo com ${nomes}` : "esperando alguém"}</span>
          </span>
          {recados ? <span className="grid h-6 min-w-6 flex-none place-items-center rounded-full px-1.5 text-[11px] font-bold" style={{ backgroundColor: tinta, color: fundo }} aria-label={`${recados} recados novos`}>{recados}</span> : null}
          <span aria-hidden className="text-[20px]">›</span>
        </div>
        <div className="mt-3 border-t pt-2.5" style={{ borderColor: `${tinta}26` }}>
          {total > 0 ? (
            <div aria-hidden="true" className="mb-2">
              <div className="relative mx-3 mr-8" style={{ height: altura }}>
                <span className="absolute inset-x-0 border-t border-dashed opacity-40" style={{ top: eixo, borderColor: tinta }} />
                <span className="absolute left-0 h-0.5 rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ top: eixo - 1, width: `${maior}%`, backgroundColor: tinta }} />
                {marcadores.map((m) => (
                  <span key={m.pessoa.usuario_id} className="absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-500 motion-reduce:transition-none" style={{ left: `${m.pct}%`, top: eixo + m.faixa * 24 }}>
                    <span className="block rounded-full border-2" style={{ borderColor: m.cor, backgroundColor: fundo }}><Avatar pessoa={m.pessoa.pessoa} tamanho={22} /></span>
                  </span>
                ))}
                <span className="absolute -right-5 -translate-y-1/2" style={{ top: eixo }}><Estrela className="size-4" cor={tinta} /></span>
              </div>
              <div className="flex justify-between text-[10px] opacity-70"><span>início</span><span>final</span></div>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] tabular-nums">
            {leitores.map((leitor) => <span key={leitor.pessoa.usuario_id} className="flex min-w-0 items-center gap-1.5"><span className="size-2 flex-none rounded-full" style={{ backgroundColor: leitor.cor }} /><span className="max-w-[100px] truncate">{leitor.nome}</span><b>{leitor.rotulo}</b></span>)}
            {outras.length > 2 ? <span className="opacity-75">+ {outras.length - 2} leitores</span> : null}
          </div>
        </div>
      </Link>
    </li>
  );
}

function MinhasLeituras() {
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
    <Secao id="minhas-leituras" titulo="suas leituras" link={consulta.dados?.abertas.length ? { href: "/co-read/novo", nome: "nova leitura" } : undefined}>
      <ConvitesDoInicio className="mb-2" horizontal />
      {consulta.erro ? <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /> : !consulta.dados || !eu ? (
        <div aria-busy className="h-[76px] animate-pulse rounded-[18px] bg-creme-quente" />
      ) : consulta.dados.abertas.length ? (
        <FileiraLeituras quantidade={consulta.dados.abertas.length} label="Suas leituras em andamento">{consulta.dados.abertas.map((l) => <Dupla key={l.id} l={l} eu={eu} recados={novos(l.id)} />)}</FileiraLeituras>
      ) : (
        <Convite cor="manteiga" chamada="leia" destaque="junto" texto="escolha um livro, convide amigos ou abra a leitura para a comunidade" href="/co-read/novo" botao="nova leitura" />
      )}
      <Link href="/co-read?aba=convites" className="flex min-h-11 items-center text-[12px] text-cinza">entrar numa leitura com código</Link>
    </Secao>
  );
}

/** Cartão do clube: a cor clara do tema por inteiro, a estrela grande de marca-d'água e o livro da vez inclinado, saltando do canto. */
function Clube({ c }: { c: ResumoClube }) {
  const escuro = useModoEscuro();
  const n = c.membros.length;
  return (
    <li className="min-w-0" style={estiloDaIdentidade(lerIdentidade(c.identidade), escuro)}>
      <Link href={`/clubes/${c.id}`} className="group relative grid h-full min-h-[168px] grid-cols-[minmax(0,1fr)_auto] gap-3 overflow-hidden rounded-[22px] bg-[var(--club-claro)] p-4 text-ameixa transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo">
        <Estrela className="pointer-events-none absolute -right-7 -bottom-9 size-40 text-[var(--club-primary)] opacity-[.13]" />
        <div className="relative z-10 flex min-w-0 flex-col">
          <span className="w-fit rounded-full p-0.5 ring-2 ring-[var(--club-primary)]/35">
            <IconeDoClube foto={c.foto} nome={c.nome} tamanho={44} />
          </span>
          <p className="nome-do-clube mt-3 line-clamp-2 text-[22px] leading-[1.08]">{c.nome}</p>
          <p className="mt-1 text-[12px] text-ameixa/70">{n} {n === 1 ? "pessoa" : "pessoas"}</p>
          <p className="mt-auto inline-flex w-fit max-w-full items-center gap-1.5 rounded-full bg-creme/85 px-3 py-1.5 pt-1.5 text-[12px] font-semibold">
            <Estrela className="size-3 flex-none text-[var(--club-primary)]" />
            <span className="truncate">{c.lendo ? tituloLimpo(c.lendo.livro.titulo) : c.sugestoes ? `${c.sugestoes} ${c.sugestoes === 1 ? "sugestão" : "sugestões"} na mesa` : "sem leitura ainda"}</span>
          </p>
        </div>
        <div className="relative z-10 flex items-center">
          {c.lendo ? (
            <CapaAuto livro={c.lendo.livro} className="h-[104px] w-[70px] rotate-[4deg] rounded-[4px] shadow-[0_10px_20px_-6px_rgba(40,20,20,.5)] transition-transform group-hover:rotate-[1deg]" />
          ) : (
            <span aria-hidden className="grid h-[104px] w-[70px] rotate-[4deg] place-items-center rounded-[4px] border-[1.5px] border-dashed border-[var(--club-primary)]/50 text-[var(--club-primary)]"><Estrela className="size-6" /></span>
          )}
        </div>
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
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">{clubes.map((c) => <Clube key={c.id} c={c} />)}</ul>
      ) : (
        <Convite cor="rosa" chamada="comece um" destaque="clube" texto="junte a sua turma para ler o mesmo livro" href="/clubes/novo" botao="criar um clube" />
      )}
      <Link href="/clubes/entrar" className="flex min-h-11 items-center text-[12px] text-cinza">entrar em um clube com convite</Link>
    </Secao>
  );
}

function Desafios() {
  const eu = useMeuId(), livros = usePerfil(s => s.livros);
  const consulta = useConsulta(meusDesafios, [eu]), dados = consulta.dados;
  const disponiveis = (dados?.desafios ?? []).filter(d => diasRestantes(d.fim) >= 0);
  const meus = disponiveis.filter(d => dados?.participo.has(d.id) && !dados.participantes.some(p => p.desafio_id === d.id && p.usuario_id === eu && p.concluido_em));
  const clubes = disponiveis.filter(d => !dados?.participo.has(d.id) && d.clube_id);
  const card = (d: typeof disponiveis[number]) => <li key={d.id}><CartaoDesafio d={d} pessoas={dados?.participantes.filter(p => p.desafio_id === d.id) ?? []} livros={livros} eu={eu} participo={!!dados?.participo.has(d.id)} /></li>;
  return <Secao id="desafios" titulo="desafios" link={{ href: "/desafios/novo", nome: "criar" }}>
    {consulta.erro ? <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /> : !dados ? <div aria-busy className="h-24 animate-pulse rounded-[20px] bg-creme-quente" /> : <>
      <p className="mb-2 text-[13px] font-semibold text-cinza">seus desafios</p>{meus.length ? <ul className="grid gap-2">{meus.map(card)}</ul> : <Convite cor="bordo" chamada="participe de" destaque="desafios" texto="escolha um modelo e chame seus amigos" href="/desafios/novo" botao="criar desafio" />}
      {clubes.length ? <><p className="mt-4 mb-2 text-[13px] font-semibold text-cinza">dos seus clubes</p><ul className="grid gap-2">{clubes.map(card)}</ul></> : null}
      <Link href="/desafios" className="flex min-h-11 items-center text-[13px] font-semibold text-bordo">ver todos os desafios e entrar com código ›</Link>
    </>}
  </Secao>;
}
export function Juntos() {
  return (
    <AppShell aba="juntos">
      <div className="mx-auto w-full max-w-[760px] px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-8 lg:max-w-[1120px] lg:px-10 lg:pt-8">
        <Titulo nivel="tela" className="mb-3">juntos</Titulo>
        <ComConta>
          <div className="space-y-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10 lg:space-y-0">
            <div className="min-w-0 space-y-5 lg:space-y-8">
              <div className="space-y-4"><Titulo>ler com amigos</Titulo><MinhasLeituras /><LeiturasPublicas /></div>
              <Clubes />
            </div>
            <Desafios />
          </div>
        </ComConta>
      </div>
    </AppShell>
  );
}
