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
import { prazoDoDesafio, meusDesafios } from "@/lib/desafios";
import { usePerfil } from "@/lib/perfil-store";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Titulo } from "@/components/ui/Titulo";
import { meusClubes, progressoDoClube, type Progresso, type ResumoClube } from "@/lib/clubes";
import { estiloDaIdentidade, lerIdentidade } from "@/lib/identidade";
import { useModoEscuro } from "@/lib/modo-escuro";
import { minhasLeiturasJuntas, recadosRecentes, vistoEm } from "@/lib/lerjunto";
import { nomeDe, pessoasPorId, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { useCorDaCapa } from "@/lib/corDaCapa";

/* juntos: o que se faz com mais gente. em dupla, clubes e desafios. */

/** Cores da capa traduzidas para a paleta Bookside, sem mudar a cor do texto. */
function acentoDaCapa(cor: string | null) {
  if (!cor || !/^#[0-9a-f]{6}$/i.test(cor)) return "#ECAABB";
  const [r, g, b] = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16));
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 24) return "#ECAABB";
  const h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  return h >= 45 && h < 85 ? "#F1DFA0" : h >= 85 && h < 170 ? "#59634F" : h >= 170 && h < 275 ? "#8297D1" : h >= 15 && h < 45 ? "#F1DFA0" : "#ECAABB";
}

function AvataresDoResumo({ pessoas }: { pessoas: (PessoaResumo | null)[] }) {
  return <span aria-hidden className="flex shrink-0 items-center -space-x-1.5">
    {pessoas.slice(0, 3).map((p, i) => <span key={i} className="rounded-full border-2 border-creme-quente bg-creme-quente"><Avatar pessoa={p} tamanho={20} /></span>)}
    {pessoas.length > 3 ? <span className="grid h-6 min-w-6 place-items-center rounded-full border-2 border-creme-quente bg-creme-quente px-1 text-[10px] font-bold text-bordo">+{pessoas.length - 3}</span> : null}
  </span>;
}

const acao = "flex min-h-11 items-center text-[13px] font-bold text-bordo";

function Secao({ id, titulo, link, children }: { id: string; titulo: string; link?: { href: string; nome: string }; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-3">
        <Titulo id={id}>{titulo}</Titulo>
        {link ? <Link href={link.href} className={acao}>{link.nome}</Link> : null}
      </div>
      {children}
    </section>
  );
}

/** o cartão de quem ainda não tem nada naquela seção (e o dos desafios) */
function Convite({ cor, chamada, destaque, texto, href, botao, segundo }: { cor: "bordo" | "manteiga" | "rosa"; chamada: string; destaque: string; texto: string; href: string; botao: string; segundo?: { href: string; nome: string } }) {
  const escuro = useModoEscuro();
  const tons = {
    bordo: { fundo: "inverso bg-bordo text-creme", estrela: "text-manteiga opacity-20", botao: "bg-manteiga text-[#3b0716]" },
    manteiga: { fundo: "bg-manteiga text-[#3b0716]", estrela: "text-bordo opacity-15", botao: "bg-bordo text-creme" },
    rosa: { fundo: "bg-rosa-claro text-[#3b0716]", estrela: "text-bordo opacity-15", botao: "bg-bordo text-creme" },
    escuro: { fundo: "bg-creme-quente text-tinta", estrela: "text-bordo opacity-20", botao: "bg-bordo text-creme" },
  } as Record<string, { fundo: string; estrela: string; botao: string }>;
  const tom = tons[escuro ? "escuro" : cor];
  return (
    <div className={`relative flex flex-col gap-2 overflow-hidden rounded-[22px] p-4 font-sans ${tom.fundo}`}>
      <p className="relative font-sans text-[20px] font-semibold leading-[1.25]">{chamada} {destaque}</p>
      <p className="relative text-[13px] leading-[1.45] opacity-80">{texto}</p>
      <div className="relative flex flex-wrap items-center gap-2 pt-1.5">
        <Link href={href} className={`inline-flex min-h-11 items-center rounded-full px-5 text-[13px] font-bold ${tom.botao}`}>{botao}</Link>
        {segundo ? <Link href={segundo.href} className="inline-flex min-h-11 items-center rounded-full border border-current/40 px-5 text-[13px] font-bold">{segundo.nome}</Link> : null}
      </div>
    </div>
  );
}

type CorredorResumo = { id: string; pessoa: PessoaResumo | null; nome: string; pct: number | null; rotulo: string; souEu: boolean };

