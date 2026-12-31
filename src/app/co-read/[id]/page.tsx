"use client";

import { avisar, confirmar } from "@/components/ui/Confirmacao";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { CampoComMencoes, TextoComMencoes } from "@/components/comunidade/Mencoes";

import {
  Titulo,
} from "@/components/ui/Titulo";
import Link from "next/link";
import { DestinoDaLeitura } from "@/components/leituras/DestinoDaLeitura";
import { paginaNaEdicao } from "@/lib/jornada-leitura";
import {
  livroNaEstante,
} from "@/lib/identidade-livro";
import {
  dadosDoTermino,
  PerguntaTermino,
  type Termino,
} from "@/components/PerguntaTermino";
import {
  useParams,
  useRouter,
} from "next/navigation";
import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  AppShell,
} from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { useBloco, useFundoDaCapa } from "@/components/ui/TelaCheia";
import {
  ComConta,
  ErroOuFalta,
} from "@/components/social/Estados";
import {
  Avatar,
} from "@/components/social/Pessoas";
import {
  Voltar,
} from "@/components/Voltar";
import {
  CartaoConvite,
  botaoPrincipal,
  botaoSecundario,
  useCompartilharConvite,
} from "@/components/coread/Convite";
import {
  Envelope,
  IconeReacao,
  REACOES,
  nomeDaReacao,
  ordemDasLeitoras,
} from "@/components/coread/Marca";
import { EscolhaDeSpoiler } from "@/components/Spoiler";
import { MarcadoresSpoiler, ResumoSpoiler } from "@/components/leituras/SpoilersNaPista";
import { marcosCoread, type AlvoSpoiler, type MarcoSpoiler } from "@/lib/conversa";
import { Cadeado, ConversaBloqueada, OrdemConversa, useAtualizarConversa } from "@/components/leituras/ConversaLeitura";
import { topicosDaConversa } from "@/lib/conversa";
import {
  type Coread,
  concluidaPorTodas,
  diasAte,
  encerrada,
  naLeitura,
  pctDe,
  totalDe,
} from "@/components/coread/calculos";
import {
  aceitarConvite,
  apagarLeitura,
  apagarRecado,
  atualizarMinhaPagina,
  definirPaginasDaLeitura,
  desfazerConvite,
  desfazerReacao,
  encerrarLeitura,
  mandarRecado,
  marcarVisto,
  minhasLeiturasJuntas,
  sincronizarInscricoesCoread,
  pausar,
  reacoesDe,
  reagir,
  recadosDe,
  recadosGuardados,
  recusarConvite,
  sairDaLeitura,
  type Reacao,
  type Recado,
  type TipoReacao,
} from "@/lib/lerjunto";
import {
  usePerfil,
} from "@/lib/perfil-store";
import {
  nomeDe,
  pessoasPorId,
  quandoFoi,
  useConsulta,
  useMeuId,
  type PessoaResumo,
} from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/* ───────── pequenos pedaços ───────── */
function SeletorReacao({ onEscolher, fechar }: { onEscolher: (t: TipoReacao) => void; fechar: () => void }) {
  return (
    <div role="menu" className="absolute z-30 mt-2 w-[min(220px,65vw)] rounded-[8px] border border-linha bg-papel p-2 shadow-[0_12px_30px_-14px_rgba(43,20,32,.4)]">
      {REACOES.map((r) => (
        <button
          key={r.id}
          role="menuitem"
          type="button"
          onClick={() => {
            onEscolher(r.id);
            fechar();
          }}
          className="flex w-full items-center gap-3 rounded-[4px] px-3 py-2 text-left text-[13px] text-ameixa hover:bg-linha/50"
        >
          <IconeReacao tipo={r.id} tamanho={20} />
          {r.nome}
        </button>
      ))}
    </div>
  );
}

