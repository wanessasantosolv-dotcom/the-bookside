"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { CampoGenero } from "@/components/conta/CampoGenero";
import css from "@/components/entrelinhas/jogo.module.css";
import { CABECALHOS, CENAS, CENAS_ENVELOPE } from "@/components/entrelinhas/cenas";
import { ArteCarta } from "@/components/entrelinhas/Carta";
import { DESENHOS, estrela } from "@/components/entrelinhas/desenhos";
import { movimentoReduzido, vibrar } from "@/components/entrelinhas/Baralho";
import { ResultadoCarta } from "@/components/entrelinhas/Resultado";
import { useHidratado } from "@/components/PerfilHidratacao";
import { formaDoGenero, guardarDadosPessoais, type GeneroPessoa } from "@/lib/dados-pessoais";
import { usePerfil } from "@/lib/perfil-store";
import { afinidade, DESEMPATE, ehCarta, PERGUNTAS, respondidas, type Alternativa, type CartaId } from "@/lib/entrelinhas";
import { retomarDaNuvem, useEntrelinhas } from "@/lib/entrelinhas-store";

/** o store só vale depois de ler o aparelho (o HTML do servidor não sabe da execução) */
function useProntoEntrelinhas() {
  return useSyncExternalStore(
    (cb) => useEntrelinhas.persist.onFinishHydration(cb),
    () => useEntrelinhas.persist.hasHydrated(),
    () => false,
  );
}

/**
 * nas entrelinhas — uma rota só, com estados: abertura → dez perguntas →
 * (desempate) → baralho → resultado.
 */
export function Oraculo() {
  const pronto = useProntoEntrelinhas();
  const perfilPronto = useHidratado();
  const params = useSearchParams();
  const router = useRouter();
  const execucao = useEntrelinhas((s) => s.execucao);
  const resultado = useEntrelinhas((s) => s.resultado);
  const iniciar = useEntrelinhas((s) => s.iniciar);
  const concluir = useEntrelinhas((s) => s.concluir);
  const descartar = useEntrelinhas((s) => s.descartar);
  // na abertura até a pessoa escolher começar ou continuar
  const [naAbertura, setNaAbertura] = useState(true);
  // a carta que acabou de sair da estante (nesta visita)
  const [revelada, setRevelada] = useState<CartaId | null>(null);
  const verResultado = params.get("ver") === "carta";
  // a carta de outra pessoa, em modo de consulta (só a carta; nada de respostas ou pontos)
  const deOutra = params.get("carta");
  const formaParam = params.get("forma");
  const tratamento = usePerfil((s) => s.tratamento);
  const atualizar = usePerfil((s) => s.atualizar);
  // em andamento (ou pronta para revelar) sem a informação do cadastro
  const faltaCadastro = !tratamento && !!execucao && (!naAbertura || execucao.fase === "revelacao");

  useEffect(() => {
    if (pronto && perfilPronto) void retomarDaNuvem();
  }, [pronto, perfilPronto]);

  if (!pronto || !perfilPronto) return <div className="min-h-dvh bg-creme" />;

  if (faltaCadastro && !ehCarta(deOutra))
    return (
      <CompletarCadastro
        pronto={(g) => {
          atualizar({ tratamento: formaDoGenero(g) });
          void guardarDadosPessoais({ genero: g });
        }}
      />
    );

  if (!revelada && ehCarta(deOutra) && deOutra !== resultado?.carta) {
    return <ResultadoCarta key="consulta" carta={deOutra} afinidade={null} execucaoId="" consulta formaDaOutra={formaParam === "m" || formaParam === "f" ? formaParam : null} refazer={() => router.push("/nas-entrelinhas")} />;
  }

  // o mesmo componente antes e depois de puxar a carta: a execução só se conclui quando ela vira
  const aRevelar = execucao?.fase === "revelacao" ? (execucao.carta ?? null) : null;
  const carta = aRevelar ?? revelada ?? (verResultado && !execucao ? resultado?.carta : null);
  if (carta)
    return (
      <ResultadoCarta
        key="minha"
        carta={carta}
        afinidade={aRevelar ? afinidade(execucao!.respostas, carta) : (resultado?.afinidade ?? null)}
        execucaoId={aRevelar ? execucao!.id : (resultado?.execucaoId ?? "")}
        respostas={aRevelar ? execucao!.respostas : resultado?.respostas}
        revelar={!!aRevelar}
        aoAbrir={() => {
          setRevelada(carta);
          concluir();
        }}
        refazer={() => {
          setRevelada(null);
          iniciar();
          setNaAbertura(false);
          router.replace("/nas-entrelinhas");
          window.scrollTo({ top: 0 });
        }}
      />
    );

  if (execucao && !naAbertura && (execucao.fase === "perguntas" || execucao.fase === "desempate")) return <Fluxo />;

  return (
    <Abertura
      emAndamento={execucao?.fase === "perguntas" || execucao?.fase === "desempate" ? Object.keys(execucao.respostas).length : null}
      temResultado={!!resultado}
      comecar={() => {
        iniciar();
        setNaAbertura(false);
      }}
      continuar={() => setNaAbertura(false)}
      recomecar={() => {
        descartar();
        iniciar();
        setNaAbertura(false);
      }}
    />
  );
}

