"use client";

import { CampoComMencoes, TextoComMencoes } from "@/components/comunidade/Mencoes";

import {
  Titulo,
} from "@/components/ui/Titulo";
import Link from "next/link";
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
  useRef,
  useState,
} from "react";
import {
  AppShell,
} from "@/components/AppShell";
import {
  CapaLivro,
} from "@/components/CapaLivro";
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
  coresDasLeitoras,
  nomeDaReacao,
  ordemDasLeitoras,
} from "@/components/coread/Marca";
import { EscolhaDeSpoiler } from "@/components/Spoiler";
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
  celebrar,
} from "@/lib/celebrar";
import {
  corDoLivro,
} from "@/lib/cores";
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

/* ───────── pequenos pedaços ───────── */
function SeletorReacao({ onEscolher, fechar }: { onEscolher: (t: TipoReacao) => void; fechar: () => void }) {
  return (
    <div role="menu" className="absolute z-30 mt-2 w-[250px] rounded-[6px] border border-linha bg-papel p-1.5 shadow-[0_12px_30px_-14px_rgba(43,20,32,.4)]">
      {REACOES.map((r) => (
        <button
          key={r.id}
          role="menuitem"
          type="button"
          onClick={() => {
            onEscolher(r.id);
            fechar();
          }}
          className="flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-left text-[13px] text-ameixa hover:bg-linha/50"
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
  const editarLivro = usePerfil((s) => s.editarLivro);
  const meusLivros = usePerfil((s) => s.livros);
  const [criada,setCriada] = useState(false);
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
    const [recados, reacoes, guardados] = await Promise.all([recadosDe(id), reacoesDe(id), recadosGuardados(id)]);
    return { l, recados, reacoes, guardados, convidante: null };
  }, [id, eu]);

  const l = consulta.dados?.l ?? null;
  const minha = l?.pessoas.find((p) => p.usuario_id === eu);
  const daEstante = l ? meusLivros.find((x) => x.id === l.livro.id) : undefined;
  const sincronizou = useRef(false);

  useEffect(() => {
    if (l) marcarVisto(l.id);
  }, [l]);

  // a estante pessoal entra sozinha aqui (sem segundo registro de leitura)
  useEffect(() => {
    if (!l || !minha || minha.estado === "convidada" || sincronizou.current || encerrada(l)) return;
    sincronizou.current = true;
    const total = l.livro.paginas ?? 0;
    if (!daEstante && !minha.terminou)
      editarLivro(
        { id: l.livro.id, titulo: l.livro.titulo, autor: l.livro.autor, capa: l.livro.capa },
        { status: "lendo", iniciadoEm: new Date().toISOString(), paginaAtual: minha.pagina, paginas: l.livro.paginas },
      );
    if (!daEstante) return;
    const lido = daEstante.status === "lido";
    const minhaEd = daEstante.paginas;
    const pag = daEstante.paginaAtual ?? 0;
    const conv = total && minhaEd && minhaEd !== total ? Math.round((pag / minhaEd) * total) : pag;
    if ((lido && !minha.terminou) || conv > minha.pagina)
      atualizarMinhaPagina(l.id, lido ? total || conv : conv, lido)
        .then(() => consulta.recarregar())
        .catch(() => {});
  }, [l, minha, daEstante, consulta, editarLivro]);

  if (consulta.erro) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  if (!consulta.dados) return <p className="font-accent text-sm text-cinza italic">abrindo a leitura…</p>;
  if (!l || !minha)
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <Envelope tamanho={70} />
        <p className="mt-4 font-revista text-[22px] text-bordo italic">essa leitura não está disponível.</p>
        <p className="mt-1 text-[14px] text-tinta-suave">ela pode ter sido apagada, ou você não faz parte dela.</p>
        <Link href="/juntos" className={`${botaoSecundario} mt-5`}>
          voltar à leitura compartilhada
        </Link>
      </div>
    );

  if (minha.estado === "convidada")
    return <ConvitePendente l={l} deQuem={consulta.dados.convidante} onAceitou={consulta.recarregar} onRecusou={() => router.push("/co-read?aba=convites")} />;

  const { recados, reacoes, guardados } = consulta.dados;
  return <div className="space-y-5">
    {criada?<ConviteCriado l={l} fechar={()=>{setCriada(false);const u=new URL(window.location.href);u.searchParams.delete("criada");window.history.replaceState(null,"",u)}}/>:null}
    <Cabecalho l={l} eu={eu} recarregar={consulta.recarregar}/>
    <MeuProgresso l={l} eu={eu} recarregar={consulta.recarregar} edicao={daEstante?.paginas}/>
    <Conversa l={l} eu={eu} recados={recados} reacoes={reacoes} guardados={guardados} recarregar={consulta.recarregar}/>
  </div>;
}

function ConviteCriado({l,fechar}:{l:Coread;fechar:()=>void}) {
  const convite=useCompartilharConvite(l);
  return <section className="mb-5 rounded-xl border border-linha bg-creme-quente p-4" aria-label="Leitura criada">
    <div className="flex items-start justify-between gap-3"><div><Titulo>leitura criada</Titulo><p className="mt-1 text-sm text-cinza">Compartilhe o convite para {l.livro.titulo}.</p></div><button type="button" onClick={fechar} className="text-sm text-bordo" aria-label="Fechar aviso">×</button></div>
    {l.codigo?<div className="mt-3 flex flex-wrap gap-2"><button type="button" className={botaoPrincipal} onClick={convite.compartilhar}>{convite.copiado==="convite"?"Convite copiado":"Compartilhar convite"}</button><button type="button" className={botaoSecundario} onClick={convite.copiarLink}>{convite.copiado==="link"?"Link copiado":"Copiar link"}</button></div>:null}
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
      <p className="mt-6 flex items-center gap-1.5 text-[13px] text-tinta-suave">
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
function Cabecalho({ l, eu, recarregar }: { l: Coread; eu: string | null; recarregar: () => void }) {
  const router = useRouter();
  const total = totalDe(l);
  const gente = ordemDasLeitoras(l.pessoas.filter((p) => p.estado !== "recusou" as string));
  const minha = l.pessoas.find((p) => p.usuario_id === eu)!;
  const sou = l.criado_por === eu;
  const juntas = concluidaPorTodas(l);
  const fechada = encerrada(l);
  const [menu, setMenu] = useState(false);
  const convite = useCompartilharConvite(l);
  const prazo = l.prazo ? diasAte(l.prazo) : null;

  const item = "block w-full px-3.5 py-2.5 text-left text-[13px] hover:bg-black/5";
  return (
    // sem overflow-hidden no cabeçalho: o menu de opções não pode ser cortado (a decoração é que fica recortada)
    <header className="inverso relative rounded-[26px] bg-bordo p-4 text-creme">
      <div className="relative grid grid-cols-[84px_minmax(0,1fr)] gap-3.5">
        <Link href={`/livro/${l.livro.id}`} className="relative block">
          <CapaLivro titulo={l.livro.titulo} capa={l.livro.capa} cor={corDoLivro(l.livro.id)} className="w-full -rotate-3 shadow-lg [&>span:last-child]:hidden" />
        </Link>
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-bold tracking-[.12em] uppercase opacity-70">✸ {juntas ? "lemos juntos" : fechada ? "encerrada" : l.nome || "lendo junto"}</p>
            <div className="relative -mt-2 -mr-2">
              <button type="button" aria-label="mais opções" aria-expanded={menu} onClick={() => setMenu((m) => !m)} className="grid size-11 place-items-center rounded-full hover:bg-white/10">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <circle cx="5" cy="12" r="1.7" />
                  <circle cx="12" cy="12" r="1.7" />
                  <circle cx="19" cy="12" r="1.7" />
                </svg>
              </button>
              {menu ? (
                <div role="menu" className="absolute right-0 z-30 mt-1 w-[230px] overflow-hidden rounded-[6px] border border-linha bg-papel py-1 text-ameixa shadow-[0_12px_30px_-14px_rgba(43,20,32,.4)]">
                  {!fechada && l.codigo ? (
                    <>
                      <button role="menuitem" type="button" className={item} onClick={() => (convite.compartilhar(), setMenu(false))}>
                        compartilhar convite
                      </button>
                      <button role="menuitem" type="button" className={item} onClick={() => convite.copiarLink()}>
                        {convite.copiado === "link" ? "link copiado" : `copiar link · código ${l.codigo}`}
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
                        await pausar(l.id, minha.estado !== "pausou").catch(() => {});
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
                        if (!l.encerrada_em && !confirm("encerrar esta leitura compartilhada? o histórico continua guardado em nossas leituras.")) return;
                        await encerrarLeitura(l.id, !l.encerrada_em).catch(() => alert("o banco ainda não tem essa opção: rode o arquivo supabase/atualizacao-2026-11-coread.sql."));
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
                      if (!confirm("sair desta leitura compartilhada? suas mensagens continuam na conversa.")) return;
                      await sairDaLeitura(l.id);
                      router.push("/juntos");
                    }}
                  >
                    sair da leitura compartilhada
                  </button>
                  {sou ? (
                    <button
                      role="menuitem"
                      type="button"
                      className={`${item} text-bordo`}
                      onClick={async () => {
                        setMenu(false);
                        if (!confirm("excluir esta leitura compartilhada para todo mundo? a conversa, o progresso e as reações somem e não dá para desfazer.")) return;
                        await apagarLeitura(l.id);
                        router.push("/juntos");
                      }}
                    >
                      excluir leitura compartilhada
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
          <h1 className="line-clamp-3 font-revista text-[24px] leading-tight">{l.livro.titulo}</h1>
          <p className="mt-1 text-[13px] opacity-70">{l.livro.autor}</p>
          {l.prazo && !fechada && prazo !== null ? <p className="mt-2 text-[12px] font-bold text-manteiga">{prazo > 0 ? `${prazo} ${prazo === 1 ? "dia" : "dias"} para terminar` : prazo === 0 ? "é hoje o prazo" : "o prazo passou"}</p> : null}
        </div>
      </div>
      {/* a corrida: uma pista por pessoa, com a foto andando */}
      <ul className="mt-5 space-y-3" aria-label="onde cada um está">
        {gente.map((p) => {
          const pct = pctDe(p, total);
          const nomeP = p.usuario_id === eu ? "você" : nomeDe(p.pessoa).split(" ")[0];
          const onde = p.estado === "convidada" ? "convite enviado" : p.terminou ? "terminou ✸" : total ? `${pct}% · pág. ${p.pagina}` : p.pagina ? `pág. ${p.pagina}` : "ainda não começou";
          return (
            <li key={p.usuario_id}>
              <p className="flex justify-between gap-3 text-[12px]"><b className="min-w-0 truncate">{nomeP}</b><span className="flex-none opacity-75 tabular-nums">{onde}</span></p>
              <span aria-hidden className="relative mt-1 block h-7">
                <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-creme/20" />
                <span className={`absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full ${p.usuario_id === eu ? "bg-manteiga" : "bg-rosa-claro"}`} style={{ width: `${pct}%` }} />
                <span className={`absolute top-1/2 -translate-y-1/2 rounded-full ring-2 transition-[left] duration-700 motion-reduce:transition-none ${p.usuario_id === eu ? "ring-manteiga" : "ring-rosa-claro"}`} style={{ left: `calc(${pct}% - ${(pct / 100) * 28}px)` }}><Avatar pessoa={p.pessoa} tamanho={28} /></span>
              </span>
              {p.estado === "convidada" && sou ? <button type="button" className="min-h-8 text-[11px] underline" onClick={async () => { await desfazerConvite(l.id, p.usuario_id).catch(() => {}); recarregar(); }}>desfazer convite</button> : null}
            </li>
          );
        })}
      </ul>
      {!fechada && l.codigo ? <button type="button" onClick={convite.compartilhar} className="mt-3 min-h-9 text-[12px] font-bold text-manteiga">{convite.copiado ? "convite copiado" : "+ convidar alguém"}</button> : null}
    </header>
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
      const naMinha = edicao && t && edicao !== t ? Math.round((p / t) * edicao) : p;
      editarLivro(
        { id: l.livro.id, titulo: l.livro.titulo, autor: l.livro.autor, capa: l.livro.capa },
        terminou
          ? { status: "lido", ...(anterior?.status === "lido" && !termino?.releituras ? {} : dadosDoTermino(termino!)), paginaAtual: edicao || t || undefined, paginas: edicao || t || undefined }
          : { status: "lendo", paginaAtual: naMinha, paginas: edicao || t || undefined },
      );
      if (terminou)
        celebrar({ tipo: "livro", titulo: l.livro.titulo, capa: l.livro.capa ?? "", texto: "você terminou a leitura compartilhada. as outras pessoas continuam no ritmo delas.", livroId: l.livro.id });
      setPagina("");
      setAberto(false);
      recarregar();
    } catch {
      setErro("Não foi possível salvar o progresso. Tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  const campo = "h-12 min-w-0 flex-1 rounded-full border border-linha bg-creme-quente px-4 text-[16px] outline-none focus:border-bordo";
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
        <button type="button" onClick={() => setAberto(true)} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-manteiga text-[15px] font-bold text-[#3b0716]">✸ registrar onde parei</button>
      )}
      {erro ? <p role="alert" className="mt-1 text-sm text-bordo">{erro}</p> : null}
      {concluindo ? <PerguntaTermino titulo={l.livro.titulo} autor={l.livro.autor} capa={l.livro.capa}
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
}: {
  l: Coread;
  eu: string | null;
  recados: Recado[];
  reacoes: Reacao[];
  guardados: { pagina: number; quantas: number }[];
  recarregar: () => void;
}) {
  const total = totalDe(l);
  const cores = coresDasLeitoras(l.pessoas);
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
  const fim = useRef<HTMLDivElement>(null);
  const totalGuardadas = guardados.reduce((s, g) => s + g.quantas, 0);
  const fechada = encerrada(l);

  const minhaPag = minha.terminou ? total || minha.pagina : minha.pagina;
  const reacoesDe = (rid: string) => reacoes.filter((r) => r.recado_id === rid);

  useEffect(() => {
    const alvo = window.location.hash.startsWith("#recado-") ? document.getElementById(window.location.hash.slice(1)) : null;
    if (alvo) alvo.scrollIntoView({ block: "center" }); else fim.current?.scrollIntoView({ block: "nearest" });
  }, [recados.length]);

  const minimo = respostaA?.pagina ?? 0;
  const paginaDoSpoiler = paginaRef ?? (minhaPag ? String(Math.max(minhaPag, minimo)) : minimo ? String(minimo) : "");
  // com página 0 a pessoa ainda não começou: precisa dizer a partir de onde vale
  const faltaPagina = spoiler && paginaDoSpoiler === "";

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
    <section aria-label="conversa" className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <Titulo>conversa</Titulo>
        {totalGuardadas ? <p className="text-[12px] text-cinza">✉ {totalGuardadas} {totalGuardadas === 1 ? "guardada para você" : "guardadas para você"}</p> : null}
      </div>
      {recados.length ? (
        <ul className="mt-3 space-y-3">
          {recados.map((r) => {
            const meu = r.autor === eu;
            const autor = l.pessoas.find((p) => p.usuario_id === r.autor)?.pessoa ?? null;
            const rs = reacoesDe(r.id);
            const tipos = [...new Set(rs.map((x) => x.tipo))].filter(t => t !== "amei");
            const pai = r.resposta_a ? recados.find(c => c.id === r.resposta_a) : null;
            const amei = rs.some(x => x.tipo === "amei" && x.autor === eu);
            return (
              <li key={r.id} id={`recado-${r.id}`} className={`flex scroll-mt-24 items-end gap-2 ${meu ? "flex-row-reverse" : ""}`}>
                {meu ? null : <Avatar pessoa={autor} tamanho={28} />}
                <div className={`relative flex min-w-0 max-w-[82%] flex-col ${meu ? "items-end" : "items-start"}`}>
                  <div className={`rounded-[20px] px-3.5 py-2.5 ${meu ? "rounded-br-[6px] bg-rosa-fundo" : "rounded-bl-[6px] bg-creme-quente"}`}>
                    {pai ? <a href={`#recado-${pai.id}`} className="mb-1 block border-l-2 border-bordo pl-2 text-[11px] text-cinza">respondendo a {nome(pai.autor)}</a> : null}
                    <p className="text-[15px] leading-snug break-words whitespace-pre-wrap"><TextoComMencoes texto={r.texto} /></p>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 px-1 text-[11px] text-cinza">
                    <span>{r.pagina !== null ? `pág. ${r.pagina} · ` : ""}{quandoFoi(r.criado_em)}</span>
                    <button type="button" disabled={ocupadoReacao} aria-pressed={amei} aria-label={amei ? "descurtir mensagem" : "curtir mensagem"} onClick={() => void alternarReacao(r,"amei")} className={`inline-flex min-h-8 items-center gap-1 px-1 ${amei ? "text-bordo" : ""}`}>{amei ? "♥" : "♡"} {rs.filter(x => x.tipo === "amei").length || ""}</button>
                    {!fechada ? <button type="button" className="min-h-8 hover:text-bordo" onClick={() => { setRespostaA(r); if (r.pagina) { setSpoiler(true); setPaginaRef(String(Math.max(r.pagina, minhaPag))); } requestAnimationFrame(() => document.getElementById("msg")?.focus()); }}>responder</button> : null}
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
                    {meu ? <button type="button" onClick={async () => { if (!confirm("apagar esta mensagem?")) return; await apagarRecado(r.id); recarregar(); }} className="min-h-8">apagar</button> : null}
                  </div>
                  {reagindoEm === r.id ? <div className={`absolute top-full z-20 ${meu ? "right-0" : "left-0"}`}><SeletorReacao fechar={() => setReagindoEm(null)} onEscolher={(t) => alternarReacao(r, t)} /></div> : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 rounded-[22px] bg-creme-quente px-4 py-6 text-center text-[14px] text-cinza">ninguém falou nada ainda. puxa o assunto.</p>
      )}
      {erroConversa ? <p role="alert" className="mt-2 text-xs text-bordo">{erroConversa}</p> : null}
      <div ref={fim} />
      {!fechada ? (
        <div className="sticky bottom-[var(--altura-menu,0px)] z-10 -mx-5 mt-4 bg-creme/95 px-5 py-3 backdrop-blur lg:static lg:mx-0 lg:px-0">
          {respostaA ? <div className="mb-2 flex items-center justify-between rounded-xl bg-creme-quente px-3 py-2 text-xs text-cinza">respondendo a {nome(respostaA.autor)} <button type="button" onClick={() => { setRespostaA(null); setPaginaRef(null); setSpoiler(protegida); }} className="min-h-8 text-bordo">cancelar</button></div> : null}
          <div className="flex items-end gap-2">
            <CampoComMencoes acima participantes={participantes} id="msg" value={texto} onChange={setTexto} maxLength={1000} rows={1} placeholder={respostaA ? "escreva sua resposta…" : "o que está achando?"} className="[field-sizing:content] max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-[24px] border border-linha bg-creme-quente px-4 py-3 text-[16px] outline-none focus:border-bordo" />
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
  return (
    <AppShell aba="clubes">
      <div className="flex flex-1 flex-col px-5 pt-2 pb-10 lg:px-12 lg:pt-6">
        <div className="mx-auto w-full max-w-[680px]">
          <div className="mb-3 flex items-center justify-between">
            <Voltar padrao="/juntos" rotulo="juntos" className="-ml-2 flex min-h-11 w-fit items-center px-2 text-[13px] font-semibold text-bordo" />
          </div>
          <ComConta>
            <Leitura />
          </ComConta>
        </div>
      </div>
    </AppShell>
  );
}
