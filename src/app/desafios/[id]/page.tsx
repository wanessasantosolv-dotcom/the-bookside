"use client";
import { confirmar } from "@/components/ui/Confirmacao";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { CompartilharSelo } from "@/components/desafios/CompartilharSelo";
import { MuralDesafio } from "@/components/desafios/MuralDesafio";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { Cartela, DesenhoDoTipo, idDoTipo, useIdentidade } from "@/components/desafios/Identidade";
import { useBloco } from "@/components/ui/TelaCheia";
import { Segmentos } from "@/components/desafios/Segmentos";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import { PainelContextual } from "@/components/PainelContextual";
import { Voltar } from "@/components/Voltar";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { Estrela, tituloLimpo } from "@/components/numeros/jornada/Pecas";
import { corDoLivro } from "@/lib/cores";
import { celebrar } from "@/lib/celebrar";
import {
  apagarDesafio,
  cancelarDesafio,
  calcularProgresso,
  casasPara,
  concluidosVistos,
  detalheDesafio,
  diaHoje,
  diasRestantes,
  entrarNoDesafio,
  livrosParaCasa,
  livrosQueServem,
  marcarCasaDoBingo,
  marcarConcluidos,
  mensagemEntrada,
  nomesDeVisibilidade,
  porQueConta,
  prazoDoDesafio,
  progressoTotal,
  responderSolicitacao,
  retirarSolicitacao,
  ritmoPara,
  sairDoDesafio,
  sincronizarMeuProgresso,
  solicitacoesDoDesafio,
  sugestoesPara,
  unidade,
  visibilidadeDe,
  type Desafio,
} from "@/lib/desafios";
import { usePerfil } from "@/lib/perfil-store";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";

const dia = (d: string) => d.split("-").reverse().join("/");
const num = (n: number) => n.toLocaleString("pt-BR");
const botao =
  "min-h-11 rounded-full bg-bordo px-5 text-sm font-semibold text-creme disabled:opacity-50";
const secundario =
  "min-h-11 rounded-full border border-linha px-4 text-sm font-semibold text-bordo disabled:opacity-50";