/* ───────── contas antigas ───────── */

/** quem criou a conta antes de o cadastro perguntar o gênero responde aqui, uma vez, antes de começar */
function CompletarCadastro({ pronto }: { pronto: (g: GeneroPessoa) => void }) {
  const [genero, setGenero] = useState<GeneroPessoa | null>(null);
  return (
    <main className="flex min-h-dvh flex-col justify-center bg-creme px-6 text-ameixa">
      <div className="mx-auto w-full max-w-[400px]">
        <h1 className="font-revista text-[26px] leading-tight">complete seu cadastro</h1>
        <p className="mt-2 mb-6 text-[15px] text-tinta-suave">Falta só uma informação. Perguntamos uma vez.</p>
        <CampoGenero valor={genero} onChange={setGenero} classeRotulo="text-[13px] font-semibold" />
        <button type="button" disabled={!genero} onClick={() => genero && pronto(genero)} className="mt-7 h-12 w-full rounded-full bg-bordo text-[15px] font-semibold text-creme hover:bg-bordo-suave disabled:opacity-40">
          Continuar
        </button>
      </div>
    </main>
  );
}

/* ───────── abertura ───────── */

function Abertura({ emAndamento, temResultado, comecar, continuar, recomecar }: { emAndamento: number | null; temResultado: boolean; comecar: () => void; continuar: () => void; recomecar: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col bg-creme font-sans text-ameixa">
      <header className="mx-auto flex h-14 w-full max-w-[600px] flex-none items-center px-3 pt-[env(safe-area-inset-top)]">
        <Link href="/descobrir" className="flex min-h-11 items-center px-2 text-[14px] font-semibold text-bordo">
          ‹ sair
        </Link>
      </header>
      <div className="mx-auto flex w-full max-w-[560px] flex-col items-center px-5 pb-8 text-center lg:my-auto">
        <div aria-hidden className="relative mt-1.5 grid h-[250px] w-full place-items-center">
          {(["D", "W", "S", "E"] as const).map((c, n) => (
            <div key={c} className="shadow-[0_10px_22px_#2726252b] [grid-area:1/1]" style={{ transform: `rotate(${(n - 1.5) * 12}deg) translateY(${Math.abs(n - 1.5) * 10}px)`, transformOrigin: "50% 120%" }}>
              <ArteCarta carta={c} largura={128} decorativa />
            </div>
          ))}
        </div>
        <h1 className="mt-3.5 text-[clamp(34px,9.5vw,46px)] leading-[1.05] font-medium tracking-[-.03em]">nas entrelinhas</h1>
        <p className="mt-2.5 max-w-[30ch] text-[16px] text-cinza">Dez perguntas rápidas. No fim, uma carta e uma pilha de livros com a sua cara.</p>
        <button type="button" onClick={emAndamento === null ? comecar : continuar} className="mt-6 min-h-[50px] rounded-full bg-bordo px-7 text-[16px] font-semibold text-creme hover:bg-bordo-suave">
          {emAndamento === null ? "Começar" : "Continuar de onde parei"}
        </button>
        {emAndamento !== null ? (
          <button type="button" onClick={recomecar} className="mt-1.5 min-h-11 px-3 text-[14px] font-semibold text-bordo">
            Começar de novo
          </button>
        ) : null}
        {temResultado ? (
          <Link href="/nas-entrelinhas?ver=carta" className="mt-1.5 flex min-h-11 items-center px-3 text-[14px] font-semibold text-bordo">
            Ver minha carta
          </Link>
        ) : null}
      </div>
    </main>
  );
}

