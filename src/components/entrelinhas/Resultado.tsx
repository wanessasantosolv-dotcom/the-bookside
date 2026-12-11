"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Baralho, movimentoReduzido, type FaseBaralho } from "@/components/entrelinhas/Baralho";
import { ArteCarta } from "@/components/entrelinhas/Carta";
import { DESENHOS, estrela, tomDoFundo } from "@/components/entrelinhas/desenhos";
import css from "@/components/entrelinhas/jogo.module.css";
import { Recomendacoes } from "@/components/entrelinhas/Recomendacoes";
import { compartilharCarta, type FormatoPeca } from "@/components/entrelinhas/compartilhar";
import { CapaLivro } from "@/components/CapaLivro";
import { cartasDoClube, cartasDosAmigos, contagemDasCartas, type PessoaComCarta } from "@/lib/cartas-amigos";
import { corDoLivro } from "@/lib/cores";
import { criarDesafio, diaHoje, meusDesafios } from "@/lib/desafios";
import { CARTAS, CATALOGO, ehCarta, nomeDaCarta, pontuar, type CartaId, type Forma } from "@/lib/entrelinhas";
import { DESAFIO_DA_CARTA, FICHA, GENEROS_DA_CARTA, OPOSTA, PROXIMA, ROTULOS_FICHA, partesDoGrifo } from "@/lib/entrelinhas-conteudo";
import { marcarVisibilidade, useEntrelinhas } from "@/lib/entrelinhas-store";
import { generosValidosDoLivro } from "@/lib/genero-seguro";
import { usePerfil } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";