/* ───────── a leitura ───────── */
function Leitura() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const eu = useMeuId();
  const meusLivros = usePerfil((s) => s.livros);
  const [criada,setCriada] = useState(false);
  const [alvo, setAlvo] = useState<AlvoSpoiler | null>(null);
  useEffect(() => setAlvo(null), [id]);
  const escolherMarco = (m: MarcoSpoiler) => {
    setAlvo(v => ({ pagina: m.pagina, bloqueado: m.bloqueado, vez: (v?.vez ?? 0) + 1 }));
    requestAnimationFrame(() => document.getElementById("conversa-leitura")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  useEffect(()=>{setCriada(new URLSearchParams(window.location.search).get("criada")==="1")},[]);

  const consulta = useConsulta(async () => {
    const todas = (await minhasLeiturasJuntas()) as Coread[];
    const l = todas.find((x) => x.id === id) ?? null;
    if (!l) return { l: null, recados: [] as Recado[], reacoes: [] as Reacao[], guardados: [] as { pagina: number; quantas: number }[], convidante: null as PessoaResumo | null };
    const minha = l.pessoas.find((p) => p.usuario_id === eu);
    if (minha?.estado === "convidada") {
      const c = await pessoasPorId([minha.convidada_por ?? l.criado_por]);
      return { l, recados: [], reacoes: [], guardados: [], convidante: c.get(minha.convidada_por ?? l.criado_por) ?? null };
    }
    const [recados, reacoes, guardados] = await Promise.all([recadosDe(id), reacoesDe(id), recadosGuardados(id, true).catch(() => null)]);
    return { l, recados, reacoes, guardados, convidante: null };
  }, [id, eu]);

  const l = consulta.dados?.l ?? null;
  useAtualizarConversa(consulta.recarregar, !!l);
  const minha = l?.pessoas.find((p) => p.usuario_id === eu);
  const daEstante = l ? livroNaEstante(meusLivros, l.livro) : undefined;

  useEffect(() => {
    if (l) marcarVisto(l.id);
  }, [l]);

  const estadoMinha = minha?.estado;
  useEffect(() => {
    if (id && eu && estadoMinha !== "convidada") void sincronizarInscricoesCoread(id).catch(() => {});
  }, [id, eu, estadoMinha]);

  if (consulta.erro) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  if (!consulta.dados) return <Carregamento painel texto="abrindo a leitura…" forma="livro"/>;
  if (!l || !minha)
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <Envelope tamanho={70} />
        <p className="mt-4 font-accent text-[24px] italic">essa leitura não está disponível</p>
        <p className="mt-1 text-[15px] text-tinta-suave">ela pode ter sido apagada, ou você não faz parte dela.</p>
        <Link href="/juntos" className={`${botaoSecundario} mt-5`}>
          voltar à leitura compartilhada
        </Link>
      </div>
    );

  if (minha.estado === "convidada")
    return <ConvitePendente l={l} deQuem={consulta.dados.convidante} onAceitou={consulta.recarregar} onRecusou={() => router.push("/co-read?aba=convites")} />;

  const { recados, reacoes, guardados } = consulta.dados;
  const marcos = marcosCoread(recados, guardados, eu, minha.terminou ? Infinity : minha.pagina);
  return <div className="space-y-3">
    <FundoDaCapa capa={l.livro.capa} />
    {criada?<ConviteCriado l={l} fechar={()=>{setCriada(false);const u=new URL(window.location.href);u.searchParams.delete("criada");window.history.replaceState(null,"",u)}}/>:null}
    <Cabecalho l={l} eu={eu} recarregar={consulta.recarregar} marcos={marcos} aoMarco={escolherMarco}>
      <MeuProgresso l={l} eu={eu} recarregar={consulta.recarregar} edicao={daEstante?.paginas}/>
    </Cabecalho>
    <Conversa l={l} eu={eu} recados={recados} reacoes={reacoes} guardados={guardados} recarregar={consulta.recarregar} alvo={alvo} limparAlvo={() => setAlvo(null)}/>
  </div>;
}

/** as cores da capa atrás do começo da página, sumindo no creme */
function FundoDaCapa({ capa }: { capa?: string }) {
  const { css } = useFundoDaCapa(capa);
  return <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[780px] w-screen -translate-x-1/2 [mask-image:linear-gradient(#000_50%,transparent)]"><div className="absolute inset-0" style={{ background: css }} /><div className="absolute inset-0 bg-creme/35" /></div>;
}

function ConviteCriado({l,fechar}:{l:Coread;fechar:()=>void}) {
  const convite=useCompartilharConvite(l);
  return <section className="rounded-[26px] bg-(--bloco) p-5 text-texto-post" aria-label="leitura criada">
    <div className="flex items-start justify-between gap-3"><div><Titulo>tudo pronto para começar</Titulo><p className="mt-1 text-[14px] text-cinza">{l.codigo ? "mande o convite para quem vai ler com você." : "a leitura já está valendo."}</p></div><button type="button" onClick={fechar} className="-mt-2 -mr-2 grid size-11 flex-none place-items-center rounded-full text-[20px] leading-none text-cinza" aria-label="fechar aviso">×</button></div>
    {convite.painel}
    {l.codigo?<div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" className={botaoPrincipal} onClick={convite.compartilhar}>mandar convite</button><button type="button" className={botaoSecundario} onClick={convite.copiarLink}>{convite.copiado==="link"?"link copiado":"copiar link"}</button><span className="ml-1 text-[13px] text-cinza">código <b className="font-semibold tracking-[.12em] text-texto-post">{l.codigo}</b></span></div>:null}
  </section>;
}

/* ───────── convite ainda não aceito ───────── */
function ConvitePendente({ l, deQuem, onAceitou, onRecusou }: { l: Coread; deQuem: PessoaResumo | null; onAceitou: () => void; onRecusou: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const gente = naLeitura(l);
  return (
    <div className="mx-auto max-w-[560px] py-4">
      <CartaoConvite l={l} deQuem={deQuem}>
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            await aceitarConvite(l.id).catch(() => {});
            onAceitou();
          }}
          className={botaoPrincipal}
        >
          aceitar e começar
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            await recusarConvite(l.id).catch(() => {});
            onRecusou();
          }}
          className={botaoSecundario}
        >
          recusar
        </button>
      </CartaoConvite>
      <p className="mt-6 flex items-center gap-2 text-[13px] text-tinta-suave">
        {gente.slice(0, 5).map((p) => (
          <Avatar key={p.usuario_id} pessoa={p.pessoa} tamanho={22} />
        ))}
        <span className="ml-1">
          {gente.length} {gente.length === 1 ? "pessoa já está lendo" : "pessoas já estão lendo"}. a conversa abre quando você aceitar.
        </span>
      </p>
    </div>
  );
}