/** A mesma ideia da pista de dentro, em duas raias no máximo. */
function PistaCompacta({ corredores }: { corredores: CorredorResumo[] }) {
  const conhecidos = corredores.filter((p): p is CorredorResumo & { pct: number } => p.pct !== null)
    .sort((a, b) => a.pct - b.pct || Number(b.souEu) - Number(a.souEu));
  type Posto = { pct: number; raia: number; pessoas: typeof conhecidos };
  const postos: Posto[] = [];
  for (const p of conhecidos) {
    const raias = [0, 1];
    const livre = raias.find(r => !postos.some(x => x.raia === r && Math.abs(x.pct - p.pct) < 19));
    if (livre !== undefined) postos.push({ pct: p.pct, raia: livre, pessoas: [p] });
    else {
      const perto = postos.reduce((a, b) => Math.abs(a.pct - p.pct) <= Math.abs(b.pct - p.pct) ? a : b);
      perto.pessoas.push(p);
    }
  }
  const minha = corredores.find(p => p.souEu);
  const outros = corredores.filter(p => !p.souEu);
  return (
    <div className="min-w-0 rounded-[13px] bg-creme-quente/80 px-3 pt-1 pb-2">
      <div className="relative mx-3 mr-6 h-[57px]" aria-hidden="true">
        <span className="absolute inset-x-0 top-[27px] border-t-2 border-dashed border-linha" />
        <span className="absolute left-0 top-[27px] h-0.5 rounded-full bg-bordo" style={{ width: `${minha?.pct ?? 0}%` }} />
        {postos.map((posto, i) => {
          const representante = posto.pessoas.find(p => p.souEu) ?? posto.pessoas[0];
          return <span key={i} title={posto.pessoas.map(p => `${p.nome}: ${p.rotulo}`).join(" · ")} className="absolute -translate-x-1/2" style={{ left: `${representante.pct}%`, top: posto.raia ? 32 : 0 }}>
            <span className={`absolute left-1/2 h-1.5 w-px -translate-x-1/2 bg-bordo/50 ${posto.raia ? "-top-1.5" : "-bottom-1.5"}`} />
            <span className={`relative block rounded-full border-2 bg-creme-quente shadow-sm ${representante.souEu ? "border-bordo" : "border-linha"}`}><Avatar pessoa={representante.pessoa} tamanho={22} /></span>
            {posto.pessoas.length > 1 ? <span className="absolute -right-2.5 -top-1 grid min-w-4 place-items-center rounded-full border border-linha bg-creme-quente px-0.5 text-[9px] font-bold leading-4 text-bordo">+${posto.pessoas.length - 1}</span> : null}
          </span>;
        })}
        <span className="absolute -right-6 top-[28px] -translate-y-1/2 text-bordo"><Estrela className="size-4" /></span>
      </div>
      <div className="grid min-h-[32px] grid-cols-2 content-start gap-x-3 gap-y-1 text-[11px] leading-tight tabular-nums">
        {[...(minha ? [minha] : []), ...outros.slice(0, 2)].map(p => <span key={p.id} className="flex min-w-0 items-center gap-1"><span className="truncate text-cinza">{p.nome}</span><b className="ml-auto whitespace-nowrap font-semibold text-bordo">{p.rotulo}</b></span>)}
        {outros.length > 2 ? <span className="text-right text-cinza">+${outros.length - 2} ${outros.length - 2 === 1 ? "pessoa" : "pessoas"}</span> : null}
      </div>
      <span className="sr-only">{corredores.map(p => `${p.nome}: ${p.rotulo}`).join("; ")}</span>
    </div>
  );
}