function Secao({ titulo, children, recolhivel }: { titulo: string; children: React.ReactNode; recolhivel?: boolean }) {
  if (recolhivel)
    return (
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
          <Titulo>{titulo}</Titulo>
          <span aria-hidden className="text-bordo transition-transform group-open:rotate-90">›</span>
        </summary>
        <div className="mt-2">{children}</div>
      </details>
    );
  return (
    <section>
      <Titulo className="mb-3">{titulo}</Titulo>
      {children}
    </section>
  );
}
function Regras({ d }: { d: Desafio }) {
  return (
    <Secao titulo="como funciona" recolhivel>
      <p className="text-sm leading-relaxed text-cinza">{porQueConta(d)}</p>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between gap-3 border-b border-linha pb-2">
          <dt>período</dt>
          <dd>
            {dia(d.inicio)} a {dia(d.fim)}
          </dd>
        </div>
        <div className="flex justify-between gap-3 border-b border-linha pb-2">
          <dt>quem vê</dt>
          <dd>{nomesDeVisibilidade[visibilidadeDe(d)]}</dd>
        </div>
        <div className="flex justify-between gap-3 border-b border-linha pb-2">
          <dt>entrada</dt>
          <dd>{d.entrada === "aprovacao" ? "por aprovação" : "livre"}</dd>
        </div>
        {d.limite_participantes ? (
          <div className="flex justify-between gap-3 border-b border-linha pb-2">
            <dt>vagas</dt>
            <dd>
              {d.numeroParticipantes ?? 0} de {d.limite_participantes}
            </dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3 border-b border-linha pb-2">
          <dt>entrar depois do início</dt>
          <dd>{d.aceitar_apos_inicio === false ? "não" : "sim"}</dd>
        </div>
        {d.tipo === "bingo" ? (
          <>
            <div className="flex justify-between gap-3 border-b border-linha pb-2">
              <dt>registro</dt>
              <dd>
                {d.config?.registro === "misto"
                  ? "por confirmação"
                  : "automático + casas livres"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-linha pb-2">
              <dt>repetir livro</dt>
              <dd>{d.config?.permitirRepetir === false ? "não" : "sim"}</dd>
            </div>
          </>
        ) : null}
      </dl>
      {d.config?.lista?.length ? (
        <ul className="mt-3 space-y-1 text-sm">
          {d.config.lista.map((l) => (
            <li key={l} className="border-b border-linha pb-1">
              • {l}
            </li>
          ))}
        </ul>
      ) : null}
      <Link
        href="/desafios/ajuda"
        className="mt-3 block text-sm font-semibold text-bordo"
      >
        tudo sobre os desafios
      </Link>
    </Secao>
  );
}
function Detalhe() {
  const { id } = useParams<{ id: string }>(),
    router = useRouter(),
    eu = useMeuId(),
    livros = usePerfil((s) => s.livros),
    blocoDoTema = useBloco();
  const [casa, setCasa] = useState<string | null>(null),
    [feedback, setFeedback] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [copiado, setCopiado] = useState(false),
    [partilharSelo, setPartilharSelo] = useState(false),
    [menu, setMenu] = useState(false);
  const consulta = useConsulta(async () => {
    const r = await detalheDesafio(id);
    const novos = await sincronizarMeuProgresso(
      r.desafios,
      r.participo,
      usePerfil.getState().livros,
      concluidosVistos(),
    );
    return { ...(await detalheDesafio(id)), novos };
  }, [id, eu, livros]);
  const d = consulta.dados?.desafios.find((x) => x.id === id);
  const dono = !!d && d.criado_por === eu;
  const solicitacoes = useConsulta(
    () => (dono ? solicitacoesDoDesafio(id) : Promise.resolve([])),
    [dono, id, eu],
  );
  useEffect(() => {
    const x = consulta.dados?.novos?.[0];
    if (!x) return;
    marcarConcluidos([x.id]);
    celebrar({
      tipo: "desafio",
      titulo: x.titulo,
      desafioId: x.id,
      desafioMeta: x.meta,
      desafioUnidade:
        x.tipo === "minutos"
          ? "minutos"
          : x.tipo === "dias"
            ? "dias"
            : x.tipo === "paginas"
              ? "páginas"
              : x.tipo === "bingo"
                ? "casas"
                : "livros",
    });
  }, [consulta.dados]);
  const { classe, estilo } = useIdentidade(d ? idDoTipo(d) : "livros");
  if (consulta.erro)
    return (
      <div className="p-5">
        <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />
      </div>
    );
  if (!consulta.dados) return <Carregamento painel texto="abrindo desafio…" forma="livro" />;
  if (!d)
    return (
      <div className="mx-auto max-w-lg p-6">
        <Titulo nivel="tela">desafio indisponível</Titulo>
        <p className="mt-2 text-sm text-cinza">
          Ele pode ser privado ou você precisa de um convite para entrar.
        </p>
        <Link href="/juntos?ver=desafios" className="mt-4 block font-semibold text-bordo">
          ver os desafios
        </Link>
      </div>
    );
  const participo = consulta.dados.participo.has(id),
    estado = prazoDoDesafio(d),
    ativo = estado === "ativo",
    aberto = ativo || estado === "agendado",
    concluido = !!d.meuParticipante?.concluido_em;
  const meu = calcularProgresso(d, livros),
    total = !participo ? 0 : concluido ? Math.max(d.meta, progressoTotal(d, meu.progresso)) : progressoTotal(d, meu.progresso),
    ritmo =
      participo && ativo && !concluido ? ritmoPara(d, total, livros) : null;
  const pessoas = consulta.dados.participantes
    .filter((p) => p.desafio_id === id)
    .map((p) => (p.usuario_id === eu ? { ...p, progresso: meu.progresso } : p))
    .map((p) => (p.concluido_em ? { ...p, progresso: Math.max(p.progresso, d.meta) } : p))
    .sort((a, b) => b.progresso - a.progresso);
  const tipoId = idDoTipo(d);
  const unidadeDaMeta = d.config?.filtro === "autor-novo" ? "autores novos" : unidade[d.tipo][d.meta === 1 ? 0 : 1];
  const convida = aberto && ((!!d.codigo && dono) || visibilidadeDe(d) === "publico" || visibilidadeDe(d) === "clube");
  const casas = casasPara(d.config),
    selecionada = casas.find((c) => c.id === casa),
    candidatos =
      selecionada && participo ? livrosParaCasa(d, selecionada.id, livros) : [],
    sugeridos =
      selecionada && participo
        ? sugestoesPara(selecionada.id, livros, d.config).slice(0, 4)
        : [];
  const sugestoes =
    participo && ativo ? livrosQueServem(d, livros).slice(0, 4) : [];
  const livrosContados =
    d.config?.filtro === "autor-novo"
      ? meu.contaram.filter(
          (l, i, a) =>
            a.findIndex(
              (x) =>
                x.autor.trim().toLowerCase() === l.autor.trim().toLowerCase(),
            ) === i,
        )
      : meu.contaram;

  async function acao(f: () => Promise<void>) {
    if (ocupado) return;
    setOcupado(true);
    setFeedback("");
    try {
      await f();
      consulta.recarregar();
      solicitacoes.recarregar();
    } catch (e) {
      setFeedback(
        e instanceof Error
          ? e.message
          : "Não foi possível realizar a ação. Tente novamente.",
      );
    } finally {
      setOcupado(false);
    }
  }
  function entrar() {
    void acao(async () => {
      const r = await entrarNoDesafio(id);
      setFeedback(mensagemEntrada(r));
    });
  }
  function marcar(c: string, l: string | null) {
    if (!d) return;
    void acao(async () => {
      await marcarCasaDoBingo(d, c, l, livros);
      setFeedback(l ? "Livro associado à casa." : "Associação removida.");
    });
  }
  async function compartilhar() {
    if (!d) return;
    const url = d.codigo
      ? `${location.origin}/juntos?ver=desafios&codigo=${d.codigo}`
      : `${location.origin}/desafios/${d.id}`;
    try {
      if (navigator.share)
        await navigator.share({
          title: d.titulo,
          text: "bora ler junto no bookside?",
          url,
        });
      else {
        await navigator.clipboard.writeText(url);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2500);
      }
    } catch {
      /* cancelamento */
    }
  }
  const podeEntrar =
    aberto &&
    (d.aceitar_apos_inicio !== false ||
      estado === "agendado" ||
      d.inicio === diaHoje()) &&
    (!d.limite_participantes ||
      (d.numeroParticipantes ?? 0) < d.limite_participantes);
  const redondo = "grid size-11 place-items-center rounded-full bg-(--bloco)";
  return (
    <div className="largura-app relative isolate mx-auto w-full max-w-[1120px] px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-20 lg:px-8 lg:pt-8" style={{ ...blocoDoTema, ...estilo }}>
      <div aria-hidden className={`${classe} pointer-events-none absolute -top-24 left-1/2 -z-10 h-[820px] w-screen -translate-x-1/2 [mask-image:linear-gradient(#000_55%,transparent)]`} />
      <header className="mb-3 flex min-h-12 items-center justify-between">
        <Voltar padrao="/juntos?ver=desafios" rotulo="desafios" />
        <span className="flex gap-2">
          {convida ? <button type="button" aria-label="convidar" onClick={() => void compartilhar()} className={redondo}><svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V4M8 7.5 12 3.5l4 4M5 12v6.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V12" /></svg></button> : null}
          {participo || dono ? <button type="button" aria-label="opções do desafio" aria-haspopup="dialog" onClick={() => setMenu(true)} className={redondo}><svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg></button> : null}
        </span>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0 space-y-8">
          <section>
            <div className="text-center">
              {concluido ? <SeloIlustrado d={d} carimbo={new Date(d.meuParticipante!.concluido_em!).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")} className="mx-auto w-[112px] rotate-3" /> : <DesenhoDoTipo id={tipoId} className={`mx-auto h-[84px] w-auto ${aberto ? "" : "opacity-50"}`} />}
              <h1 className="mt-4 font-accent !text-[36px] !leading-[1.1] !font-normal !text-inherit text-balance italic [overflow-wrap:anywhere]">{d.titulo}</h1>
              <p className="mt-2 text-[14px]">
                {estado === "cancelado" ? "cancelado" : estado === "agendado" ? `começa em ${dia(d.inicio)}` : estado === "encerrado" ? `terminou em ${dia(d.fim)}` : diasRestantes(d.fim) === 0 ? "último dia" : diasRestantes(d.fim) === 1 ? "falta 1 dia" : `faltam ${diasRestantes(d.fim)} dias`}
                {" · "}{nomesDeVisibilidade[visibilidadeDe(d)]}
              </p>
              {d.descricao ? <p className="mx-auto mt-3 max-w-[440px] text-[14px] leading-relaxed break-words whitespace-pre-wrap">{d.descricao}</p> : null}
            </div>
            <div className="mt-5 rounded-[28px] bg-(--bloco) p-5">
              <p className="flex items-baseline gap-2"><b className="text-[46px] leading-none font-semibold tracking-[-.05em]">{num(participo ? total : d.meta)}</b><span className="text-[15px]">{participo && total > d.meta ? `${unidadeDaMeta}, a meta era ${num(d.meta)}` : `${participo ? `de ${num(d.meta)} ` : ""}${unidadeDaMeta}`}</span></p>
              {d.tipo === "bingo" ? (participo ? <Segmentos valor={total} meta={d.meta} cor="var(--marca)" className="mt-4" /> : null) : <Cartela id={tipoId} meta={d.meta} valor={total} className="mt-4" />}
              {ritmo ? <p className="mt-4 text-[14px]"><b className="font-semibold">{ritmo.ritmo}</b> para terminar a tempo</p> : d.config?.juntos ? <p className="mt-4 text-[14px]">todos somam para a mesma meta</p> : null}
            {concluido && participo ? <button type="button" onClick={() => setPartilharSelo(true)} className="mt-4 min-h-12 w-full rounded-full bg-(--marca) px-4 text-[15px] font-semibold text-(--estrela)">compartilhar minha conquista</button> : null}
            {partilharSelo && concluido && participo ? <CompartilharSelo d={d} fechar={() => setPartilharSelo(false)} /> : null}
            {!participo ? (
              <div className="mt-5">
                {d.solicitacaoPendente ? (
                  <>
                    <p className="text-sm font-semibold">
                      seu pedido está esperando aprovação
                    </p>
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() =>
                        void acao(async () => retirarSolicitacao(id))
                      }
                      className="mt-2 min-h-10 text-sm font-semibold underline"
                    >
                      retirar pedido
                    </button>
                  </>
                ) : podeEntrar ? (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={entrar}
                    className="min-h-[52px] w-full rounded-full bg-(--marca) px-4 text-[15px] font-semibold text-(--estrela) disabled:opacity-50"
                  >
                    {d.entrada === "aprovacao"
                      ? "pedir para entrar"
                      : "participar do desafio"}
                  </button>
                ) : (
                  <p className="text-sm font-semibold">
                    as entradas estão fechadas
                  </p>
                )}
              </div>
            ) : null}
            </div>
          </section>
          {feedback ? (
            <p
              role="status"
              className="rounded-2xl bg-papel p-4 text-[13px] text-bordo"
            >
              {feedback}
            </p>
          ) : null}
          {participo && d.tipo === "bingo" ? (
            <Secao titulo="a sua cartela">
              <p className="mb-3 text-sm text-cinza">
                toque numa casa para ver que livros servem
              </p>
              <ul className="grid grid-cols-3 gap-2">
                {casas.map((c) => {
                  const l = meu.casas?.[c.id];
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        aria-pressed={casa === c.id}
                        onClick={() =>
                          setCasa((x) => (x === c.id ? null : c.id))
                        }
                        className={`relative flex aspect-[.84] w-full flex-col justify-end overflow-hidden rounded-2xl bg-papel text-left ${casa === c.id ? "outline-2 outline-offset-2 outline-bordo" : ""}`}
                      >
                        {l ? (
                          <>
                            <CapaLivro
                              titulo=""
                              capa={l.capa}
                              cor={corDoLivro(l.id)}
                              className="absolute inset-0 !aspect-auto size-full !rounded-none !shadow-none"
                            />
                            <span className="relative w-full bg-[#272725]/90 p-2 text-[11px] leading-snug text-white">
                              ✓ {c.texto}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="absolute top-1.5 left-2 text-xl leading-none text-bordo/50">
                              +
                            </span>
                            <span className="relative p-2 text-[12px] font-semibold leading-snug text-ameixa">
                              {c.texto}
                            </span>
                          </>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {selecionada ? (
                <div className="mt-4 rounded-3xl bg-papel p-5">
                  <h3 className="!text-[17px] !font-semibold">{selecionada.texto}</h3>
                  {meu.casas?.[selecionada.id] ? (
                    <p className="mt-1 text-sm text-cinza">
                      Registrado:{" "}
                      {tituloLimpo(meu.casas[selecionada.id].titulo)}
                    </p>
                  ) : null}
                  {ativo ? (
                    <>
                      <p className="mt-2 text-sm text-cinza">
                        {selecionada.manual
                          ? "Confirme um livro que atende a esse critério."
                          : "Selecione uma leitura concluída que atende à regra."}
                      </p>
                      {candidatos.length ? (
                        <ul className="mt-2 divide-y divide-linha">
                          {candidatos.map((l) => (
                            <li
                              key={l.id}
                              className="flex items-center gap-2 py-2"
                            >
                              <CapaLivro
                                titulo=""
                                capa={l.capa}
                                cor={corDoLivro(l.id)}
                                className="w-9 flex-none"
                              />
                              <span className="min-w-0 flex-1 text-sm">
                                {tituloLimpo(l.titulo)}
                              </span>
                              <button
                                type="button"
                                disabled={ocupado}
                                onClick={() => marcar(selecionada.id, l.id)}
                                className="min-h-10 text-xs font-semibold text-bordo"
                              >
                                {meu.casas?.[selecionada.id]?.id === l.id
                                  ? "confirmado"
                                  : "confirmar"}
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-cinza">
                          Ainda não há uma leitura concluída que possa preencher
                          esta casa.
                        </p>
                      )}
                      {d.meuParticipante?.detalhe?.bingoManual?.[
                        selecionada.id
                      ] ? (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => marcar(selecionada.id, null)}
                          className="mt-2 min-h-10 text-sm font-semibold text-bordo"
                        >
                          remover associação manual
                        </button>
                      ) : null}
                      {sugeridos.length ? (
                        <div className="mt-3">
                          <p className="text-xs font-semibold text-cinza">
                            da sua estante
                          </p>
                          {sugeridos.map((l) => (
                            <Link
                              key={l.id}
                              href={`/livro/${l.id}`}
                              className="flex min-h-11 items-center gap-2 text-sm text-bordo"
                            >
                              <CapaLivro
                                titulo=""
                                capa={l.capa}
                                cor={corDoLivro(l.id)}
                                className="w-7"
                              />
                              <span className="flex-1">
                                {tituloLimpo(l.titulo)}
                              </span>
                              ›
                            </Link>
                          ))}
                        </div>
                      ) : null}
                      <Link
                        href="/buscar"
                        className="mt-2 block text-sm font-semibold text-bordo"
                      >
                        buscar outro livro →
                      </Link>
                    </>
                  ) : null}
                </div>
              ) : null}
            </Secao>
          ) : d.tipo === "bingo" && !participo ? (
            <Secao titulo="a cartela do desafio">
              <div className="grid grid-cols-3 gap-2">
                {casas.map((c) => (
                  <p
                    key={c.id}
                    className="grid min-h-24 place-items-center rounded-2xl bg-papel p-2 text-center text-[12px]"
                  >
                    {c.texto}
                  </p>
                ))}
              </div>
            </Secao>
          ) : null}
          {participo && d.tipo !== "bingo" ? (
            <Secao titulo="o que já contou">
              {livrosContados.length ? (
                <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-8 lg:overflow-visible lg:px-0">
                  {livrosContados.map((l, i) => (
                    <li key={`${l.id}-${i}`} className="w-[72px] flex-none lg:w-auto"><Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></Link></li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-cinza">{d.tipo === "dias" || d.tipo === "minutos" ? "cada leitura que você registra entra aqui sozinha" : "os livros que você marcar na estante entram aqui sozinhos"}</p>
              )}
              {ativo && (d.tipo === "minutos" || d.tipo === "dias") ? <Link href="/foco" className="mt-3 inline-flex min-h-11 items-center rounded-full bg-papel px-5 text-[13px] font-semibold text-ameixa">abrir o modo foco</Link> : null}
            </Secao>
          ) : null}
          {sugestoes.length ? (
            <Secao titulo="podem ser os próximos">
              <ul className="grid grid-cols-4 gap-3 lg:grid-cols-8">
                {sugestoes.map((l) => <li key={l.id}><Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></Link></li>)}
              </ul>
            </Secao>
          ) : null}
        </div>
        <aside className="min-w-0 space-y-8">
          {participo || dono ? (
            <Secao titulo="quem está junto">
              {d.mostrar_ranking === false && !dono ? (
                <p className="text-[13px] text-cinza">{num(d.numeroParticipantes ?? pessoas.length)} {(d.numeroParticipantes ?? pessoas.length) === 1 ? "pessoa" : "pessoas"} neste desafio. cada uma vê só o próprio progresso.</p>
              ) : (
                <ul className="space-y-4 rounded-[26px] bg-creme-quente p-5 text-texto-post">
                  {pessoas.map((p) => (
                    <li key={p.usuario_id} className="flex items-center gap-3">
                      <Avatar pessoa={p.pessoa ?? null} tamanho={40} />
                      <span className="min-w-0 flex-1">
                        <span className="flex justify-between gap-2 text-[13px]"><span className="truncate font-semibold">{p.usuario_id === eu ? "você" : nomeDe(p.pessoa)}</span><span className="flex flex-none items-center gap-1">{p.concluido_em ? <Estrela className="size-4 text-bordo" /> : null}{num(p.progresso)}</span></span>
                        <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-(--vazio)"><span className="block h-full rounded-full bg-(--marca)" style={{ width: `${Math.min(100, (100 * p.progresso) / Math.max(1, d.meta))}%` }} /></span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {participo && d.config?.juntos && d.mostrar_ranking === false ? <p className="mt-3 text-[13px] text-cinza">você somou <b className="font-semibold text-ameixa">{num(meu.progresso)}</b> e os outros, {num(d.outros ?? 0)}</p> : null}
              {convida ? <button type="button" onClick={() => void compartilhar()} className="mt-4 min-h-12 w-full rounded-full bg-(--marca) px-5 text-[15px] font-semibold text-(--estrela)">{copiado ? "link copiado" : "convidar"}</button> : null}
              {convida && d.codigo && dono ? <p className="mt-2 text-center text-[13px] text-cinza">código <b className="font-semibold tracking-widest text-ameixa">{d.codigo}</b></p> : null}
            </Secao>
          ) : null}
          {dono && solicitacoes.erro ? (
            <ErroOuFalta
              erro={solicitacoes.erro}
              onTentar={solicitacoes.recarregar}
            />
          ) : null}
          {dono && !!solicitacoes.dados?.length ? (
            <Secao titulo="querem entrar">
              <ul className="space-y-3">
                {solicitacoes.dados.map((s) => (
                  <li
                    key={s.usuario_id}
                    className="rounded-2xl bg-papel p-4"
                  >
                    <div className="flex items-center gap-2">
                      <Avatar pessoa={s.pessoa ?? null} tamanho={30} />
                      <b className="text-sm">{nomeDe(s.pessoa)}</b>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        disabled={ocupado || !aberto}
                        onClick={() =>
                          void acao(async () =>
                            responderSolicitacao(id, s.usuario_id, true),
                          )
                        }
                        className={botao + " flex-1"}
                      >
                        aceitar
                      </button>
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() =>
                          void acao(async () =>
                            responderSolicitacao(id, s.usuario_id, false),
                          )
                        }
                        className={secundario + " flex-1"}
                      >
                        recusar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </Secao>
          ) : null}
          {eu && (participo || dono) && visibilidadeDe(d) !== "privado" ? <MuralDesafio key={id + eu} id={id} eu={eu} dono={dono} aberto={aberto} /> : null}
          <Regras d={d} />
        </aside>
      </div>
      {menu ? (
        <PainelContextual titulo="opções do desafio" aoFechar={() => setMenu(false)} fecharFora>
              <div className="flex flex-col divide-y divide-linha pt-2">
                {dono && !d.cancelado_em ? (
                  <Link
                    href={`/desafios/${id}/editar`}
                    className="flex min-h-14 items-center text-[15px] font-medium text-texto-post"
                  >
                    editar
                  </Link>
                ) : null}
                {participo && !dono ? (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={async () => {
                      if (
                        await confirmar(
                          "sair do desafio? sua participação e selo serão removidos.", { sim: "sair do desafio", perigo: true },
                        )
                      )
                        void acao(async () => {
                          await sairDoDesafio(id);
                          router.replace("/juntos?ver=desafios");
                        });
                    }}
                    className="min-h-14 text-left text-[15px] font-semibold text-bordo"
                  >
                    sair do desafio
                  </button>
                ) : null}
                {dono && aberto ? (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={async () => {
                      if (
                        await confirmar(
                          "cancelar o desafio para todos? o histórico será preservado.", { sim: "cancelar desafio", nao: "manter desafio", perigo: true },
                        )
                      )
                        { setMenu(false); void acao(async () => cancelarDesafio(id)); }
                    }}
                    className="min-h-14 text-left text-[15px] font-semibold text-bordo"
                  >
                    cancelar desafio
                  </button>
                ) : null}
                {dono ? (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={async () => {
                      if (
                        await confirmar(
                          "apagar este desafio e todo o histórico de todos os participantes? esta ação não pode ser desfeita.", { sim: "apagar definitivamente", perigo: true },
                        )
                      )
                        void acao(async () => {
                          await apagarDesafio(id);
                          router.replace("/juntos?ver=desafios");
                        });
                    }}
                    className="min-h-14 text-left text-[15px] font-semibold text-bordo"
                  >
                    apagar definitivamente
                  </button>
                ) : null}
              </div>
        </PainelContextual>
      ) : null}
    </div>
  );
}
export default function DesafioPage() {
  return (
    <AppShell aba="juntos" menuCelular={false}>
      <ComConta>
        <Detalhe />
      </ComConta>
    </AppShell>
  );
}