/* ───────── cabeçalho compartilhado ───────── */
const PISTAS = ["#d89a2b", "#5f8fc0", "#7c8740", "#c77a90", "#8a5a44", "#4f6aa8"];
function Cabecalho({ l, eu, recarregar, marcos, aoMarco, children }: { children: ReactNode; l: Coread; eu: string | null; recarregar: () => void; marcos: MarcoSpoiler[]; aoMarco: (m: MarcoSpoiler) => void }) {
  const router = useRouter();
  const total = totalDe(l);
  const gente = ordemDasLeitoras(l.pessoas.filter((p) => p.estado !== "recusou" as string));
  const minha = l.pessoas.find((p) => p.usuario_id === eu)!;
  const sou = l.criado_por === eu;
  const juntas = concluidaPorTodas(l);
  const fechada = encerrada(l);
  const [menu, setMenu] = useState(false);
  const [destino, setDestino] = useState<"pausar" | "sair" | "excluir" | null>(null);
  const pessoalId = usePerfil((s) => livroNaEstante(s.livros, l.livro)?.id) ?? l.livro.id;
  const convite = useCompartilharConvite(l);
  const prazo = l.prazo ? diasAte(l.prazo) : null;

  const outros = gente.filter((p) => p.usuario_id !== eu).map((p) => nomeDe(p.pessoa).split(" ")[0]);
  const com = outros.length > 3 ? `${outros.slice(0, 2).join(", ")} e mais ${outros.length - 2}` : outros.length > 1 ? `${outros.slice(0, -1).join(", ")} e ${outros.at(-1)}` : outros[0];
  const prazoEscrito = l.prazo && !fechada && prazo !== null ? (prazo > 0 ? `${prazo === 1 ? "falta 1 dia" : `faltam ${prazo} dias`}` : prazo === 0 ? "termina hoje" : "o prazo passou") : null;
  const redondo = "grid size-11 place-items-center rounded-full bg-(--bloco) text-ameixa";
  const item = "flex min-h-12 w-full items-center px-5 text-left text-[15px] font-medium text-texto-post hover:bg-papel";
  return (<>
    <header>
      <div className="absolute top-0 right-0 z-20 flex gap-2">
        {!fechada && l.codigo ? <button type="button" aria-label="chamar mais gente" onClick={convite.compartilhar} className={redondo}><svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="10" cy="8" r="3.6" /><path d="M3.5 19.5c.6-3.4 3.2-5.2 6.5-5.2s5.9 1.8 6.5 5.2M19 8v6M16 11h6" /></svg></button> : null}
        <div className="relative">
          <button type="button" aria-label="mais opções" aria-expanded={menu} onClick={() => setMenu((m) => !m)} className={redondo}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg>
          </button>
              {menu ? (
                <div role="menu" className="absolute right-0 z-30 mt-2 w-[264px] overflow-hidden rounded-[24px] bg-creme-quente py-2 shadow-[0_24px_50px_-20px_rgba(43,20,32,.5)]">
                  {!fechada && l.codigo ? (
                    <>
                      <button role="menuitem" type="button" className={item} onClick={() => (convite.compartilhar(), setMenu(false))}>
                        chamar mais gente
                      </button>
                      <button role="menuitem" type="button" className={item} onClick={() => convite.copiarLink()}>
                        {convite.copiado === "link" ? "link copiado" : `copiar link (${l.codigo})`}
                      </button>
                    </>
                  ) : null}
                  {!fechada && !minha.terminou ? (
                    <button
                      role="menuitem"
                      type="button"
                      className={item}
                      onClick={async () => {
                        setMenu(false);
                        if (minha.estado !== "pausou") { setDestino("pausar"); return; }
                        await pausar(l.id, false).catch(() => avisar("não foi possível retomar. tente de novo."));
                        recarregar();
                      }}
                    >
                      {minha.estado === "pausou" ? "voltar a ler" : "pausar minha leitura"}
                    </button>
                  ) : null}
                  {sou ? (
                    <button
                      role="menuitem"
                      type="button"
                      className={item}
                      onClick={async () => {
                        setMenu(false);
                        if (!l.encerrada_em && !(await confirmar("encerrar a leitura? a conversa e o progresso de vocês continuam guardados.", { sim: "encerrar leitura" }))) return;
                        await encerrarLeitura(l.id, !l.encerrada_em).catch(() => avisar("não foi possível salvar. tente de novo."));
                        recarregar();
                      }}
                    >
                      {l.encerrada_em ? "reabrir leitura" : "encerrar leitura"}
                    </button>
                  ) : null}
                  <button
                    role="menuitem"
                    type="button"
                    className={item}
                    onClick={async () => {
                      setMenu(false);
                      setDestino("sair");
                    }}
                  >
                    sair da leitura
                  </button>
                  {sou ? (
                    <button
                      role="menuitem"
                      type="button"
                      className={`${item} !text-erro`}
                      onClick={async () => {
                        setMenu(false);
                        if (!(await confirmar("excluir para todo mundo? a conversa, o progresso e as reações somem, e não dá para desfazer.", { sim: "excluir para todos", perigo: true }))) return;
                        setDestino("excluir");
                      }}
                    >
                      excluir para todos
                    </button>
                  ) : null}
                </div>
              ) : null}
        </div>
      </div>
      <div className="pb-3 text-center">
        <Link href={`/livro/${pessoalId}`} aria-label={`abrir ${tituloLimpo(l.livro.titulo)}`} className="mx-auto block w-[124px]"><CapaAuto livro={l.livro} className="w-full !rounded-lg shadow-[0_22px_34px_-18px_rgba(30,5,10,.65)]" /></Link>
        <h1 className="mt-4 text-[25px] leading-tight font-semibold tracking-[-.03em] text-balance">{tituloLimpo(l.livro.titulo)}</h1>
        <p className="mt-1.5 text-[14px]">{juntas ? "vocês terminaram juntos" : fechada ? "leitura encerrada" : com ? `lendo com ${com}` : "por enquanto, só você"}</p>
        {l.nome || prazoEscrito ? <p className="mt-0.5 text-[13px] text-cinza">{[l.nome, prazoEscrito].filter(Boolean).join(" · ")}</p> : null}
      </div>
      <div className="rounded-[28px] bg-(--bloco) p-5 text-texto-post">
      {/* a corrida: uma pista por pessoa, com a foto andando */}
      <ul className="space-y-4" aria-label="onde cada um está">
        {gente.map((p, i) => {
          const cor = p.usuario_id === eu ? "var(--color-bordo)" : PISTAS[i % PISTAS.length];
          const pct = pctDe(p, total);
          const nomeP = p.usuario_id === eu ? "você" : nomeDe(p.pessoa).split(" ")[0];
          const onde = p.estado === "convidada" ? "convite enviado" : p.terminou ? "terminou" : p.estado === "pausou" ? `em pausa na pág. ${p.pagina}` : !p.pagina ? "ainda não começou" : total ? `pág. ${p.pagina} de ${total}` : `pág. ${p.pagina}`;
          return (
            <li key={p.usuario_id}>
              <p className="flex justify-between gap-3 text-[13px]"><b className="min-w-0 truncate font-semibold">{nomeP}</b><span className="flex-none text-cinza tabular-nums">{onde}</span></p>
              {p.usuario_id === eu && marcos.length && total ? <div className="mx-3 mt-1"><MarcadoresSpoiler marcos={marcos} total={total} aoEscolher={aoMarco} /></div> : null}
              <span aria-hidden className="relative mt-1 block h-7">
                <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-ameixa/12" />
                <span className="absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${pct}%`, background: cor }} />
                <span className="absolute top-1/2 -translate-y-1/2 rounded-full transition-[left] duration-700 motion-reduce:transition-none" style={{ left: `calc(${pct}% - ${(pct / 100) * 28}px)`, boxShadow: `0 0 0 2px ${cor}` }}><Avatar pessoa={p.pessoa} tamanho={28} /></span>
              </span>
              {p.estado === "convidada" && sou ? <button type="button" className="min-h-9 text-[12px] font-semibold text-cinza" onClick={async () => { await desfazerConvite(l.id, p.usuario_id).catch(() => {}); recarregar(); }}>desfazer convite</button> : null}
            </li>
          );
        })}
      </ul>
      <ResumoSpoiler soLiberados marcos={marcos} paginaAtual={minha.terminou ? Infinity : minha.pagina} chave={l.id + ":" + eu} aoEscolher={aoMarco} />
        <div className="mt-5 empty:hidden">{children}</div>
      </div>
    </header>
    {convite.painel}
    {destino ? <DestinoDaLeitura livro={l.livro} acao={destino === "pausar" ? "Pausar leitura compartilhada" : destino === "excluir" ? "Excluir leitura compartilhada" : "Sair da leitura compartilhada"} executar={() => destino === "pausar" ? pausar(l.id, true) : destino === "excluir" ? apagarLeitura(l.id) : sairDaLeitura(l.id)} aoFechar={() => setDestino(null)} aoConcluir={() => { setDestino(null); if (destino === "pausar") recarregar(); else router.push("/juntos"); }} /> : null}
    </>
  );
}

