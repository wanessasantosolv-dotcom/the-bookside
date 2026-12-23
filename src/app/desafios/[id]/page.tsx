"use client";
import { confirmar } from "@/components/ui/Confirmacao";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useModoEscuro } from "@/components/Aparencia";
import { CapaLivro } from "@/components/CapaLivro";
import { CapaDesafio } from "@/components/desafios/CapaDesafio";
import { CompartilharSelo } from "@/components/desafios/CompartilharSelo";
import { MuralDesafio } from "@/components/desafios/MuralDesafio";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { Segmentos } from "@/components/desafios/Segmentos";
import { COR_DO_DESAFIO } from "@/components/desafios/Desenho";
import { paletaDe } from "@/components/compartilhar/paletas";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { tituloLimpo } from "@/components/numeros/jornada/Pecas";
import { temaApp } from "@/lib/temas";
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
function Secao({
  titulo,
  children,
  recolhivel,
}: {
  titulo: string;
  children: React.ReactNode;
  recolhivel?: boolean;
}) {
  if (recolhivel)
    return (
      <details className="group rounded-2xl border border-linha bg-creme-quente p-4 lg:p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
          <Titulo>{titulo}</Titulo>
          <span aria-hidden className="text-bordo transition-transform group-open:rotate-90">›</span>
        </summary>
        <div className="mt-3">{children}</div>
      </details>
    );
  return (
    <section className="rounded-2xl border border-linha bg-creme-quente p-4 lg:p-5">
      <Titulo className="mb-3">{titulo}</Titulo>
      {children}
    </section>
  );
}
function Regras({ d }: { d: Desafio }) {
  return (
    <Secao titulo="regulamento" recolhivel>
      <p className="text-sm leading-relaxed text-cinza">{porQueConta(d)}</p>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between gap-3 border-b border-linha pb-2">
          <dt>Período</dt>
          <dd>
            {dia(d.inicio)} a {dia(d.fim)}
          </dd>
        </div>
        <div className="flex justify-between gap-3 border-b border-linha pb-2">
          <dt>Visibilidade</dt>
          <dd>{nomesDeVisibilidade[visibilidadeDe(d)]}</dd>
        </div>
        <div className="flex justify-between gap-3 border-b border-linha pb-2">
          <dt>Participação</dt>
          <dd>{d.entrada === "aprovacao" ? "por aprovação" : "livre"}</dd>
        </div>
        {d.limite_participantes ? (
          <div className="flex justify-between gap-3 border-b border-linha pb-2">
            <dt>Vagas</dt>
            <dd>
              {d.numeroParticipantes ?? 0} de {d.limite_participantes}
            </dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3 border-b border-linha pb-2">
          <dt>Entrada após início</dt>
          <dd>{d.aceitar_apos_inicio === false ? "não" : "sim"}</dd>
        </div>
        {d.tipo === "bingo" ? (
          <>
            <div className="flex justify-between gap-3 border-b border-linha pb-2">
              <dt>Registro</dt>
              <dd>
                {d.config?.registro === "misto"
                  ? "por confirmação"
                  : "automático + casas livres"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-linha pb-2">
              <dt>Reutilizar livro</dt>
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
        Como funcionam os desafios? →
      </Link>
    </Secao>
  );
}
function Detalhe() {
  const { id } = useParams<{ id: string }>(),
    router = useRouter(),
    eu = useMeuId(),
    livros = usePerfil((s) => s.livros),
    escuro = useModoEscuro();
  const [casa, setCasa] = useState<string | null>(null),
    [feedback, setFeedback] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [copiado, setCopiado] = useState(false),
    [partilharSelo, setPartilharSelo] = useState(false);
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
        <h1 className="font-revista text-2xl">desafio indisponível</h1>
        <p className="mt-2 text-sm text-cinza">
          Ele pode ser privado ou você precisa de um convite para entrar.
        </p>
        <Link href="/desafios" className="mt-4 block font-semibold text-bordo">
          voltar aos desafios
        </Link>
      </div>
    );
  const participo = consulta.dados.participo.has(id),
    estado = prazoDoDesafio(d),
    ativo = estado === "ativo",
    aberto = ativo || estado === "agendado",
    concluido = !!d.meuParticipante?.concluido_em;
  const meu = calcularProgresso(d, livros),
    total = participo ? progressoTotal(d, meu.progresso) : 0,
    ritmo =
      participo && ativo && !concluido ? ritmoPara(d, total, livros) : null;
  const pessoas = consulta.dados.participantes
    .filter((p) => p.desafio_id === id)
    .map((p) => (p.usuario_id === eu ? { ...p, progresso: meu.progresso } : p))
    .sort((a, b) => b.progresso - a.progresso);
  const variante = temaApp(d.config?.tema)?.[escuro ? "escuro" : "claro"],
    base = paletaDe(COR_DO_DESAFIO[d.tipo], escuro ? "escuro" : "claro"),
    pal = variante
      ? {
          fundo: variante.fundo,
          texto: variante.texto,
          acento: variante.primaria,
        }
      : base;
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
      ? `${location.origin}/desafios?codigo=${d.codigo}`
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
  return (
    <main className="largura-app mx-auto w-full max-w-[1150px] px-5 pb-20 pt-5 lg:px-8 lg:pt-8">
      <header className="mb-4 flex items-center justify-between">
        <Link
          href="/desafios"
          className="min-h-10 text-sm font-semibold text-bordo"
        >
          ← desafios
        </Link>
        {dono && !d.cancelado_em ? (
          <Link
            href={`/desafios/${id}/editar`}
            className="min-h-10 text-sm font-semibold text-bordo"
          >
            editar desafio
          </Link>
        ) : null}
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <section
            className="rounded-3xl p-5 lg:p-7"
            style={{ background: pal.fundo, color: pal.texto }}
          >
            <CapaDesafio config={d.config} className="mb-5 grid min-h-[128px] place-items-center p-4 lg:min-h-[180px]">
              <SeloIlustrado d={d} progresso={concluido ? undefined : total} marcadas={participo ? meu.bingo : undefined} carimbo={concluido ? new Date(d.meuParticipante!.concluido_em!).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "") : undefined} apagado={!concluido && !aberto} className="w-[98px] rotate-3 lg:w-[122px]" />
            </CapaDesafio>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="rounded-full border border-current/30 px-3 py-1">
                {nomesDeVisibilidade[visibilidadeDe(d)]}
              </span>
              <span>
                {d.config?.juntos
                  ? "meta coletiva"
                  : d.visibilidade === "privado"
                    ? "pessoal"
                    : "meta individual"}
              </span>
            </div>
            <div className="mt-5 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="break-words font-revista text-[32px] leading-tight lg:text-[42px]">
                  {d.titulo}
                </h1>
                {d.descricao ? (
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {d.descricao}
                  </p>
                ) : null}
                <p className="mt-3 text-sm">
                  {estado === "cancelado"
                    ? "cancelado"
                    : estado === "agendado"
                      ? `começa em ${dia(d.inicio)}`
                      : estado === "encerrado"
                        ? `terminou em ${dia(d.fim)}`
                        : diasRestantes(d.fim) === 0
                          ? "último dia"
                          : `até ${dia(d.fim)}`}
                </p>
              </div>

            </div>
            <div className="mt-5 border-t border-current/20 pt-4">
              <p
                className="text-[56px] leading-none font-medium tracking-tight"
                style={{ color: pal.acento }}
              >
                {participo ? <>{num(total)}<span className="ml-2 text-[22px] opacity-70">de {num(d.meta)}</span></> : num(d.meta)}
              </p>
              <p className="mt-1 text-sm">
                {d.config?.filtro === "autor-novo"
                  ? "autores novos"
                  : unidade[d.tipo][d.meta === 1 ? 0 : 1]}{" "}
                · {d.numeroParticipantes ?? pessoas.length} participante(s)
                {concluido ? " · concluído" : ""}
              </p>
              {participo ? <Segmentos valor={total} meta={d.meta} cor={pal.acento} className="mt-4" /> : null}
            </div>
            {concluido && participo ? <button type="button" onClick={() => setPartilharSelo(true)} className="mt-4 min-h-11 w-full rounded-full border border-current/40 px-4 text-sm font-semibold">compartilhar minha conquista</button> : null}
            {partilharSelo && concluido && participo ? <CompartilharSelo d={d} fechar={() => setPartilharSelo(false)} /> : null}
            {!participo ? (
              <div className="mt-5">
                {d.solicitacaoPendente ? (
                  <>
                    <p className="text-sm font-semibold">
                      Sua solicitação está aguardando aprovação.
                    </p>
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() =>
                        void acao(async () => retirarSolicitacao(id))
                      }
                      className="mt-2 min-h-10 text-sm font-semibold underline"
                    >
                      retirar solicitação
                    </button>
                  </>
                ) : podeEntrar ? (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={entrar}
                    className="min-h-12 w-full rounded-full px-4 font-semibold disabled:opacity-50"
                    style={{ background: pal.acento, color: pal.fundo }}
                  >
                    {d.entrada === "aprovacao"
                      ? "solicitar participação"
                      : "participar do desafio"}
                  </button>
                ) : (
                  <p className="text-sm font-semibold">
                    Inscrições indisponíveis.
                  </p>
                )}
              </div>
            ) : null}
          </section>
          {feedback ? (
            <p
              role="status"
              className="rounded-xl border border-linha bg-creme-quente p-3 text-sm text-bordo"
            >
              {feedback}
            </p>
          ) : null}
          {participo && d.tipo === "bingo" ? (
            <Secao titulo="a sua cartela">
              <p className="mb-3 text-sm text-cinza">
                Toque em uma casa para ver o critério, livros elegíveis e
                sugestões.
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
                        className={`relative flex aspect-[.84] w-full flex-col justify-end overflow-hidden rounded-lg border-2 text-left ${casa === c.id ? "border-bordo" : "border-linha"}`}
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
                <div className="mt-4 rounded-xl border border-linha p-3">
                  <h3 className="font-revista text-xl">{selecionada.texto}</h3>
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
                    className="grid min-h-20 place-items-center rounded-lg border border-linha p-2 text-center text-xs"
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
                <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {livrosContados.map((l, i) => (
                    <li key={`${l.id}-${i}`}>
                      <Link
                        href={`/livro/${l.id}`}
                        aria-label={tituloLimpo(l.titulo)}
                      >
                        <CapaLivro
                          titulo={tituloLimpo(l.titulo)}
                          capa={l.capa}
                          cor={corDoLivro(l.id)}
                          className="w-full"
                        />
                        <p className="mt-1 line-clamp-2 text-xs text-cinza">
                          {tituloLimpo(l.titulo)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-cinza">
                  {d.tipo === "dias" || d.tipo === "minutos"
                    ? "Suas sessões de leitura registradas alimentam este progresso."
                    : "As leituras elegíveis aparecem aqui conforme você registra."}
                </p>
              )}
            </Secao>
          ) : null}
          {participo && ativo ? (
            <Secao titulo="registrar progresso">
              <p className="text-sm leading-relaxed text-cinza">
                Registre na estante ou no foco; a Bookside atualiza o desafio
                com os dados que atendem às regras.{" "}
                {d.tipo === "bingo"
                  ? "As casas personalizadas são confirmadas na cartela."
                  : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href="/estantes"
                  className="inline-flex min-h-11 items-center rounded-full bg-bordo px-4 text-sm font-semibold text-creme"
                >
                  abrir estante
                </Link>
                <Link
                  href="/foco"
                  className="inline-flex min-h-11 items-center rounded-full border border-linha px-4 text-sm font-semibold text-bordo"
                >
                  modo foco
                </Link>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => void acao(async () => {})}
                  className={secundario}
                >
                  atualizar progresso
                </button>
              </div>
              {sugestoes.length ? (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-cinza">
                    livros da sua estante que podem contar
                  </p>
                  {sugestoes.map((l) => (
                    <Link
                      key={l.id}
                      href={`/livro/${l.id}`}
                      className="mt-2 flex items-center gap-3 text-sm font-semibold text-bordo"
                    >
                      <CapaLivro
                        titulo=""
                        capa={l.capa}
                        cor={corDoLivro(l.id)}
                        className="w-10"
                      />
                      <span className="flex-1">{tituloLimpo(l.titulo)}</span>›
                    </Link>
                  ))}
                </div>
              ) : null}
            </Secao>
          ) : null}
        </div>
        <aside className="min-w-0 space-y-5">
          {ritmo ? (
            <Secao titulo="para terminar a tempo">
              <p className="font-revista text-2xl text-bordo">{ritmo.ritmo}</p>
              <p className="mt-1 text-sm text-cinza">{ritmo.como}</p>
            </Secao>
          ) : null}
          <Regras d={d} />
          {eu && (participo || dono) && visibilidadeDe(d) !== "privado" ? <MuralDesafio key={id + eu} id={id} eu={eu} dono={dono} aberto={aberto} /> : null}
          {participo && d.config?.juntos ? (
            <Secao titulo="sua contribuição">
              <p className="font-revista text-2xl text-bordo">
                {num(meu.progresso)}
              </p>
              <p className="text-sm text-cinza">
                Outras pessoas contribuíram com {num(d.outros ?? 0)}.
              </p>
            </Secao>
          ) : null}
          {participo || dono ? (
            <Secao
              titulo={
                d.mostrar_ranking === false
                  ? "participantes"
                  : "quem está lendo junto"
              }
            >
              {d.mostrar_ranking === false && !dono ? (
                <p className="text-sm text-cinza">
                  O progresso individual dos outros participantes é privado.
                </p>
              ) : (
                <ul className="divide-y divide-linha">
                  {pessoas.map((p) => (
                    <li
                      key={p.usuario_id}
                      className="flex items-center gap-2 py-2"
                    >
                      <Avatar pessoa={p.pessoa ?? null} tamanho={30} />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                        {p.usuario_id === eu ? "você" : nomeDe(p.pessoa)}
                      </span>
                      <span className="text-xs text-cinza">
                        {num(p.progresso)} {p.concluido_em ? "✓" : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {aberto &&
              ((d.codigo && dono) ||
                visibilidadeDe(d) === "publico" ||
                visibilidadeDe(d) === "clube") ? (
                <button
                  type="button"
                  onClick={() => void compartilhar()}
                  className={secundario + " mt-3 w-full"}
                >
                  {copiado ? "link copiado" : "compartilhar convite"}
                  {d.codigo && dono ? ` · ${d.codigo}` : ""}
                </button>
              ) : null}
            </Secao>
          ) : null}
          {dono && solicitacoes.erro ? (
            <ErroOuFalta
              erro={solicitacoes.erro}
              onTentar={solicitacoes.recarregar}
            />
          ) : null}
          {dono && !!solicitacoes.dados?.length ? (
            <Secao titulo="solicitações de entrada">
              <ul className="space-y-3">
                {solicitacoes.dados.map((s) => (
                  <li
                    key={s.usuario_id}
                    className="rounded-xl border border-linha p-3"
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
          {participo || dono ? (
            <Secao titulo="gerenciar desafio">
              <div className="flex flex-col gap-2">
                {dono && !d.cancelado_em ? (
                  <Link
                    href={`/desafios/${id}/editar`}
                    className="inline-flex min-h-11 items-center font-semibold text-bordo"
                  >
                    editar informações e permissões →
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
                          router.push("/desafios");
                        });
                    }}
                    className="min-h-11 text-left text-sm font-semibold text-bordo"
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
                        void acao(async () => cancelarDesafio(id));
                    }}
                    className="min-h-11 text-left text-sm font-semibold text-bordo"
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
                          router.push("/desafios");
                        });
                    }}
                    className="min-h-11 text-left text-sm font-semibold text-bordo"
                  >
                    apagar definitivamente
                  </button>
                ) : null}
              </div>
            </Secao>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
export default function DesafioPage() {
  return (
    <AppShell aba="inicio" menuCelular={false}>
      <ComConta>
        <Detalhe />
      </ComConta>
    </AppShell>
  );
}
