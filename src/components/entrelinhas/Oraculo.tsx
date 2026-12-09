"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CampoGenero } from "@/components/conta/CampoGenero";
import css from "@/components/entrelinhas/carta.module.css";
import { ArteCarta, VersoCarta } from "@/components/entrelinhas/Carta";
import { DESENHOS } from "@/components/entrelinhas/desenhos";
import { livroDaResposta } from "@/components/entrelinhas/Estante";
import { movimentoReduzido, vibrar } from "@/components/entrelinhas/Palco";
import { ResultadoCarta } from "@/components/entrelinhas/Resultado";
import { useHidratado } from "@/components/PerfilHidratacao";
import { formaDoGenero, guardarDadosPessoais, type GeneroPessoa } from "@/lib/dados-pessoais";
import { usePerfil } from "@/lib/perfil-store";
import { afinidade, DESEMPATE, ehCarta, PERGUNTAS, imagemDaAlternativa, respondidas, type Alternativa, type CartaId } from "@/lib/entrelinhas";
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
 * (desempate) → puxar a carta → resultado.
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
        puxar={!!aRevelar}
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
        <div aria-hidden className="relative grid h-[270px] w-full place-items-center [&>*]:[grid-area:1/1] [&>*]:shadow-[0_12px_26px_#2726252b]">
          <ArteCarta carta="D" largura={142} decorativa className="-translate-x-[82px] translate-y-3 -rotate-[11deg]" />
          <ArteCarta carta="W" largura={142} decorativa className="translate-x-[82px] translate-y-3 rotate-[11deg]" />
          <VersoCarta largura={156} className="z-[1]" />
        </div>
        <h1 className="mt-5 text-[clamp(34px,9.5vw,46px)] leading-[1.05] font-medium tracking-[-.03em]">nas entrelinhas</h1>
        <p className="mt-2.5 max-w-[32ch] text-[16px] text-cinza">Dez escolhas, dez livros na estante. Entre eles está a sua carta de leitor.</p>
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

/** a resposta encolhe e pousa na estante */
function voarAte(de: HTMLElement, para: HTMLElement, cor: string) {
  const r = de.getBoundingClientRect();
  const q = para.getBoundingClientRect();
  const v = document.createElement("div");
  v.className = css.voa;
  v.style.background = cor;
  document.body.append(v);
  const px = (x: { left: number; top: number; width: number; height: number }) => ({ left: `${x.left}px`, top: `${x.top}px`, width: `${x.width}px`, height: `${x.height}px` });
  return v
    .animate(
      [
        { ...px(r), borderRadius: "20px" },
        { ...px({ left: q.left - 4, top: q.top - 74, width: q.width + 8, height: q.height + 14 }), borderRadius: "5px", offset: 0.72 },
        { ...px(q), borderRadius: "4px" },
      ],
      { duration: 620, easing: "cubic-bezier(.45,.05,.3,1)", fill: "forwards" },
    )
    .finished.catch(() => {})
    .finally(() => v.remove());
}
const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