/* ───────── meu progresso (o mesmo registro da estante) ───────── */
function MeuProgresso({ l, eu, recarregar, edicao }: { l: Coread; eu: string | null; recarregar: () => void; edicao?: number }) {
  const editarLivro = usePerfil((s) => s.editarLivro);
  const minha = l.pessoas.find((p) => p.usuario_id === eu)!;
  const total = totalDe(l);
  const [pagina, setPagina] = useState("");
  const [paginasTotal, setPaginasTotal] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [concluindo, setConcluindo] = useState(false);
  const [erro, setErro] = useState("");
  const [aberto, setAberto] = useState(false);
  const anterior = usePerfil((perfil) => livroNaEstante(perfil.livros, l.livro));
  if (encerrada(l) || minha.terminou) return null;

  async function salvar(termino?: Termino) {
    const terminou = !!termino;
    setErro("");
    setSalvando(true);
    let t = total;
    if (!t && Number(paginasTotal) > 0) {
      t = Math.round(Number(paginasTotal));
      await definirPaginasDaLeitura(l.id, l.livro, t).catch(() => {});
    }
    const p = terminou ? t || Number(pagina) || minha.pagina : Math.max(0, Math.min(t || Infinity, Math.round(Number(pagina) || 0)));
    try {
      await atualizarMinhaPagina(l.id, p, terminou);
      // a estante pessoal acompanha (na minha edição, se for outra)
      const naMinha = paginaNaEdicao(p, t, edicao);
      editarLivro(
        { id: l.livro.id, titulo: l.livro.titulo, autor: l.livro.autor, capa: l.livro.capa },
        terminou
          ? { status: "lido", ...(anterior?.status === "lido" && !termino?.releituras ? {} : dadosDoTermino(termino!)), paginaAtual: edicao || t || undefined, paginas: edicao || t || undefined }
          : { status: "lendo", paginaAtual: naMinha, paginas: edicao || t || undefined, iniciadoEm: anterior?.status === "lido" ? new Date().toISOString() : anterior?.iniciadoEm ?? new Date().toISOString() },
        { coletivo: terminou },
      );
      setPagina("");
      setAberto(false);
      recarregar();
    } catch {
      setErro("Não foi possível salvar o progresso. Tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  const campo = "h-12 min-w-0 flex-1 rounded-full bg-papel px-4 text-[16px] outline-none placeholder:text-cinza focus:outline-2 focus:outline-bordo";
  return (
    <section aria-label="minha leitura">
      {aberto ? (
        <div className="surgir space-y-2">
          <div className="flex gap-2">
            {!total ? <input inputMode="numeric" value={paginasTotal} onChange={(e) => setPaginasTotal(e.target.value.replace(/\D/g, "").slice(0, 5))} placeholder="total de páginas" aria-label="quantas páginas tem o livro" className={campo} /> : null}
            <input autoFocus inputMode="numeric" value={pagina} onChange={(e) => setPagina(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 5))} placeholder={minha.pagina ? `estou na pág. ${minha.pagina}` : "em que página?"} aria-label="página atual" className={campo} />
            <button type="button" disabled={!pagina || salvando} onClick={() => salvar()} className={botaoPrincipal}>salvar</button>
          </div>
          <button type="button" disabled={salvando} onClick={() => setConcluindo(true)} className="min-h-10 text-[13px] font-bold text-bordo">terminei o livro</button>
          {edicao && total && edicao !== total ? <p className="text-[11px] text-cinza">sua edição tem {edicao} páginas; aqui vale a de {total}.</p> : null}
        </div>
      ) : (
        <button type="button" onClick={() => setAberto(true)} className="flex min-h-[52px] w-full items-center justify-center rounded-full bg-bordo text-[15px] font-semibold text-creme">registrar onde parei</button>
      )}
      {erro ? <p role="alert" className="mt-1 text-sm text-bordo">{erro}</p> : null}
      {concluindo ? <PerguntaTermino titulo={tituloLimpo(l.livro.titulo)} autor={l.livro.autor} capa={l.livro.capa}
        anterior={anterior} onCancelar={() => setConcluindo(false)}
        onConfirmar={(termino) => { setConcluindo(false); void salvar(termino); }} /> : null}
    </section>
  );
}

/* ───────── aba: conversa (same page) ───────── */
function Conversa({
  l,
  eu,
  recados,
  reacoes,
  guardados,
  recarregar,
  alvo,
  limparAlvo,
}: {
  l: Coread;
  eu: string | null;
  recados: Recado[];
  reacoes: Reacao[];
  guardados: { pagina: number; quantas: number }[] | null;
  recarregar: () => void;
  alvo: AlvoSpoiler | null;
  limparAlvo: () => void;
}) {
  const total = totalDe(l);
  const minha = l.pessoas.find((p) => p.usuario_id === eu)!;
  const protegida = l.sem_spoiler !== false;
  const [texto, setTexto] = useState("");
  // leitura protegida já começa com spoiler marcado, na página em que a pessoa está
  const [spoiler, setSpoiler] = useState(protegida);
  const [paginaRef, setPaginaRef] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [reagindoEm, setReagindoEm] = useState<string | null>(null);
  const [respostaA, setRespostaA] = useState<Recado | null>(null);
  const [erroConversa, setErroConversa] = useState("");
  const [ocupadoReacao, setOcupadoReacao] = useState(false);
  const participantes = useMemo(() => l.pessoas.filter(p => p.estado !== "convidada").flatMap(p => p.pessoa ? [p.pessoa] : []), [l.pessoas]);
  const [porPagina, setPorPagina] = useState(false);
  const [limite, setLimite] = useState(20);
  const [abertos, setAbertos] = useState<string[]>([]);
  const [limitesRespostas, setLimitesRespostas] = useState<Record<string, number>>({});
  const fechada = encerrada(l);

  const minhaPag = minha.terminou ? total || minha.pagina : minha.pagina;
  const reacoesDe = (rid: string) => reacoes.filter((r) => r.recado_id === rid);

  // Proteção adicional na interface mesmo quando há uma versão antiga das políticas do banco.
  const bloqueados = recados.filter(r => r.autor !== eu && !minha.terminou && r.pagina != null && r.pagina > minhaPag);
  const livres = recados.filter(r => !bloqueados.some(b => b.id === r.id));
  const paginasBloqueadas = new Map(marcosCoread(recados, guardados, eu, minha.terminou ? Infinity : minhaPag).filter(m => m.bloqueado).map(m => [m.pagina, m.quantas]));
  const paginaFiltro = alvo && !alvo.bloqueado ? alvo.pagina : null;
  const topicos = topicosDaConversa(livres).filter(t => paginaFiltro === null || t.raiz.pagina === paginaFiltro || t.respostas.some(r => r.c.pagina === paginaFiltro)).sort((a,b) => {
    const recente = (t: typeof a) => Math.max(Date.parse(t.raiz.criado_em), ...t.respostas.map(r => Date.parse(r.c.criado_em)));
    return (porPagina ? (a.raiz.pagina ?? Infinity) - (b.raiz.pagina ?? Infinity) : 0) || recente(b) - recente(a);
  });
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.startsWith("#recado-")) return;
    const alvo = hash.slice(8);
    const topico = topicos.find(t => t.raiz.id === alvo || t.respostas.some(r => r.c.id === alvo));
    if (!topico) return;
    setLimite(v => Math.max(v, topicos.indexOf(topico)+1));
    setAbertos(v => v.includes(topico.raiz.id) ? v : [...v, topico.raiz.id]);
    setLimitesRespostas(v => ({...v, [topico.raiz.id]: topico.respostas.length}));
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "center" })));
    // somente ao abrir o link, nunca ao chegar um recado novo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l.id, recados.some(r => typeof window !== "undefined" && window.location.hash === "#recado-" + r.id)]);

  useEffect(() => {
    if (!alvo || alvo.bloqueado) return;
    setLimite(20);
    setAbertos(v => [...new Set([...v, ...topicos.filter(t => t.respostas.some(r => r.c.pagina === alvo.pagina)).map(t => t.raiz.id)])]);
    setLimitesRespostas(v => ({...v, ...Object.fromEntries(topicos.map(t => [t.raiz.id, t.respostas.length]))}));
    // somente na seleção de um marco
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo]);

  const minimo = respostaA?.pagina ?? 0;
  const paginaDoSpoiler = paginaRef ?? (minhaPag ? String(Math.max(minhaPag, minimo)) : minimo ? String(minimo) : "");
  // com página 0 a pessoa ainda não começou: precisa dizer a partir de onde vale
  const faltaPagina = (spoiler || minimo > 0) && (!Number(paginaDoSpoiler) || Number(paginaDoSpoiler) < minimo);

  async function enviar() {
    if (!texto.trim() || faltaPagina || enviando) return;
    setEnviando(true);
    setErroConversa("");
    const ref = Math.max(minimo, spoiler ? Number(paginaDoSpoiler) : 0) || null;
    try {
      await mandarRecado(l.id, texto, ref, respostaA?.id);
      setTexto("");
      setPaginaRef(null);
      setSpoiler(protegida);
      setRespostaA(null);
      recarregar();
    } catch { setErroConversa("não deu para enviar. tente de novo."); } finally {
      setEnviando(false);
    }
  }
  async function alternarReacao(r: Recado, t: TipoReacao) {
    if (ocupadoReacao) return;
    setOcupadoReacao(true); setErroConversa("");
    const minhaR = reacoes.find((x) => x.recado_id === r.id && x.autor === eu && x.tipo === t);
    try {
      if (minhaR) await desfazerReacao(minhaR.id);
      else await reagir(l.id, t, r.pagina, r.id);
    } catch {
      setErroConversa("não deu para reagir. tente de novo.");
    } finally { setOcupadoReacao(false); }
    recarregar();
  }
  const nome = (u: string) => (u === eu ? "você" : nomeDe(l.pessoas.find((p) => p.usuario_id === u)?.pessoa));

  return (
    <section id="conversa-leitura" aria-label="conversa" className="scroll-mt-24 min-w-0 rounded-[28px] bg-creme-quente p-4 text-texto-post sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <Titulo>conversa</Titulo>
        <span className="text-xs text-cinza">{livres.length} {livres.length === 1 ? "recado" : "recados"}</span>
      </div>
      {guardados === null ? <p role="status" className="my-2 text-xs text-cinza">Não foi possível consultar todas as mensagens bloqueadas. Seus spoilers continuam protegidos.</p> : null}
      <ConversaBloqueada itens={[...paginasBloqueadas].map(([pagina, quantas]) => ({pagina, quantas}))} paginaAtual={minha.terminou ? Infinity : minhaPag} selecionada={alvo?.bloqueado ? alvo.pagina : undefined}/>
      {alvo ? <div className="my-2 flex items-center justify-between gap-2 rounded-xl border border-linha px-3 py-2 text-xs"><b className="text-bordo">pág. {alvo.pagina} · {alvo.bloqueado ? "recados guardados" : "mensagens liberadas"}</b><button type="button" onClick={limparAlvo} className="min-h-8 text-bordo underline">ver toda conversa</button></div> : null}
      {topicos.length ? <OrdemConversa porPagina={porPagina} mudar={v => { setPorPagina(v); setLimite(20); }} /> : null}
      {topicos.length ? (
        <ul className="mt-3 space-y-3">
          {topicos.slice(0, limite).map(t => {
            const expandido = abertos.includes(t.raiz.id);
            const linha = (r: Recado) => {
            const meu = r.autor === eu;
            const autor = l.pessoas.find((p) => p.usuario_id === r.autor)?.pessoa ?? null;
            const rs = reacoesDe(r.id);
            const tipos = [...new Set(rs.map((x) => x.tipo))].filter(t => t !== "amei");
            const pai = r.resposta_a ? livres.find(c => c.id === r.resposta_a) : null;
            const amei = rs.some(x => x.tipo === "amei" && x.autor === eu);
            return (
              <li key={r.id} id={`recado-${r.id}`} className="flex scroll-mt-24 items-start gap-2">
                <Avatar pessoa={autor} tamanho={32} />
                <div className="relative min-w-0 flex-1">
                  <div className="min-w-0">
                    <p className="mb-1 flex flex-wrap items-baseline gap-x-2 text-xs"><b className="text-[13px] text-tinta">{nome(r.autor)}</b><span className="text-cinza">{quandoFoi(r.criado_em)}</span></p>
                    {r.pagina ? <span className="mb-1 inline-flex items-center gap-1 rounded-lg bg-rosa-fundo/60 px-2 py-1 text-[11px] font-semibold text-bordo"><Cadeado className="size-3"/> spoiler · pág. {r.pagina}</span> : null}
                    {pai ? <a href={`#recado-${pai.id}`} className="mb-1 block border-l-2 border-bordo pl-2 text-[11px] text-cinza">respondendo a {nome(pai.autor)}</a> : null}
                    <p className="text-[15px] leading-snug break-words whitespace-pre-wrap"><TextoComMencoes texto={r.texto} /></p>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 px-1 text-[11px] text-cinza">
                    
                    <button type="button" disabled={ocupadoReacao} aria-pressed={amei} aria-label={amei ? "descurtir mensagem" : "curtir mensagem"} onClick={() => void alternarReacao(r,"amei")} className={`inline-flex min-h-8 items-center gap-1 px-1 ${amei ? "text-bordo" : ""}`}>{amei ? "♥" : "♡"} {rs.filter(x => x.tipo === "amei").length || ""}</button>
                    {!fechada ? <button type="button" className="min-h-8 hover:text-bordo" onClick={() => { setRespostaA(r); setSpoiler(!!r.pagina || protegida); setPaginaRef(r.pagina ? String(Math.max(r.pagina, minhaPag)) : null); requestAnimationFrame(() => document.getElementById("msg")?.focus()); }}>responder</button> : null}
                    {tipos.map((t) => (
                      <button key={t} type="button" title={nomeDaReacao(t)} aria-pressed={rs.some((x) => x.tipo === t && x.autor === eu)} onClick={() => alternarReacao(r, t)} className="inline-flex h-7 items-center gap-1 rounded-full bg-creme-quente px-2">
                        <IconeReacao tipo={t} tamanho={14} />{rs.filter((x) => x.tipo === t).length}<span className="sr-only">{nomeDaReacao(t)}</span>
                      </button>
                    ))}
                    {!fechada ? (
                      <button type="button" aria-label="reagir" onClick={() => setReagindoEm(reagindoEm === r.id ? null : r.id)} className="grid size-8 place-items-center rounded-full">
                        <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></svg>
                      </button>
                    ) : null}
                    {meu ? <button type="button" onClick={async () => { if (!(await confirmar("apagar esta mensagem?", { sim: "apagar", perigo: true }))) return; await apagarRecado(r.id); recarregar(); }} className="min-h-8" aria-label="Apagar mensagem">apagar</button> : null}
                  </div>
                  {reagindoEm === r.id ? <div className="absolute left-0 top-full z-20"><SeletorReacao fechar={() => setReagindoEm(null)} onEscolher={(t) => alternarReacao(r, t)} /></div> : null}
                </div>
              </li>
            );
            };
            return <li key={t.raiz.id} className="rounded-[22px] bg-papel p-3">
              <ul>{linha(t.raiz)}</ul>
              {t.respostas.length ? <button type="button" aria-expanded={expandido} onClick={() => setAbertos(v => expandido ? v.filter(id => id !== t.raiz.id) : [...v, t.raiz.id])} className="ml-10 mt-1 min-h-9 text-xs font-semibold text-bordo">{expandido ? "Ocultar" : "Ver"} {t.respostas.length} {t.respostas.length === 1 ? "resposta" : "respostas"}</button> : null}
              {expandido ? <ul className="ml-3 mt-2 space-y-3 border-l-2 border-linha pl-3">{t.respostas.slice(0, limitesRespostas[t.raiz.id] ?? 10).map(({c}) => linha(c))}</ul> : null}
              {expandido && t.respostas.length > (limitesRespostas[t.raiz.id] ?? 10) ? <button type="button" className="ml-6 min-h-9 text-xs font-semibold text-bordo" onClick={() => setLimitesRespostas(v => ({...v,[t.raiz.id]:(v[t.raiz.id] ?? 10)+10}))}>Ver mais respostas</button> : null}
            </li>;
          })}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-[15px] text-cinza">{paginaFiltro !== null ? "não tem recado nessa página." : paginasBloqueadas.size ? "os recados abrem conforme você lê. enquanto isso, puxe um assunto sem spoiler." : "ninguém falou nada ainda. conte o que está achando."}</p>
      )}
      {erroConversa ? <p role="alert" className="mt-2 text-xs text-bordo">{erroConversa}</p> : null}
      {topicos.length > limite ? <button type="button" onClick={() => setLimite(v => v+20)} className="mt-2 min-h-10 w-full text-sm font-semibold text-bordo">Ver mais conversas</button> : null}
      {!fechada ? (
        <div className="sticky bottom-[var(--altura-menu,0px)] z-10 mt-4 rounded-[26px] bg-papel p-2.5 lg:static">
          {respostaA ? <div className="mb-2 flex items-center justify-between rounded-xl bg-creme-quente px-3 py-2 text-xs text-cinza">respondendo a {nome(respostaA.autor)} <button type="button" onClick={() => { setRespostaA(null); setPaginaRef(null); setSpoiler(protegida); }} className="min-h-8 text-bordo">cancelar</button></div> : null}
          <div className="flex items-end gap-2">
            <CampoComMencoes acima participantes={participantes} id="msg" value={texto} onChange={setTexto} maxLength={1000} rows={1} placeholder={respostaA ? "escreva sua resposta…" : "o que está achando?"} className="[field-sizing:content] max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-[24px] bg-creme-quente px-4 py-3 text-[16px] !outline-none" />
            <button type="button" aria-label="enviar" onClick={enviar} disabled={!texto.trim() || enviando || faltaPagina} className="grid size-12 flex-none place-items-center rounded-full bg-bordo text-creme disabled:opacity-40">
              <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
            </button>
          </div>
          <EscolhaDeSpoiler ativo={spoiler || minimo > 0} aoAtivar={v => { if (!minimo || v) setSpoiler(v); }} pagina={paginaDoSpoiler} aoMudarPagina={setPaginaRef} />
        </div>
      ) : null}
    </section>
  );
}

export default function CoreadLeituraPage() {
  const bloco = useBloco();
  return (
    <AppShell aba="clubes">
      <div className="largura-app flex flex-1 flex-col px-5 pt-2 pb-10 lg:px-12 lg:pt-6">
        <div data-sem-mais className="relative isolate mx-auto w-full max-w-[640px]" style={bloco}>
          <div className="mb-3 flex h-11 items-center">
            <Voltar padrao="/juntos" rotulo="juntos" />
          </div>
          <ComConta>
            <Leitura />
          </ComConta>
        </div>
      </div>
    </AppShell>
  );
}