/* ───────── perguntas e desempate ───────── */

/** o fundo e a tinta do bloco de cada pergunta */
const TONS: [string, string][] = [
  ["#e0e5f4", "#1d2750"],
  ["#f8f0d3", "#4b1623"],
  ["#f8e3e8", "#54102a"],
  ["#e1e5d8", "#2f381f"],
  ["#eff2d2", "#2f381f"],
  ["#f5e0d5", "#5a2414"],
  ["#dde1ee", "#1d2750"],
  ["#f4dde2", "#54102a"],
  ["#f8f0d3", "#4b1623"],
  ["#e0e5f4", "#1d2750"],
];
const nomeDaImagem = (a: Alternativa) => a.imagem?.split("/").pop()?.replace(/\.\w+$/, "");

/** a carta que dá a cor a uma resposta (uma das duas que ela pontua) */
function corDaResposta(q: number, alternativa: string | undefined): CartaId | null {
  const n = PERGUNTAS[q].alternativas.findIndex((a) => a.id === alternativa);
  if (n < 0) return null;
  const cartas = Object.keys(PERGUNTAS[q].alternativas[n].pontos) as CartaId[];
  return cartas[(q + n) % cartas.length] ?? null;
}

/** uma estrelinha que salta da resposta tocada */
function saltarEstrela(el: HTMLElement, cor: string) {
  const r = el.getBoundingClientRect();
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  s.classList.add(css.pop);
  s.style.left = `${r.right - 30}px`;
  s.style.top = `${r.top + 18}px`;
  s.innerHTML = `<g fill="${cor}">${estrela(12, 12, 12)}</g>`;
  document.body.append(s);
  setTimeout(() => s.remove(), 800);
}