function Fluxo() {
  const e = useEntrelinhas((s) => s.execucao)!;
  const responder = useEntrelinhas((s) => s.responder);
  const irPara = useEntrelinhas((s) => s.irPara);
  const finalizar = useEntrelinhas((s) => s.finalizarPerguntas);
  const escolherDesempate = useEntrelinhas((s) => s.escolherDesempate);
  const voltarDoDesempate = useEntrelinhas((s) => s.voltarDoDesempate);
  const titulo = useRef<HTMLHeadingElement>(null);
  const estante = useRef<HTMLDivElement>(null);
  const rolo = useRef<HTMLDivElement>(null);
  const ocupado = useRef(false);
  const montado = useRef(true);
  // a alternativa tocada (colore), depois em voo (some da lista)
  const [tocada, setTocada] = useState<{ id: string; voando: boolean } | null>(null);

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

  async function escolher(a: Alternativa, el: HTMLElement) {
    if (ocupado.current) return;
    ocupado.current = true;
    vibrar(10);
    setTocada({ id: a.id, voando: false });
    responder(p.id, a.id);
    await esperar(300);
    const vaga = estante.current?.querySelector<HTMLElement>("[data-vaga]");
    const livro = livroDaResposta(e.indice, a.id);
    if (montado.current && vaga && livro && !movimentoReduzido()) {
      const voo = voarAte(el, vaga, DESENHOS[livro.principal].g);
      setTocada({ id: a.id, voando: true });
      await voo;
    }
    ocupado.current = false;
    // saiu da tela no meio: a resposta já está guardada e o teste continua desta pergunta
    if (!montado.current) return;
    setTocada(null);
    if (e.indice < PERGUNTAS.length - 1) return irPara(e.indice + 1);
    const respostas = useEntrelinhas.getState().execucao?.respostas ?? {};
    if (respondidas(respostas)) finalizar();
    else irPara(PERGUNTAS.findIndex((q) => !respostas[q.id]));
  }

  async function desempatar(c: CartaId) {
    if (ocupado.current) return;
    ocupado.current = true;
    vibrar(10);
    setTocada({ id: c, voando: false });
    await esperar(600);
    ocupado.current = false;
    if (montado.current) escolherDesempate(c);
  }

  const corDa = (id: string) => {
    if (tocada?.id !== id) return undefined;
    const c = desempate ? (id as CartaId) : livroDaResposta(e.indice, id)?.principal;
    return c ? { background: DESENHOS[c].g, color: DESENHOS[c].k, visibility: tocada.voando ? ("hidden" as const) : undefined } : undefined;
  };
  const classe = (id: string, marcada: boolean) =>
    `block w-full rounded-[20px] bg-creme-quente text-left text-[16px] leading-[1.4] transition-[background-color,color,opacity] duration-200 hover:shadow-[inset_0_0_0_1.5px_var(--color-bege)] ${tocada && tocada.id !== id ? "opacity-25" : ""} ${marcada && !tocada ? "shadow-[inset_0_0_0_2px_var(--color-bordo)]" : ""}`;

  const vaga = !desempate && tocada ? livroDaResposta(e.indice, tocada.id) : null;
  const paginas = p.id === "q07";
  const imagens = p.formato === "ilustrada" || p.id === "q04";

  return (
    <main className="flex min-h-dvh flex-col bg-creme font-sans text-ameixa">
      <header className="mx-auto flex h-14 w-full max-w-[600px] flex-none items-center justify-between px-3 pt-[env(safe-area-inset-top)]">
        {desempate || e.indice > 0 ? (
          <button type="button" onClick={() => !ocupado.current && (desempate ? voltarDoDesempate() : irPara(e.indice - 1))} className="min-h-11 px-2 text-[14px] font-semibold text-bordo">
            ‹ voltar
          </button>
        ) : (
          <Link href="/descobrir" className="flex min-h-11 items-center px-2 text-[14px] font-semibold text-bordo">
            ‹ sair
          </Link>
        )}
        <span className="px-2 text-[14px] text-cinza">{desempate ? "desempate" : `${e.indice + 1} de ${PERGUNTAS.length}`}</span>
      </header>

      <div key={desempate ? "desempate" : p.id} className="mx-auto w-full max-w-[560px] flex-1 animate-[subir_.42s_ease-out_both] px-5 pb-[150px] motion-reduce:animate-none">
        <p className="text-[16px] text-cinza">{desempate ? `${e.empatados?.length ?? 0} cartas empataram` : p.titulo.toLowerCase()}</p>
        <h2 ref={titulo} tabIndex={-1} className="mt-1 mb-5 text-[clamp(22px,6vw,29px)] leading-[1.22] font-medium tracking-[-.025em] text-balance outline-none">
          {desempate ? DESEMPATE.pergunta : p.enunciado}
        </h2>
        {desempate ? (
          <div className="grid gap-[9px]">
            {(e.empatados ?? []).map((c) => (
              <button key={c} type="button" onClick={() => desempatar(c)} className={`${classe(c, false)} min-h-[60px] px-[18px] py-[15px]`} style={corDa(c)}>
                {DESEMPATE.alternativas[c]}
              </button>
            ))}
          </div>
        ) : paginas ? (
          <>
            <div ref={rolo} className={`${css.rolo} -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pt-0.5 pb-3.5`}>
              {alternativas.map((a) => (
                <div
                  key={a.id}
                  className={`flex min-h-[250px] flex-[0_0_82%] snap-center flex-col justify-between gap-5 rounded-[6px_24px_24px_6px] bg-creme-quente px-6 pt-8 pb-5 transition-[background-color,color,opacity] duration-200 ${tocada && tocada.id !== a.id ? "opacity-25" : ""}`}
                  style={corDa(a.id)}
                >
                  <p className="font-revista text-[23px] leading-[1.36] italic">{a.texto}</p>
                  <button type="button" aria-pressed={e.respostas[p.id] === a.id} onClick={(ev) => escolher(a, ev.currentTarget.parentElement!)} className="min-h-12 self-start rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme">
                    Levar este
                  </button>
                </div>
              ))}
            </div>
            <div className="flex justify-center gap-1">
              {([["Livro anterior", "‹", -1], ["Próximo livro", "›", 1]] as const).map(([nome, seta, lado]) => (
                <button key={nome} type="button" aria-label={nome} onClick={() => rolo.current?.scrollBy({ left: lado * rolo.current.clientWidth * 0.82, behavior: movimentoReduzido() ? "auto" : "smooth" })} className="size-11 text-[22px] text-bordo">
                  {seta}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className={imagens ? "grid grid-cols-2 gap-[9px]" : "grid gap-[9px]"}>
            {alternativas.map((a) => {
              const marcada = e.respostas[p.id] === a.id;
              if (imagens)
                return (
                  <button key={a.id} type="button" aria-pressed={marcada} onClick={(ev) => escolher(a, ev.currentTarget)} className={`${classe(a.id, marcada)} !flex flex-col overflow-hidden`} style={corDa(a.id)}>
                    {a.imagem ? (
                      <img src={imagemDaAlternativa(a)} alt="" className="block aspect-[1.12] w-full object-cover" draggable={false} />
                    ) : (
                      <svg aria-hidden viewBox="0 0 200 112" className="block h-28 w-full bg-papel" dangerouslySetInnerHTML={{ __html: ACHADOS[p.alternativas.indexOf(a)] ?? "" }} />
                    )}
                    <span className="block px-3.5 pt-2.5 pb-3 text-[14px] leading-[1.35]">{a.texto}</span>
                  </button>
                );
              return (
                <button key={a.id} type="button" aria-pressed={marcada} onClick={(ev) => escolher(a, ev.currentTarget)} className={`${classe(a.id, marcada)} min-h-[60px] px-[18px] py-[15px]`} style={corDa(a.id)}>
                  {p.id === "q10" ? <span className="font-revista text-[18px] italic">“{a.texto.replace(/^[“"]|[”"]$/g, "")}”</span> : a.texto}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div ref={estante} aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-10 bg-gradient-to-b from-transparent to-creme to-35% px-5 pt-7 pb-[max(14px,env(safe-area-inset-bottom))]">
        <div className={`${css.estante} mx-auto h-[84px] max-w-[330px]`}>
          {PERGUNTAS.slice(0, desempate ? PERGUNTAS.length : e.indice).map((q, n) => {
            const l = livroDaResposta(n, e.respostas[q.id]);
            return l ? <i key={q.id} className={css.livro} style={l.estilo} /> : null;
          })}
          {vaga ? <i data-vaga className={`${css.livro} invisible`} style={vaga.estilo} /> : null}
        </div>
      </div>
    </main>
  );
}

/** a correspondência: foto, anotações, carta e chave, na ordem do JSON */
const ACHADOS = [
  `<g transform="rotate(-6 100 56)"><rect x="62" y="18" width="76" height="80" rx="3" fill="#fffefa"/><rect x="69" y="25" width="62" height="52" fill="#8297d1"/><path d="M69 77V62L88 46L104 62L114 54L131 70V77Z" fill="#35466c"/></g>`,
  `<rect x="54" y="28" width="50" height="40" fill="#f1dfa0" transform="rotate(-9 79 48)"/><rect x="98" y="22" width="50" height="40" fill="#ecaabb" transform="rotate(7 123 42)"/><rect x="80" y="56" width="50" height="40" fill="#d5dd76" transform="rotate(-2 105 76)"/><path d="M90 70H120M90 80H112M108 38L136 41M66 46L92 42" stroke="#272725" stroke-width="3" stroke-linecap="round"/>`,
  `<rect x="50" y="24" width="100" height="66" rx="5" fill="#fffefa"/><path d="M50 28L100 64L150 28" fill="none" stroke="#c6c7bd" stroke-width="3"/><circle cx="100" cy="62" r="13" fill="#75132c"/>`,
  `<g fill="none" stroke="#b08a3e" stroke-width="9" stroke-linecap="round"><circle cx="72" cy="56" r="19"/><path d="M92 56H150M134 58V74M149 58V70"/></g>`,
];
