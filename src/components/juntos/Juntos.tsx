"use client";

import Link from "next/link";
import { LeiturasPublicas } from "@/components/coread/LeiturasPublicas";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { Avatar } from "@/components/social/Pessoas";
import { IconeDoClube } from "@/components/clube/Topo";
import { totalDe, naLeitura, pctDe, encerrada, dataCurta, type Coread } from "@/components/coread/calculos";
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

/** Resumo de leitura: o acompanhamento completo e a conversa ficam dentro. */
function Dupla({ l, eu, recados }: { l: Coread; eu: string; recados: number }) {
  const total = totalDe(l);
  const minha = l.pessoas.find(p => p.usuario_id === eu);
  const outras = naLeitura(l).filter(p => p.usuario_id !== eu);
  const primeiro = (p: (typeof outras)[number]) => nomeDe(p.pessoa).split(" ")[0];
  const nomes = outras.length > 1 ? `${primeiro(outras[0])} e mais ${outras.length - 1}` : outras.length ? primeiro(outras[0]) : null;
  const titulo = tituloLimpo(l.livro.titulo);
  if (!minha) return null;
  const leitores = [minha, ...outras.slice(0, 1)];
  const [primeira] = outras;

  return (
    <li className="min-w-0">
      <Link href={`/co-read/${l.id}`} className="flex h-full flex-col gap-2.5 rounded-[16px] border border-linha bg-creme-quente p-3 text-ameixa transition-colors hover:border-bordo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo">
        <div className="flex min-w-0 items-center gap-2.5">
          <CapaAuto livro={l.livro} className="w-12 rounded-[4px]" />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 font-sans text-[15px] font-bold leading-snug [overflow-wrap:anywhere]">{titulo}</p>
            {l.nome?.trim() && l.nome !== l.livro.titulo ? <p className="mt-0.5 truncate text-[12px] text-cinza">{l.nome}</p> : null}
            <div className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[12px] text-cinza">
              {primeira ? <Avatar pessoa={primeira.pessoa} tamanho={16} /> : null}
              <span className="truncate">{nomes ? `com ${nomes}` : "aguardando companhia"}</span>
            </div>
          </div>
          <span aria-hidden className="flex-none text-lg leading-none text-bordo">›</span>
        </div>
        <div className={`grid gap-2.5 ${leitores.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
          {leitores.map((p, i) => {
            const pct = pctDe(p, total);
            const rotulo = p.terminou ? "100%" : total > 0 ? `${pct}%` : `p. ${p.pagina}`;
            return <div key={p.usuario_id} className="min-w-0">
              <div className="flex items-center justify-between gap-1 text-[12px] tabular-nums">
                <span className="truncate text-cinza">{i === 0 ? "você" : primeiro(p)}{p.estado === "pausou" && !p.terminou ? " · pausou" : ""}</span>
                <b className="flex-none font-semibold">{rotulo}</b>
              </div>
              {total > 0 ? <div className="mt-1 h-1 overflow-hidden rounded-full bg-linha" role="progressbar" aria-label={i === 0 ? "Seu progresso" : `Progresso de ${primeiro(p)}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span className={`block h-full rounded-full ${i === 0 ? "bg-bordo" : "bg-rosa-antigo"}`} style={{ width: `${pct}%` }} /></div> : null}
            </div>;
          })}
        </div>
        <div className="mt-auto flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-linha pt-2 text-[12px] leading-tight">
          <span className="font-semibold text-bordo">{recados > 0 ? `${recados} ${recados === 1 ? "recado novo" : "recados novos"}` : "abrir leitura"}</span>
          {l.prazo ? <span className="text-cinza">até {dataCurta(l.prazo)}</span> : null}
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

/** Resumo do clube — o tema aparece no ícone, sem competir com o conteúdo. */
function Clube({ c }: { c: ResumoClube }) {
  const escuro = useModoEscuro();
  const n = c.membros.length;
  const identidade = estiloDaIdentidade(lerIdentidade(c.identidade), escuro);
  const atual = c.lendo;
  const sugestoes = c.sugestoes;
  const tituloLivro = atual ? tituloLimpo(atual.livro.titulo) : null;
  const chamada = atual ? "abrir clube" : sugestoes ? (c.escolha === "votacao" ? "ver votação" : "ver sugestões") : "abrir clube";
  return (
    <li className="min-w-0">
      <Link href={`/clubes/${c.id}`} className="flex h-full min-w-0 items-center gap-3 rounded-[16px] border border-linha bg-creme-quente p-3 text-ameixa transition-colors hover:border-bordo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <span style={identidade} className="shrink-0 rounded-full p-0.5 ring-1 ring-[var(--club-primary)]"><IconeDoClube foto={c.foto} nome={c.nome} tamanho={28} /></span>
            <div className="min-w-0">
              <p className="truncate font-sans text-[15px] font-bold leading-snug">{c.nome}</p>
              <p className="text-[12px] text-cinza">{n} {n === 1 ? "membro" : "membros"}</p>
            </div>
          </div>
          <div className="mt-2 min-w-0">
            {atual ? <><p className="line-clamp-2 font-sans text-[13px] font-semibold leading-snug [overflow-wrap:anywhere]">{tituloLivro}</p><p className="mt-0.5 text-[12px] text-cinza">{atual.prazo ? `leitura até ${dataCurta(atual.prazo)}` : "leitura em andamento"}</p></> : <><p className="text-[13px] font-semibold leading-snug">{sugestoes ? `${sugestoes} ${sugestoes === 1 ? "sugestão" : "sugestões"} de leitura` : "sem livro escolhido"}</p>{sugestoes > 0 && c.escolha === "votacao" ? <p className="mt-0.5 text-[12px] text-cinza">{c.votaram} de {n} votaram</p> : null}</>}
          </div>
          <p className="mt-2 text-[12px] font-semibold text-bordo">{chamada}</p>
        </div>
        {atual ? <CapaAuto livro={atual.livro} className="w-[44px] rounded-[4px]" /> : null}
        <span aria-hidden className="flex-none text-lg leading-none text-bordo">›</span>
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