const MARCA = ["#ecaabb", "#f1dfa0", "#d5dd76", "#c9d3f2"];
const titulo = "mb-3.5 text-[21px] leading-tight font-medium tracking-[-.025em]";
const bloco = "rounded-[20px] bg-creme-quente";
const Icone = ({ d }: { d: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const Estrela = ({ cor, tamanho }: { cor: string; tamanho: number }) => <svg aria-hidden viewBox="0 0 24 24" width={tamanho} height={tamanho} className="flex-none" dangerouslySetInnerHTML={{ __html: `<g fill="${cor}">${estrela(12, 12, 12)}</g>` }} />;

function Avatar({ p, cor }: { p: PessoaComCarta["pessoa"]; cor: string }) {
  return (
    <span className="-ml-2 grid size-[26px] place-items-center overflow-hidden rounded-full text-[11px] font-semibold text-ameixa ring-2 ring-creme first:ml-0" style={{ background: cor }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.foto ? <img src={p.foto} alt="" className="size-full object-cover" /> : (p.nome ?? p.usuario ?? "?").slice(0, 1).toUpperCase()}
    </span>
  );
}

/** os desafios de carta em que participo e que ainda valem */
async function desafiosDeCarta(): Promise<Record<string, string>> {
  const { desafios, participo } = await meusDesafios();
  const hoje = diaHoje();
  return Object.fromEntries(desafios.filter((x) => x.modelo?.startsWith("carta-") && participo.has(x.id) && x.fim >= hoje).map((x) => [x.modelo!, x.id]));
}

export function ResultadoCarta({
  carta: minha,
  afinidade,
  execucaoId,
  respostas,
  revelar = false,
  aoAbrir,
  refazer,
  consulta = false,
  formaDaOutra = null,
}: {
  carta: CartaId;
  afinidade: CartaId | null;
  execucaoId: string;
  /** resultados antigos não guardaram as respostas neste aparelho */
  respostas?: Record<string, string>;
  /** acabou de responder: a carta ainda está no baralho */
  revelar?: boolean;
  aoAbrir?: () => void;
  refazer: () => void;
  consulta?: boolean;
  formaDaOutra?: Forma | null;
}) {
  const [fase, setFase] = useState<FaseBaralho>(revelar ? "embaralhando" : "aberta");
  // as oito cartas embaixo: dá para espiar outra sem perder a sua
  const [vista, setVista] = useState<CartaId>(minha);
  const k = vista;
  const c = CATALOGO[k];
  const eu = useMeuId();
  const noPerfil = usePerfil((s) => s.cartaLiteraria);
  const atualizar = usePerfil((s) => s.atualizar);
  const tratamento = usePerfil((s) => s.tratamento);
  const livros = usePerfil((s) => s.livros);
  const forma = consulta ? formaDaOutra : tratamento;
  const nome = nomeDaCarta(k, forma);
  const [confirmar, setConfirmar] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [formato, setFormato] = useState<FormatoPeca>("stories");
  const [gerando, setGerando] = useState(false);
  const [criando, setCriando] = useState(false);
  // os desafios de carta em que já estou (modelo → id); null enquanto consulta
  const [meusDaCarta, setMeusDaCarta] = useState<Record<string, string> | null>(null);
  const [amigos, setAmigos] = useState<PessoaComCarta[]>([]);
  const [clube, setClube] = useState<{ nome: string; cartas: PessoaComCarta[] } | null>(null);
  const [geral, setGeral] = useState<Record<CartaId, number> | null>(null);
  const aberta = fase === "aberta";
  const temCarta = useEntrelinhas((s) => !!s.resultado);
  const jaGuardada = noPerfil?.carta === minha;

  useEffect(() => {
    if (!eu || consulta) return;
    let vivo = true;
    cartasDosAmigos().then((r) => vivo && setAmigos(r), () => {});
    cartasDoClube().then((r) => vivo && setClube(r), () => {});
    contagemDasCartas().then((r) => vivo && setGeral(r), () => {});
    return () => {
      vivo = false;
    };
  }, [eu, consulta]);

  useEffect(() => {
    if (!eu || consulta) return;
    let vivo = true;
    desafiosDeCarta().then((r) => vivo && setMeusDaCarta(r), () => vivo && setMeusDaCarta({}));
    return () => {
      vivo = false;
    };
  }, [eu, consulta]);

  const pontos = useMemo(() => (respostas ? pontuar(respostas) : null), [respostas]);
  const total = pontos ? Object.values(pontos).reduce((a, b) => a + b, 0) || 1 : 1;
  const mistura = pontos ? [...CARTAS].sort((a, b) => pontos[b] - pontos[a]).slice(0, 3) : [];
  const oposta = OPOSTA[k];
  const dupla = CARTAS.filter((x) => x !== k && x !== oposta).sort((a, b) => (pontos ? pontos[b] - pontos[a] : 0) || Number(b === PROXIMA[k]) - Number(a === PROXIMA[k]))[0];
  const naEstante = useMemo(() => {
    const chaves = GENEROS_DA_CARTA[k];
    return livros.filter((l) => l.status === "lido" && generosValidosDoLivro(l).some((g) => chaves.some((ch) => g.toLowerCase().includes(ch)))).slice(0, 8);
  }, [livros, k]);
  const amigosDaCarta = amigos.filter((a) => a.carta === k);
  const totalGeral = geral ? Object.values(geral).reduce((a, b) => a + b, 0) : 0;
  const d = DESAFIO_DA_CARTA[k];

  function guardar() {
    if (noPerfil && noPerfil.carta !== minha && !confirmar) return setConfirmar(true);
    atualizar({ cartaLiteraria: { carta: minha, em: new Date().toISOString(), forma: tratamento ?? undefined } });
    if (execucaoId) void marcarVisibilidade(execucaoId, true);
    setConfirmar(false);
    setAviso(null);
  }

  async function compartilhar() {
    setGerando(true);
    setAviso(null);
    try {
      const r = await compartilharCarta(minha, formato, forma);
      if (r === "baixado") setAviso("A imagem da carta foi baixada.");
    } catch {
      setAviso("Não foi possível gerar a imagem agora.");
    } finally {
      setGerando(false);
    }
  }

  async function comecarDesafio() {
    setCriando(true);
    const modelo = `carta-${k}`;
    try {
      // confere de novo antes de criar (outra aba ou outro aparelho)
      const ja = await desafiosDeCarta();
      const id = ja[modelo] ?? (await criarDesafio({ titulo: d.titulo, tipo: "livros", meta: d.meta, inicio: diaHoje(), fim: `${new Date().getFullYear()}-12-31`, modelo }));
      setMeusDaCarta({ ...ja, [modelo]: id });
    } catch {
      setAviso("Não foi possível começar o desafio agora.");
    } finally {
      setCriando(false);
    }
  }

  function espiar(x: CartaId) {
    setVista(x);
    window.scrollTo({ top: 0, behavior: movimentoReduzido() ? "auto" : "smooth" });
  }

  return (
    <main
      className="flex min-h-dvh flex-col overflow-x-clip bg-creme font-sans text-ameixa transition-[background-color] duration-1000"
      style={aberta ? { backgroundColor: `color-mix(in srgb, ${DESENHOS[k].g} ${tomDoFundo(k) * 100}%, var(--color-creme))` } : undefined}
    >
      <header className="mx-auto flex h-14 w-full max-w-[600px] flex-none items-center px-3 pt-[env(safe-area-inset-top)]">
        <Link href="/descobrir" className="flex min-h-11 items-center px-2 text-[14px] font-semibold text-bordo">
          ‹ sair
        </Link>
      </header>

      <div className="mx-auto flex w-full max-w-[560px] flex-col items-center px-5 text-center">
        <h1 aria-live="polite" className="grid min-h-[62px] place-items-center text-[26px] leading-[1.15] font-medium tracking-[-.025em] text-balance">
          {fase === "embaralhando" ? "embaralhando…" : fase === "pronta" ? "a sua carta está no topo" : nome}
        </h1>
        <Baralho
          key={revelar ? "revelar" : "aberta"}
          carta={k}
          forma={forma}
          revelar={revelar}
          aoMudar={(f) => {
            setFase(f);
            if (f === "aberta") setTimeout(() => aoAbrir?.(), movimentoReduzido() ? 0 : 1500);
          }}
        />
        <p className="mt-3.5 mb-5 min-h-6 text-[15px] text-cinza">{fase === "pronta" ? "gire a carta para o lado ou toque" : aberta ? "passe o dedo na carta" : ""}</p>
      </div>

      {aberta ? (
        <div className={`flex-1 rounded-t-[32px] bg-creme ${revelar ? css.sobe : ""}`} style={revelar ? { animationDelay: movimentoReduzido() ? "0s" : "1s" } : undefined}>
          <div className="mx-auto w-full max-w-[560px] space-y-5 px-5 pt-4 pb-[max(28px,env(safe-area-inset-bottom))]">
            <section>
              <div className="rounded-r-[24px] bg-creme-quente px-4 py-4 sm:px-6"><p className="font-revista text-[21px] leading-[1.3] font-semibold text-bordo italic">{c.assinatura}</p>
              <p key={k} className="mt-2 text-[15px] leading-[1.6]">
                {partesDoGrifo(k).map((x, i) =>
                  x.grifo ? (
                    <mark key={i} className={css.grifo} style={{ "--m": MARCA[Math.floor(i / 2) % 4], "--d": `${(revelar ? 1.4 : 0.35) + Math.floor(i / 2) * 0.28}s` } as CSSProperties}>
                      {x.texto}
                    </mark>
                  ) : (
                    x.texto
                  ),
                )}
              </p>
              <div aria-hidden className="mt-3 flex items-center justify-center gap-2"><span className="h-px w-10 bg-[#e5d594]" /><Estrela cor="#e5d594" tamanho={13} /><span className="h-px w-10 bg-[#e5d594]" /></div></div>
              <p className="mt-3 text-[14px] leading-snug text-ameixa"><span className="font-semibold text-bordo">gênero de cabeceira:</span> {FICHA[k][1]}</p>
              {afinidade && k === minha ? (
                <p className="mt-1.5 text-[14px]">
                  Também tem um pouco de <b className="font-semibold">{nomeDaCarta(afinidade, forma)}</b> em você.
                </p>
              ) : null}

              {consulta ? (
                <Link href={temCarta ? "/nas-entrelinhas?ver=carta" : "/nas-entrelinhas"} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">
                  {temCarta ? "Ver minha carta" : "Descobrir minha carta"}
                </Link>
              ) : k !== minha ? (
                <button type="button" onClick={() => espiar(minha)} className="mt-6 min-h-11 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">
                  Voltar para a minha carta
                </button>
              ) : confirmar ? (
                <div className={`${bloco} mt-6 p-[18px]`}>
                  <p className="text-[15px]">
                    Seu perfil mostra <b className="font-semibold">{ehCarta(noPerfil?.carta) ? nomeDaCarta(noPerfil.carta, forma) : "outra carta"}</b>. Trocar por {nome}?
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={guardar} className="min-h-11 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">
                      Trocar
                    </button>
                    <button type="button" onClick={() => setConfirmar(false)} className="min-h-11 rounded-full px-5 text-[15px] font-semibold shadow-[inset_0_0_0_1.5px_var(--color-bege)]">
                      Manter a atual
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  {jaGuardada ? (
                    <Link href="/perfil" className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-[18px] text-[15px] font-semibold text-oliva shadow-[inset_0_0_0_1.5px_var(--color-bege)]">
                      ✓ no seu perfil
                    </Link>
                  ) : (
                    <button type="button" onClick={guardar} className="inline-flex min-h-11 items-center gap-[7px] rounded-full bg-bordo px-[18px] text-[15px] font-semibold text-creme">
                      <Icone d="M6 3h12v18l-6-4-6 4z" />
                      guardar no perfil
                    </button>
                  )}
                  <span className="inline-flex min-h-11 items-center rounded-full shadow-[inset_0_0_0_1.5px_var(--color-bege)]">
                    <button type="button" onClick={compartilhar} disabled={gerando} className="inline-flex min-h-11 items-center gap-[7px] pr-2 pl-[18px] text-[15px] font-semibold disabled:opacity-50">
                      <Icone d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7" />
                      {gerando ? "preparando…" : "compartilhar"}
                    </button>
                    <label className="relative border-l border-bege">
                      <span className="sr-only">Formato da imagem</span>
                      <select value={formato} onChange={(e) => setFormato(e.target.value as FormatoPeca)} className="min-h-11 appearance-none bg-transparent pr-7 pl-2.5 text-[13px] text-cinza">
                        <option value="stories">stories</option>
                        <option value="quadrado">quadrado</option>
                        <option value="vertical">vertical</option>
                      </select>
                      <span aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[10px] text-cinza">▾</span>
                    </label>
                  </span>
                </div>
              )}
              {aviso ? (
                <p role="status" className="mt-2.5 text-[14px] text-cinza">
                  {aviso}
                </p>
              ) : null}
            </section>

            {consulta ? null : (
              <details className="group rounded-[20px] border border-linha bg-creme-quente px-4">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-semibold text-[14px] text-bordo [&::-webkit-details-marker]:hidden">
                  explorar mais sobre sua carta <span aria-hidden><span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span></span>
                </summary>
                <div className="space-y-6 border-t border-linha pt-4 pb-4">
                <dl className="grid grid-cols-2 gap-3">
                  {FICHA[k].map((x, n) => n === 1 ? null : (
                    <div key={n}><dt className="text-[12px] font-semibold text-bordo">{ROTULOS_FICHA[n]}</dt><dd className="mt-1 text-[13px]">{x}</dd></div>
                  ))}
                </dl>
                <section>
                  <h2 className={titulo}>o desafio da sua carta</h2>
                  <div className="flex items-center gap-3.5 rounded-[22px] p-4" style={{ background: `${DESENHOS[k].g}22` }}>
                    <Estrela cor={DESENHOS[k].g} tamanho={64} />
                    <div className="min-w-0">
                      <p className="text-[17px] font-semibold">{d.titulo}</p>
                      <p className="mt-0.5 text-[14px]">{d.texto} Até o fim do ano.</p>
                      <p className="mt-1 mb-2.5 text-[12px] text-cinza">O app conta os livros concluídos; a regra é com você.</p>
                      {meusDaCarta?.[`carta-${k}`] ? (
                        <Link href={`/desafios/${meusDaCarta[`carta-${k}`]}`} className="inline-flex min-h-10 items-center rounded-full bg-creme-quente px-4 text-[14px] font-semibold text-bordo">
                          ver desafio
                        </Link>
                      ) : eu ? (
                        <button type="button" onClick={comecarDesafio} disabled={criando || !meusDaCarta} className="min-h-10 rounded-full bg-bordo px-4 text-[14px] font-semibold text-creme disabled:opacity-60">
                          {criando ? "começando…" : "começar desafio"}
                        </button>
                      ) : (
                        <p className="text-[13px] text-cinza">Com uma conta, o desafio entra nos seus desafios.</p>
                      )}
                    </div>
                  </div>
                </section>

                <section>
                  <h2 className={titulo}>sua dupla e sua oposta</h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        [dupla, "dupla de leitura", "Troquem indicações: vocês vão concordar em quase tudo."],
                        [oposta, "carta oposta", "Peça uma indicação para sair da bolha."],
                      ] as const
                    ).map(([x, rotulo, texto]) => (
                      <button key={rotulo} type="button" onClick={() => espiar(x)} className={`${bloco} flex flex-col items-start gap-2 p-3 text-left`}>
                        <ArteCarta carta={x} forma={forma} largura={80} decorativa />
                        <span className="text-[13px] text-cinza">{rotulo}</span>
                        <span className="text-[15px] leading-tight font-semibold">{nomeDaCarta(x, forma)}</span>
                        <span className="text-[14px] leading-[1.35] text-cinza">{texto}</span>
                      </button>
                    ))}
                  </div>
                </section>

                {naEstante.length ? (
                  <section>
                    <h2 className={titulo}>a carta na sua estante</h2>
                    <p className="-mt-1.5 mb-3 text-[15px] text-cinza">Dos livros que você já leu, estes têm a cara de {nome}.</p>
                    <ul className={`${css.rolo} -mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1.5`}>
                      {naEstante.map((l) => (
                        <li key={l.id} className="w-[84px] flex-none">
                          <Link href={`/livro/${l.id}`} aria-label={l.titulo}>
                            <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="!w-[84px]" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {pontos && k === minha ? (
                  <section>
                    <h2 className={titulo}>a sua mistura</h2>
                    <div className="grid gap-2.5">
                      {mistura.map((x) => {
                        const pct = Math.round((pontos[x] / total) * 100);
                        return (
                          <div key={x} className={`${bloco} grid grid-cols-[54px_1fr] items-center gap-3.5 p-2.5`}>
                            <ArteCarta carta={x} forma={forma} largura={54} decorativa />
                            <div>
                              <p className="flex justify-between text-[15px] font-semibold">
                                <span>{nomeDaCarta(x, forma)}</span>
                                <span>{pct}%</span>
                              </p>
                              <span className="mt-2 block h-2.5 overflow-hidden rounded-full bg-papel">
                                <i className={css.barra} ref={(el) => void (el && requestAnimationFrame(() => (el.style.width = `${Math.min(100, pct)}%`)))} style={{ "--c": DESENHOS[x].g } as CSSProperties} />
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ) : null}

                {geral || clube || amigosDaCarta.length ? (
                  <section>
                    <h2 className={titulo}>entre os leitores</h2>
                    {geral || clube ? (
                      <div className={`${bloco} space-y-2.5 px-4 py-3.5 text-[15px]`}>
                        {geral && totalGeral ? (
                          <p>
                            <b className="font-semibold">{Math.round((geral[k] / totalGeral) * 100)}%</b> de quem mostra a carta no perfil tirou {nome}.
                          </p>
                        ) : null}
                        {clube ? (
                          <>
                            <span aria-hidden className="flex h-3.5 overflow-hidden rounded-full">
                              {clube.cartas.map((x) => (
                                <i key={x.pessoa.id} className="flex-1" style={{ background: DESENHOS[x.carta].g }} />
                              ))}
                            </span>
                            <p>
                              No <b className="font-semibold">{clube.nome}</b>:{" "}
                              {CARTAS.filter((x) => clube.cartas.some((y) => y.carta === x))
                                .map((x) => `${nomeDaCarta(x, forma)} (${clube.cartas.filter((y) => y.carta === x).length})`)
                                .join(", ")}
                              .
                            </p>
                          </>
                        ) : null}
                      </div>
                    ) : null}
                    {amigosDaCarta.length ? (
                      <p className="mt-2.5 flex items-center gap-2.5 text-[15px]">
                        <span className="flex">
                          {amigosDaCarta.slice(0, 4).map((a) => (
                            <Avatar key={a.pessoa.id} p={a.pessoa} cor={DESENHOS[k].g} />
                          ))}
                        </span>
                        <span>
                          {amigosDaCarta
                            .slice(0, 2)
                            .map((a) => a.pessoa.nome ?? `@${a.pessoa.usuario}`)
                            .join(" e ")}
                          {amigosDaCarta.length > 2 ? ` e mais ${amigosDaCarta.length - 2}` : ""} também {amigosDaCarta.length > 1 ? "tiraram" : "tirou"} {nome}.
                        </span>
                      </p>
                    ) : null}
                  </section>
                ) : null}

                <section>
                  <h2 className={titulo}>as oito cartas</h2>
                  <div className={`${css.rolo} -mx-5 flex gap-2.5 overflow-x-auto px-5 pt-1 pb-[18px]`}>
                    {CARTAS.map((x) => {
                      const deles = amigos.filter((a) => a.carta === x);
                      return (
                        <button key={x} type="button" aria-label={nomeDaCarta(x, forma)} aria-pressed={x === k} onClick={() => espiar(x)} className={`relative flex-none rounded-[9px] ${x === k ? "outline-2 outline-offset-3 outline-bordo" : ""}`}>
                          <ArteCarta carta={x} forma={forma} largura={96} decorativa />
                          {deles.length ? (
                            <span className="absolute -right-1 -bottom-2 flex">
                              {deles.slice(0, 3).map((a) => (
                                <Avatar key={a.pessoa.id} p={a.pessoa} cor={DESENHOS[x].g} />
                              ))}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <Recomendacoes key={k} carta={k} />

                </div>
              </details>
            )}
            <div className="flex flex-col gap-2">
              <Link href={jaGuardada && !consulta ? "/perfil" : "/inicio"} className="flex min-h-12 items-center justify-center rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">
                {jaGuardada && !consulta ? "ir para meu perfil" : "voltar ao início"}
              </Link>
              {!consulta ? (
                <div className="flex items-center justify-center gap-4">
                  {jaGuardada ? <Link href="/inicio" className="flex min-h-11 items-center text-[13px] font-semibold text-bordo">voltar ao início</Link> : null}
                  <button type="button" onClick={refazer} className="min-h-11 text-[13px] text-cinza underline underline-offset-4">refazer o teste</button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
