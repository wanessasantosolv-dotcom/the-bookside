"use client";
import { diaLocal } from "@/lib/datas";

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
import { tituloLimpo } from "@/lib/titulo-limpo";
import { useCapaDoLivro } from "@/lib/catalogo";

/* juntos: o que se faz com mais gente. em dupla, clubes e desafios. */

/** Cores da capa traduzidas para a paleta Bookside, sem mudar a cor do texto. */

function AvataresDoResumo({ pessoas }: { pessoas: (PessoaResumo | null)[] }) {
  return <span aria-hidden className="flex shrink-0 items-center -space-x-2">
    {pessoas.slice(0, 3).map((p, i) => <span key={i} className="rounded-full border-2 border-creme-quente bg-creme-quente"><Avatar pessoa={p} tamanho={20} /></span>)}
    {pessoas.length > 3 ? <span className="grid h-6 min-w-6 place-items-center rounded-full border-2 border-creme-quente bg-creme-quente px-1 text-[11px] font-bold text-bordo">+{pessoas.length - 3}</span> : null}
  </span>;
}

const acao = "flex min-h-11 items-center text-[13px] font-bold text-bordo";

function Secao({ id, titulo, link, sub, children }: { sub?: boolean; id: string; titulo: string; link?: { href: string; nome: string }; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-3">
        <Titulo id={id} nivel={sub ? "sub" : "bloco"}>{titulo}</Titulo>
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
    <div className={`relative flex flex-col gap-2 overflow-hidden rounded-[24px] p-4 font-sans ${tom.fundo}`}>
      <p className="relative font-sans text-[20px] font-semibold leading-[1.25]">{chamada} {destaque}</p>
      <p className="relative text-[13px] leading-[1.45] opacity-80">{texto}</p>
      <div className="relative flex flex-wrap items-center gap-2 pt-2">
        <Link href={href} className={`inline-flex min-h-11 items-center rounded-full px-5 text-[13px] font-bold ${tom.botao}`}>{botao}</Link>
        {segundo ? <Link href={segundo.href} className="inline-flex min-h-11 items-center rounded-full border border-current/40 px-5 text-[13px] font-bold">{segundo.nome}</Link> : null}
      </div>
    </div>
  );
}

type CorredorResumo = { id: string; pessoa: PessoaResumo | null; nome: string; pct: number | null; rotulo: string; souEu: boolean };

/*
 * Os cards de Juntos têm a capa do livro como protagonista: ela aparece grande e
 * inclinada, e uma versão desfocada dela tinge o fundo. No modo claro o fundo é
 * lavado no creme do app; no escuro, a capa escurecida faz o fundo e o texto fica claro.
 */
function FundoDaCapa({ livro, escuro }: { livro: { id: string; titulo: string; autor: string; capa?: string }; escuro: boolean }) {
  const capa = useCapaDoLivro(livro);
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] [transform:translateZ(0)] [-webkit-mask-image:-webkit-radial-gradient(white,black)]">
      {capa ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={capa} alt="" className={`absolute -inset-10 size-[calc(100%+80px)] max-w-none object-cover blur-[26px] ${escuro ? "brightness-[.5] saturate-[1.2]" : "saturate-[1.1]"}`} />
      ) : null}
      <span className="absolute inset-0" style={{ background: escuro ? "linear-gradient(160deg, rgba(20,10,14,.25), rgba(20,10,14,.55))" : "linear-gradient(160deg, rgba(252,249,242,.72), rgba(252,249,242,.9))" }} />
    </span>
  );
}