/** Resumo de leitura: o acompanhamento completo e a conversa ficam dentro. */
function Dupla({ l, eu, recados }: { l: Coread; eu: string; recados: number }) {
  const cor = acentoDaCapa(useCorDaCapa(l.livro.capa));
  const escuro = useModoEscuro();
  const total = totalDe(l);
  const minha = l.pessoas.find(p => p.usuario_id === eu);
  const outras = naLeitura(l).filter(p => p.usuario_id !== eu);
  const primeiro = (p: (typeof outras)[number]) => nomeDe(p.pessoa).split(" ")[0];
  const nomes = outras.length > 1 ? `${primeiro(outras[0])} e mais ${outras.length - 1}` : outras.length ? primeiro(outras[0]) : null;
  const titulo = tituloLimpo(l.livro.titulo);
  if (!minha) return null;
  const leitores: CorredorResumo[] = [minha, ...outras].map((p, i) => {
    const pct = p.terminou || total > 0 || p.pagina === 0 ? pctDe(p, total) : null;
    return { id: p.usuario_id, pessoa: p.pessoa, nome: i === 0 ? "você" : primeiro(p), pct, souEu: i === 0, rotulo: pct === null ? `p. ${p.pagina}` : `${pct}%` };
  });

  return (
    <li className="min-w-0">
      <Link href={`/co-read/${l.id}`} style={{ backgroundColor: escuro ? "var(--color-creme-quente)" : `color-mix(in srgb, ${cor} 15%, var(--color-creme-quente))`, borderColor: escuro ? "var(--color-linha)" : `color-mix(in srgb, ${cor} 42%, var(--color-linha))` }} className="group flex h-full flex-col gap-2 rounded-[20px] border p-3 text-ameixa transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo">
        <div className="flex min-w-0 items-center gap-3">
          <CapaAuto livro={l.livro} className="w-[48px] rounded-[4px] sm:w-[52px]" />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 font-sans text-[16px] font-semibold leading-[1.15] [overflow-wrap:anywhere] [html[data-modo=escuro]_&]:text-bordo">{titulo}</p>
            {l.nome?.trim() && l.nome !== l.livro.titulo ? <p className="mt-1 truncate text-[11px] text-cinza">{l.nome}</p> : null}
            <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-cinza">
              {outras.length ? <AvataresDoResumo pessoas={outras.map(p => p.pessoa)} /> : null}
              <span className="min-w-0 truncate">{nomes ? `com ${nomes}` : "aguardando companhia"}</span>
            </div>
          </div>
        </div>
        <PistaCompacta corredores={leitores} />
        <div className="mt-auto flex min-w-0 items-center justify-between gap-2 text-[12px] leading-tight">
          <span className="font-bold text-bordo">{recados > 0 ? `${recados} ${recados === 1 ? "recado novo" : "recados novos"}` : "abrir leitura"}</span>
          <span className="ml-auto text-right text-cinza">{l.prazo ? `até ${dataCurta(l.prazo)}` : null}</span>
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-bordo text-[19px] leading-none [color:var(--color-creme-quente)]">›</span>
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

/** Resumo do clube — a cor escolhida no clube veste o cartão inteiro. */
function Clube({ c, eu, marcas, pessoas }: { c: ResumoClube; eu: string | null | undefined; marcas: Progresso[] | null; pessoas: Map<string, PessoaResumo> }) {
  const escuro = useModoEscuro();
  const n = c.membros.length;
  const identidade = estiloDaIdentidade(lerIdentidade(c.identidade), escuro);
  const atual = c.lendo;
  const sugestoes = c.sugestoes;
  const tituloLivro = atual ? tituloLimpo(atual.livro.titulo) : null;
  const corredores: CorredorResumo[] = atual && marcas ? c.membros.map(id => {
    const p = marcas.find(m => m.clube_livro_id === atual.id && m.usuario_id === id);
    const total = atual.livro.paginas ?? 0;
    const pct = p?.status === "terminei" ? 100 : !p || p.status === "nao_comecei" ? 0 : p.unidade === "pagina" && p.numero != null && total > 0 ? Math.max(0, Math.min(99, Math.round(p.numero / total * 100))) : null;
    const pessoa = pessoas.get(id) ?? null;
    const rotulo = pct !== null ? `${pct}%` : p?.numero != null ? `${p.unidade === "capitulo" ? "cap." : "p."} ${p.numero}` : "lendo";
    return { id, pessoa, nome: id === eu ? "você" : nomeDe(pessoa).split(" ")[0], pct, rotulo, souEu: id === eu };
  }).sort((a, b) => Number(b.souEu) - Number(a.souEu) || (b.pct ?? -1) - (a.pct ?? -1)) : [];
  const chamada = atual ? "abrir clube" : sugestoes ? (c.escolha === "votacao" ? "ver votação" : "ver sugestões") : "abrir clube";
  return (
    <li className="min-w-0">
      <Link href={`/clubes/${c.id}`} style={escuro ? { ...identidade, "--color-bordo": "#FBDB91", "--club-primary": "#FBDB91", "--club-claro": "#262218", "--color-rosa-claro": "#3B362C", "--color-rosa-fundo": "#262218" } as React.CSSProperties : identidade} className="flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-[color-mix(in_srgb,var(--club-primary)_30%,var(--color-linha))] bg-creme-quente text-ameixa transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo">
        <div className="flex min-w-0 items-center gap-2.5 bg-[var(--club-claro)] px-3 py-2">
          <span className="shrink-0 rounded-full border-2 border-creme-quente bg-creme-quente shadow-sm"><IconeDoClube foto={c.foto} nome={c.nome} tamanho={32} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-sans text-[16px] font-semibold leading-tight text-bordo">{c.nome}</p>
            <p className="text-[11px] text-cinza">{n} {n === 1 ? "membro" : "membros"}</p>
          </div>
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-creme-quente text-[19px] leading-none text-bordo">›</span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-3">
          {atual ? (
            <div className="flex min-w-0 items-center gap-3">
              <CapaAuto livro={atual.livro} className="w-[44px] rounded-[4px] sm:w-[48px]" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-sans text-[15px] font-semibold leading-[1.15] [overflow-wrap:anywhere] [html[data-modo=escuro]_&]:text-bordo">{tituloLivro}</p>
                <p className="mt-1 text-[11px] text-cinza">{atual.prazo ? `leitura até ${dataCurta(atual.prazo)}` : "leitura em andamento"}</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 items-center gap-3 rounded-[12px] bg-[color-mix(in_srgb,var(--club-claro)_42%,var(--color-creme-quente))] p-2.5">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--club-claro)] text-bordo">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 6C9.5 4.3 6.6 4 4 4.6v13.2c2.6-.6 5.5-.3 8 1.4 2.5-1.7 5.4-2 8-1.4V4.6C17.4 4 14.5 4.3 12 6ZM12 6v13.2"/></svg>
              </span>
              <div className="min-w-0">
                <p className="font-sans text-[15px] font-semibold leading-tight">{sugestoes ? `${sugestoes} ${sugestoes === 1 ? "sugestão" : "sugestões"} de leitura` : "sem livro escolhido"}</p>
                {sugestoes > 0 && c.escolha === "votacao" ? <p className="mt-1 text-[12px] text-cinza">{c.votaram} de {n} votaram</p> : null}
              </div>
            </div>
          )}
          {corredores.length ? <div className="rounded-[14px] bg-[color-mix(in_srgb,var(--club-claro)_55%,var(--color-creme-quente))] p-1"><PistaCompacta corredores={corredores} /></div> : null}
          {atual && marcas === null ? <p className="text-[12px] text-cinza">progresso indisponível</p> : null}
          <p className="mt-auto text-[12px] font-bold text-bordo">{chamada}</p>
        </div>
      </Link>
    </li>
  );
}

function Clubes() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const clubes = await meusClubes();
    const ativos = clubes.filter(c => c.lendo);
    const [marcas, pessoas] = await Promise.all([
      progressoDoClube(ativos.flatMap(c => c.lendo ? [c.lendo.id] : [])).catch(() => null),
      ativos.length ? pessoasPorId([...new Set(ativos.flatMap(c => c.membros))]).catch(() => new Map<string, PessoaResumo>()) : Promise.resolve(new Map<string, PessoaResumo>()),
    ]);
    return { clubes, marcas, pessoas };
  }, [eu]);
  const clubes = consulta.dados?.clubes ?? [];
  return (
    <Secao id="clubes" titulo="clubes" link={clubes.length ? { href: "/clubes/novo", nome: "novo clube" } : undefined}>
      {consulta.erro ? <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /> : consulta.carregando && !consulta.dados ? (
        <div aria-busy className="h-[76px] animate-pulse rounded-[18px] bg-creme-quente" />
      ) : clubes.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">{clubes.map((c) => <Clube key={c.id} c={c} eu={eu} marcas={consulta.dados?.marcas ?? null} pessoas={consulta.dados?.pessoas ?? new Map<string, PessoaResumo>()} />)}</ul>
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
  const disponiveis = (dados?.desafios ?? []).filter(d => ["ativo","agendado"].includes(prazoDoDesafio(d)));
  const meus = disponiveis.filter(d => dados?.participo.has(d.id) && !dados.participantes.some(p => p.desafio_id === d.id && p.usuario_id === eu && p.concluido_em));
  const clubes = disponiveis.filter(d => !dados?.participo.has(d.id) && d.clube_id);
  const card = (d: typeof disponiveis[number]) => <li key={d.id}><CartaoDesafio d={d} pessoas={dados?.participantes.filter(p => p.desafio_id === d.id) ?? []} livros={livros} eu={eu} participo={!!dados?.participo.has(d.id)} /></li>;
  return <Secao id="desafios" titulo="desafios" link={{ href: "/desafios/novo", nome: "criar" }}>
    {consulta.erro ? <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /> : !dados ? <div aria-busy className="h-24 animate-pulse rounded-[20px] bg-creme-quente" /> : <>
      <p className="mb-2 text-[13px] font-semibold leading-tight text-cinza">seus desafios</p>{meus.length ? <ul className="grid gap-2">{meus.map(card)}</ul> : <Convite cor="bordo" chamada="participe de" destaque="desafios" texto="escolha um modelo e chame seus amigos" href="/desafios/novo" botao="criar desafio" segundo={{ href: "/desafios", nome: "ver desafios" }} />}
      {clubes.length ? <><p className="mt-4 mb-2 text-[13px] font-semibold text-cinza">dos seus clubes</p><ul className="grid gap-2">{clubes.map(card)}</ul></> : null}
      <Link href="/desafios" className="flex min-h-11 items-center text-[13px] font-semibold text-bordo">ver todos os desafios e entrar com código ›</Link>
    </>}
  </Secao>;
}
export function Juntos() {
  return (
    <AppShell aba="juntos">
      <div className="mx-auto w-full max-w-[760px] font-sans px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-8 lg:max-w-[1120px] lg:px-10 lg:pt-8">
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