function Fluxo() {
  const e = useEntrelinhas((s) => s.execucao)!;
  const responder = useEntrelinhas((s) => s.responder);
  const irPara = useEntrelinhas((s) => s.irPara);
  const finalizar = useEntrelinhas((s) => s.finalizarPerguntas);
  const escolherDesempate = useEntrelinhas((s) => s.escolherDesempate);
  const voltarDoDesempate = useEntrelinhas((s) => s.voltarDoDesempate);
  const titulo = useRef<HTMLHeadingElement>(null);
  const ocupado = useRef(false);
  const montado = useRef(true);
  const [tocada, setTocada] = useState<string | null>(null);

  const desempate = e.fase === "desempate";
  const p = PERGUNTAS[e.indice];
  // a ordem sorteada no começo da execução (estável ao voltar e ao recarregar)
  const alternativas = (e.ordem[p.id] ?? p.alternativas.map((a) => a.id)).map((id) => p.alternativas.find((a) => a.id === id)!).filter(Boolean);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);
  // o foco vai para o enunciado a cada pergunta (leitores de tela e teclado)
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [e.indice, desempate]);

  async function escolher(id: string, el: HTMLElement, cor: CartaId | null) {
    if (ocupado.current) return;
    ocupado.current = true;
    vibrar(10);
    setTocada(id);
    const reduzido = movimentoReduzido();
    if (cor && !reduzido) saltarEstrela(el, DESENHOS[cor].g);
    if (!desempate) responder(p.id, id);
    await new Promise((ok) => setTimeout(ok, reduzido ? 250 : desempate ? 600 : 620));
    ocupado.current = false;
    // saiu da tela no meio: a resposta já está guardada e o teste continua desta pergunta
    if (!montado.current) return;
    setTocada(null);
    if (desempate) return escolherDesempate(id as CartaId);
    if (e.indice < PERGUNTAS.length - 1) return irPara(e.indice + 1);
    const respostas = useEntrelinhas.getState().execucao?.respostas ?? {};
    if (respondidas(respostas)) finalizar();
    else irPara(PERGUNTAS.findIndex((q) => !respostas[q.id]));
  }

  const pintar = (id: string, cor: CartaId | null): CSSProperties | undefined => (tocada === id && cor ? { background: DESENHOS[cor].g, color: DESENHOS[cor].k } : undefined);
  const [fundo, tinta] = desempate ? (["#f4dde2", "#54102a"] as const) : TONS[e.indice % TONS.length];
  const comCena = !desempate && (p.formato === "ilustrada" || p.id === "q04");
  const cabecalho = !desempate && CABECALHOS.has(p.id) ? CENAS[p.id] : null;

  return (
    <main className="flex min-h-dvh flex-col bg-creme font-sans text-ameixa">
      <header className="mx-auto flex h-14 w-full max-w-[600px] flex-none items-center justify-between gap-3 px-3 pt-[env(safe-area-inset-top)]">
        {desempate || e.indice > 0 ? (
          <button type="button" onClick={() => !ocupado.current && (desempate ? voltarDoDesempate() : irPara(e.indice - 1))} className="min-h-11 flex-none px-2 text-[14px] font-semibold text-bordo">
            ‹ voltar
          </button>
        ) : (
          <Link href="/descobrir" className="flex min-h-11 flex-none items-center px-2 text-[14px] font-semibold text-bordo">
            ‹ sair
          </Link>
        )}
        <div role="progressbar" aria-label="Perguntas respondidas" aria-valuemin={0} aria-valuemax={PERGUNTAS.length} aria-valuenow={Object.keys(e.respostas).length} className={css.prog}>
          {PERGUNTAS.map((q, n) => {
            const c = corDaResposta(n, e.respostas[q.id]);
            return <i key={q.id} style={c && (desempate || n <= e.indice) ? { background: DESENHOS[c].g } : n === e.indice ? { background: "var(--color-bege)" } : undefined} />;
          })}
        </div>
        <span className="w-11 flex-none px-1 text-right text-[14px] text-cinza">{desempate ? "" : `${e.indice + 1}/${PERGUNTAS.length}`}</span>
      </header>

      <div key={desempate ? "desempate" : p.id} className={`mx-auto w-full max-w-[560px] flex-1 px-5 pb-10 ${css.entra}`}>
        <div className={css.bloco} style={{ background: fundo, color: tinta }}>
          {cabecalho ? (
            <svg aria-hidden viewBox="0 0 100 120" className={css.cab} dangerouslySetInnerHTML={{ __html: cabecalho }} />
          ) : (
            <svg aria-hidden viewBox="0 0 24 24" className={css.estrelaFundo} dangerouslySetInnerHTML={{ __html: `<g fill="${tinta}">${estrela(12, 12, 12)}</g>` }} />
          )}
          <p className="text-[15px] font-semibold opacity-75">{desempate ? `${e.empatados?.length ?? 0} cartas empataram` : p.titulo.toLowerCase()}</p>
          <h2 ref={titulo} tabIndex={-1} className="mt-1.5 text-[clamp(22px,6.2vw,28px)] leading-[1.2] font-medium tracking-[-.025em] text-balance outline-none">
            {desempate ? "O que você quer sentir na próxima leitura?" : p.enunciado}
          </h2>
        </div>

        <div className={`${css.opcoes} ${comCena ? css.grade : ""} ${tocada ? css.foi : ""}`}>
          {desempate
            ? (e.empatados ?? []).map((c) => (
                <button key={c} type="button" data-sim={tocada === c ? "" : undefined} onClick={(ev) => escolher(c, ev.currentTarget, c)} style={pintar(c, c)}>
                  {DESEMPATE.alternativas[c]}
                </button>
              ))
            : alternativas.map((a) => {
                const cor = corDaResposta(e.indice, a.id);
                const marcada = e.respostas[p.id] === a.id && !tocada;
                const cena = comCena ? CENAS[p.id === "q04" ? CENAS_ENVELOPE[p.alternativas.indexOf(a)] : (nomeDaImagem(a) ?? "")] : null;
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={e.respostas[p.id] === a.id}
                    data-sim={tocada === a.id ? "" : undefined}
                    onClick={(ev) => escolher(a.id, ev.currentTarget, cor)}
                    style={{ ...pintar(a.id, cor), ...(marcada ? { boxShadow: "inset 0 0 0 2px var(--color-bordo)" } : {}) }}
                  >
                    {comCena ? (
                      <>
                        <span className={css.cena}>
                          <svg aria-hidden viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: cena ?? "" }} />
                        </span>
                        <span className={css.legenda}>{a.texto}</span>
                      </>
                    ) : p.id === "q07" || p.id === "q10" ? (
                      <span className="font-revista text-[18px] leading-[1.38] italic">“{a.texto.replace(/^[“"]|[”"]$/g, "")}”</span>
                    ) : (
                      a.texto
                    )}
                  </button>
                );
              })}
        </div>
      </div>
    </main>
  );
}