/** a faixa de vidro: quem está onde no livro */
function FaixaDeLeitura({ corredores, escuro }: { corredores: CorredorResumo[]; escuro: boolean }) {
  const eu = corredores.find((p) => p.souEu);
  const vidro = escuro ? "bg-white/12 backdrop-blur-md" : "bg-white/70";
  if (corredores.length === 2) {
    return (
      <div className={`grid grid-cols-2 gap-3 rounded-2xl px-3 py-3 ${vidro}`}>
        {corredores.map((p) => (
          <div key={p.id} className="min-w-0">
            <div className="flex justify-between gap-2 text-[12px]"><span className={`truncate ${escuro ? "opacity-85" : "text-cinza"}`}>{p.nome}</span><b className={escuro ? "" : "text-bordo"}>{p.rotulo}</b></div>
            <div className={`mt-2 h-1.5 rounded-full ${escuro ? "bg-white/20" : "bg-linha"}`}><div className={`h-full rounded-full ${escuro ? "bg-white" : "bg-bordo"}`} style={{ width: `${p.pct ?? 0}%` }} /></div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={`flex items-center gap-3 rounded-2xl px-3 py-3 ${vidro}`}>
      <span className="flex flex-none">{corredores.slice(0, 4).map((p, i) => <span key={p.id} className={`rounded-full border-2 ${escuro ? "border-white/80" : "border-creme-quente"}`} style={{ marginLeft: i ? -8 : 0 }}><Avatar pessoa={p.pessoa} tamanho={22} /></span>)}</span>
      <span className={`relative h-1.5 min-w-0 flex-1 rounded-full ${escuro ? "bg-white/20" : "bg-linha"}`} title={corredores.map((p) => `${p.nome}: ${p.rotulo}`).join(" · ")}>
        {corredores.map((p) => p.pct === null ? null : <i key={p.id} className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_2px_#fff] ${p.souEu ? "bg-bordo" : escuro ? "bg-white/70" : "bg-cinza/60"}`} style={{ left: `${p.pct}%` }} />)}
      </span>
      {eu ? <b className={`flex-none text-[12px] ${escuro ? "" : "text-bordo"}`}>você {eu.rotulo}</b> : null}
      <span className="sr-only">{corredores.map((p) => `${p.nome}: ${p.rotulo}`).join("; ")}</span>
    </div>
  );
}

/** os títulos dos cards ficam na Fraunces (a regra global deixaria em Manrope) */
const SERIFA = { fontFamily: "var(--font-fraunces), Georgia, serif" } as const;

const capaGrande = "w-[84px] -rotate-3 rounded-[4px] shadow-[0_14px_24px_-12px_rgba(43,20,32,.6)] sm:w-[92px]";

/** Resumo de leitura: o acompanhamento completo e a conversa ficam dentro. */
function Dupla({ l, eu, recados }: { l: Coread; eu: string; recados: number }) {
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
      <Link href={`/co-read/${l.id}`} className={`relative flex h-full min-h-[236px] flex-col overflow-hidden rounded-[24px] border transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo ${escuro ? "border-white/10 text-[#fbf3ea]" : "border-linha text-ameixa"}`}>
        <FundoDaCapa livro={l.livro} escuro={escuro} />
        <div className="relative flex flex-1 gap-4 p-4">
          <CapaAuto livro={l.livro} className={capaGrande} />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex min-w-0 items-center gap-2">
              {outras.length ? <AvataresDoResumo pessoas={outras.map(p => p.pessoa)} /> : null}
              <span className={`min-w-0 truncate text-[12px] font-extrabold ${escuro ? "" : "text-bordo"}`}>{nomes ? `você e ${nomes}` : "aguardando companhia"}</span>
            </div>
            <p style={SERIFA} className="mt-3 line-clamp-3 text-[22px] leading-[1.08] font-semibold [overflow-wrap:anywhere]">{titulo}</p>
            <p className={`mt-1 truncate text-[12px] ${escuro ? "opacity-95" : "text-cinza"}`}>{[l.livro.autor, l.prazo ? `até ${dataCurta(l.prazo)}` : ""].filter(Boolean).join(" · ")}</p>
            <span className={`mt-auto self-start rounded-full px-3 py-1 text-[12px] font-bold ${recados > 0 ? "bg-bordo [color:var(--color-creme-quente)]" : escuro ? "bg-white/15" : "bg-white/75 text-bordo"}`}>{recados > 0 ? `${recados} ${recados === 1 ? "recado novo" : "recados novos"}` : "abrir leitura ›"}</span>
          </div>
        </div>
        <div className="relative px-3 pb-3"><FaixaDeLeitura corredores={leitores} escuro={escuro} /></div>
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
    <section aria-label="suas leituras" className="min-w-0">
      <div className="mb-4 flex min-h-9 items-center justify-between gap-3"><Titulo nivel="bloco">ler com amigos</Titulo>{consulta.dados?.abertas.length ? <Link href="/co-read/novo" className={acao}>nova leitura</Link> : null}</div>
      <ConvitesDoInicio className="mb-2" horizontal />
      {consulta.erro ? <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /> : !consulta.dados || !eu ? (
        <div aria-busy className="h-[76px] animate-pulse rounded-[16px] bg-creme-quente" />
      ) : consulta.dados.abertas.length ? (
        <FileiraLeituras quantidade={consulta.dados.abertas.length} label="Suas leituras em andamento">{consulta.dados.abertas.map((l) => <Dupla key={l.id} l={l} eu={eu} recados={novos(l.id)} />)}</FileiraLeituras>
      ) : (
        <Convite cor="manteiga" chamada="leia" destaque="junto" texto="escolha um livro, convide amigos ou abra a leitura para a comunidade" href="/co-read/novo" botao="nova leitura" />
      )}
      <Link href="/co-read?aba=convites" className="flex min-h-11 items-center text-[12px] text-cinza">entrar numa leitura com código</Link>
    </section>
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
  const cor = identidade["--club-primary" as keyof typeof identidade] as string | undefined;
  return (
    <li className="min-w-0">
      <Link href={`/clubes/${c.id}`} style={escuro ? { ...identidade, color: "#fbf3ea" } : identidade} className={`relative flex h-full min-h-[236px] flex-col overflow-hidden rounded-[24px] border transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo ${atual ? (escuro ? "border-white/10 text-[#fbf3ea]" : "border-linha text-ameixa") : escuro ? "border-white/10 bg-[color-mix(in_srgb,var(--club-primary)_18%,#171512)] text-[#fbf3ea]" : "border-[color-mix(in_srgb,var(--club-primary)_25%,var(--color-linha))] bg-[color-mix(in_srgb,var(--club-claro)_55%,var(--color-creme-quente))] text-ameixa"}`}>
        {atual ? <FundoDaCapa livro={atual.livro} escuro={escuro} /> : null}
        <div className="relative flex min-w-0 items-center gap-2 px-4 pt-4">
          <span className="flex-none rounded-full border-2 border-white/80"><IconeDoClube foto={c.foto} nome={c.nome} tamanho={24} /></span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold" style={escuro ? undefined : { color: cor }}>{c.nome}</span>
          <span className={`flex-none text-[12px] ${escuro ? "opacity-95" : "text-cinza"}`}>{n} {n === 1 ? "membro" : "membros"}</span>
        </div>
        {atual ? (
          <>
            <div className="relative flex flex-1 gap-4 px-4 pt-3 pb-4">
              <CapaAuto livro={atual.livro} className={capaGrande} />
              <div className="flex min-w-0 flex-1 flex-col">
                <p style={SERIFA} className="line-clamp-3 text-[22px] leading-[1.08] font-semibold [overflow-wrap:anywhere]">{tituloLivro}</p>
                <p className={`mt-1 truncate text-[12px] ${escuro ? "opacity-95" : "text-cinza"}`}>{atual.livro.autor}</p>
                <span className={`mt-auto self-start rounded-full px-3 py-1 text-[12px] font-bold ${escuro ? "bg-white/15" : "bg-white/75"}`} style={escuro ? undefined : { color: cor }}>{atual.prazo ? (atual.prazo.slice(0, 10) < diaLocal() ? "o prazo passou" : `até ${dataCurta(atual.prazo)}`) : "lendo agora"}</span>
              </div>
            </div>
            <div className="relative px-3 pb-3">
              {corredores.length ? <FaixaDeLeitura corredores={corredores} escuro={escuro} /> : marcas === null ? <p className="px-1 text-[12px] opacity-75">progresso indisponível</p> : null}
            </div>
          </>
        ) : (
          <div className="relative flex flex-1 flex-col px-4 pt-3 pb-4">
            <div className="flex flex-1 items-center gap-4">
              {c.sugeridos.length ? (
                <span aria-hidden className="relative h-[104px] w-[124px] flex-none">
                  {c.sugeridos.slice(0, 3).map((s, i) => (
                    <span key={s.id} className="absolute top-0 w-[58px]" style={{ left: i * 33, top: [8, 0, 10][i], transform: `rotate(${[-8, 1, 9][i]}deg)` }}>
                      <CapaAuto livro={s.livro} className="w-full rounded-[4px] shadow-[0_10px_18px_-10px_rgba(43,20,32,.6)]" />
                    </span>
                  ))}
                </span>
              ) : (
                <span aria-hidden className={`grid size-14 flex-none place-items-center rounded-full ${escuro ? "bg-white/15" : "bg-[var(--club-claro)]"}`} style={escuro ? undefined : { color: cor }}>
                  <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 6C9.5 4.3 6.6 4 4 4.6v13.2c2.6-.6 5.5-.3 8 1.4 2.5-1.7 5.4-2 8-1.4V4.6C17.4 4 14.5 4.3 12 6ZM12 6v13.2"/></svg>
                </span>
              )}
              <div className="min-w-0 flex-1">
                <span className={`inline-block rounded-full px-3 py-1 text-[12px] font-bold ${escuro ? "bg-white/15" : "bg-white/80"}`} style={escuro ? undefined : { color: cor }}>{sugestoes ? (c.escolha === "votacao" ? "votação aberta" : "sugestões abertas") : "sem livro ainda"}</span>
                <p style={SERIFA} className="mt-2 text-[22px] leading-[1.08] font-semibold">{sugestoes ? <>qual vai ser <em className="font-normal" style={escuro ? undefined : { color: cor }}>o próximo?</em></> : <>escolham <em className="font-normal" style={escuro ? undefined : { color: cor }}>o primeiro livro</em></>}</p>
                {sugestoes ? <p className={`mt-1 text-[12px] ${escuro ? "opacity-95" : "text-cinza"}`}>{sugestoes} {sugestoes === 1 ? "sugestão" : "sugestões"}{c.escolha === "votacao" ? ` · ${c.votaram} de ${n} votaram` : ""}</p> : null}
              </div>
            </div>
            <span className={`mt-3 flex h-11 items-center justify-center rounded-full text-[15px] font-extrabold ${escuro ? "bg-[#fbf3ea] text-[#2b2527]" : "text-white"}`} style={escuro ? undefined : { background: cor }}>
              {sugestoes ? (c.escolha === "votacao" ? "votar" : "ver sugestões") : "sugerir um livro"}
            </span>
          </div>
        )}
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
        <div aria-busy className="h-[76px] animate-pulse rounded-[16px] bg-creme-quente" />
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
    {consulta.erro ? <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /> : !dados ? <div aria-busy className="h-24 animate-pulse rounded-[16px] bg-creme-quente" /> : <>
      <p className="mb-2 text-[13px] font-semibold leading-tight text-cinza">seus desafios</p>{meus.length ? <ul className="grid gap-2">{meus.map(card)}</ul> : <Convite cor="bordo" chamada="participe de" destaque="desafios" texto="escolha um modelo e chame seus amigos" href="/desafios/novo" botao="criar desafio" segundo={{ href: "/desafios", nome: "ver desafios" }} />}
      {clubes.length ? <><p className="mt-4 mb-2 text-[13px] font-semibold text-cinza">dos seus clubes</p><ul className="grid gap-2">{clubes.map(card)}</ul></> : null}
      <Link href="/desafios" className="flex min-h-11 items-center text-[13px] font-semibold text-bordo">ver todos os desafios e entrar com código ›</Link>
    </>}
  </Secao>;
}
export function Juntos() {
  return (
    <AppShell aba="juntos">
      <div data-topo-proprio className="largura-app mx-auto w-full max-w-[760px] font-sans px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-8 lg:max-w-[1120px] lg:px-10 lg:pt-8">
        <Titulo nivel="tela" className="mb-3">juntos</Titulo>
        <ComConta>
          <div className="space-y-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10 lg:space-y-0">
            <div className="min-w-0 space-y-5 lg:space-y-8">
              <div className="space-y-4"><MinhasLeituras /><LeiturasPublicas /></div>
              <Clubes />
            </div>
            <Desafios />
          </div>
        </ComConta>
      </div>
    </AppShell>
  );
}
