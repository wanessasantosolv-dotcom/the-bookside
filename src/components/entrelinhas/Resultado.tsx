"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Baralho, movimentoReduzido, type FaseBaralho } from "@/components/entrelinhas/Baralho";
import { DESENHOS, tomDoFundo } from "@/components/entrelinhas/desenhos";
import css from "@/components/entrelinhas/jogo.module.css";
import { Recomendacoes } from "@/components/entrelinhas/Recomendacoes";
import { CompartilharResultado } from "@/components/entrelinhas/CompartilharResultado";
import { criarDesafio, diaHoje, meusDesafios } from "@/lib/desafios";
import { CATALOGO, ehCarta, nomeDaCarta, type CartaId, type Forma } from "@/lib/entrelinhas";
import { DESAFIO_DA_CARTA, OPOSTA, duplaDaCarta, partesDoGrifo } from "@/lib/entrelinhas-conteudo";
import { ArteCarta } from "@/components/entrelinhas/Carta";
import { Botao, BotaoLink } from "@/components/ui/Botao";
import { Titulo } from "@/components/ui/Titulo";
import { marcarVisibilidade, useEntrelinhas } from "@/lib/entrelinhas-store";
import { usePerfil } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";

const MARCA = ["#efc9d1", "#efe1ab", "#dce3bf", "#dce3f5"];
const MARCA_ESCURA = ["#68304A", "#635021", "#364F2A", "#344E73"];
const Icone = ({ d }: { d: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

/** os desafios de carta em que participo e que ainda valem */
async function desafiosDeCarta(): Promise<Record<string, string>> {
  const { desafios, participo } = await meusDesafios();
  const hoje = diaHoje();
  return Object.fromEntries(desafios.filter((x) => x.modelo?.startsWith("carta-") && participo.has(x.id) && x.fim >= hoje).map((x) => [x.modelo!, x.id]));
}

export function ResultadoCarta({ carta, afinidade, execucaoId, respostas, revelar = false, aoAbrir, refazer, consulta = false, formaDaOutra = null }: {
  carta: CartaId;
  afinidade: CartaId | null;
  execucaoId: string;
  respostas?: Record<string, string>;
  revelar?: boolean;
  aoAbrir?: () => void;
  refazer: () => void;
  consulta?: boolean;
  formaDaOutra?: Forma | null;
}) {
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current); }, []);
  const [fase, setFase] = useState<FaseBaralho>(revelar ? "embaralhando" : "aberta");
  const c = CATALOGO[carta];
  const eu = useMeuId();
  const noPerfil = usePerfil((s) => s.cartaLiteraria);
  const atualizar = usePerfil((s) => s.atualizar);
  const tratamento = usePerfil((s) => s.tratamento);
  const forma = consulta ? formaDaOutra : noPerfil?.carta === carta ? noPerfil.forma ?? tratamento : tratamento;
  const nome = nomeDaCarta(carta, forma);
  const [confirmar, setConfirmar] = useState(false);
  const [inteira, setInteira] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [compartilhando, setCompartilhando] = useState(false);
  const [criando, setCriando] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [meusDaCarta, setMeusDaCarta] = useState<Record<string, string> | null>(null);
  const [erroDesafio, setErroDesafio] = useState(false);
  const aberta = fase === "aberta";
  const temCarta = useEntrelinhas((s) => !!s.resultado) || ehCarta(noPerfil?.carta);
  const jaGuardada = noPerfil?.carta === carta;
  const dupla = useMemo(() => duplaDaCarta(carta, consulta ? undefined : respostas), [carta, consulta, respostas]);
  const d = DESAFIO_DA_CARTA[carta];

  useEffect(() => {
    if (!eu || consulta || !aberta) return;
    let vivo = true;
    desafiosDeCarta().then((r) => {
      if (vivo) { setMeusDaCarta(r); setErroDesafio(false); }
    }, () => { if (vivo) setErroDesafio(true); });
    return () => { vivo = false; };
  }, [eu, consulta, aberta, tentativa]);

  function guardar() {
    if (noPerfil && noPerfil.carta !== carta && !confirmar) return setConfirmar(true);
    atualizar({ cartaLiteraria: { carta, em: new Date().toISOString(), forma: tratamento ?? undefined } });
    if (execucaoId) void marcarVisibilidade(execucaoId, true);
    setConfirmar(false);
    setAviso(null);
  }

  async function comecarDesafio() {
    setCriando(true);
    setAviso(null);
    const modelo = `carta-${carta}`;
    try {
      const ja = await desafiosDeCarta();
      const id = ja[modelo] ?? (await criarDesafio({ titulo: d.titulo, tipo: "livros", meta: d.meta, inicio: diaHoje(), fim: `${new Date().getFullYear()}-12-31`, modelo }));
      setMeusDaCarta({ ...ja, [modelo]: id });
    } catch {
      setAviso("Não foi possível começar o desafio agora.");
    } finally {
      setCriando(false);
    }
  }

  return (
    <main className="min-h-dvh overflow-x-clip bg-creme font-sans text-ameixa">
      <header className="mx-auto flex min-h-14 w-full max-w-[860px] items-center justify-between px-5 pt-[env(safe-area-inset-top)] sm:px-8">
        <Link href="/descobrir" className="flex min-h-11 items-center text-[14px] font-semibold text-bordo">‹ sair</Link>
        <span className="font-revista text-[20px] text-bordo italic">nas entrelinhas</span>
        <span aria-hidden className="w-10" />
      </header>
      <div className="mx-auto w-full max-w-[860px] px-5 pb-[max(28px,env(safe-area-inset-bottom))] sm:px-8">
        <section className={`relative mx-auto grid items-center gap-4 rounded-[22px] ${!aberta || revelar ? "max-w-[560px] justify-items-center" : "sm:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] sm:gap-8 sm:bg-[var(--fundo-carta)] sm:p-7"}`}
          style={{ "--fundo-carta": `color-mix(in srgb, ${DESENHOS[carta].g} ${Math.round(tomDoFundo(carta) * 40)}%, var(--color-creme))` } as CSSProperties}>
          {!aberta ? <h1 aria-live="polite" className="grid min-h-[62px] place-items-center text-center text-[26px] leading-tight font-medium">{fase === "embaralhando" ? "embaralhando…" : "a sua carta está no topo"}</h1> : null}
          <div className={`flex w-full min-w-0 flex-col items-center rounded-[18px] py-3 ${aberta && !revelar ? "bg-[var(--fundo-carta)] sm:bg-transparent" : ""}`}>
            <Baralho carta={carta} forma={forma} revelar={revelar} aoMudar={(f) => {
              setFase(f);
              if (f === "aberta") espera.current = setTimeout(() => aoAbrir?.(), movimentoReduzido() ? 0 : 1500);
            }} />
            {!aberta && fase === "pronta" ? <p className="mt-2 text-center text-[14px] text-cinza">gire a carta para o lado ou toque</p> : null}
          </div>
          {aberta ? (
            <div className={`min-w-0 w-full px-1 pb-2 text-left sm:px-0 ${revelar ? css.sobe : ""}`} style={revelar ? { animationDelay: movimentoReduzido() ? "0s" : "1s" } : undefined}>
              <p className="mb-1 text-center text-[13px] text-cinza sm:text-left">{consulta ? "carta literária" : "sua carta literária"}</p>
              <h1 className="font-revista font-semibold text-ameixa text-center text-[32px] leading-[1.08] tracking-[-.02em] text-balance sm:text-left sm:text-[38px]">{nome}</h1>
              <p className="mt-2 font-revista text-[20px] leading-[1.35] text-bordo italic text-center text-balance sm:text-left">{c.assinatura}</p>
              <p id="leitura-da-carta" className={`mt-4 text-[15px] leading-[1.75] text-ameixa ${inteira ? "" : "line-clamp-3"}`}>
                {partesDoGrifo(carta).map((x, i) => x.grifo ? (
                  <mark key={i} className={css.grifo} style={{ "--m": MARCA[Math.floor(i / 2) % 4], "--m-escuro": MARCA_ESCURA[Math.floor(i / 2) % 4], "--d": `${(revelar ? 1.4 : 0.35) + Math.floor(i / 2) * 0.28}s` } as CSSProperties}>{x.texto}</mark>
                ) : x.texto)}
              </p>
              <button type="button" aria-expanded={inteira} aria-controls="leitura-da-carta" onClick={() => setInteira((v) => !v)} className="mt-1 min-h-10 text-[14px] font-semibold text-bordo">{inteira ? "mostrar menos" : "continuar lendo"}</button>
            </div>
          ) : null}
        </section>

        {aberta ? <div className="mx-auto max-w-[740px]">
          {consulta ? (
            <div className="mt-6">
              <BotaoLink href={temCarta ? "/nas-entrelinhas?ver=carta" : "/nas-entrelinhas"}>{temCarta ? "ver minha carta" : "descobrir minha carta"}</BotaoLink>
            </div>
          ) : (
            <>
              {confirmar ? <div className="mt-5 rounded-[18px] border border-linha p-4">
                <p className="text-[14px]">Seu perfil mostra <b>{ehCarta(noPerfil?.carta) ? nomeDaCarta(noPerfil.carta, forma) : "outra carta"}</b>. Trocar por {nome}?</p>
                <div className="mt-3 grid grid-cols-2 gap-2.5"><Botao onClick={guardar}>trocar</Botao><Botao variante="contorno" onClick={() => setConfirmar(false)}>manter</Botao></div>
              </div> : <div className="mx-auto mt-4 grid max-w-[440px] grid-cols-2 gap-2.5">
                {jaGuardada ? <BotaoLink href="/perfil" variante="contorno">✓ no perfil</BotaoLink> : <Botao disabled={revelar} onClick={guardar} className="!px-3"><Icone d="M6 3h12v18l-6-4-6 4z" /><span className="ml-1.5">guardar</span></Botao>}
                <Botao variante="contorno" disabled={revelar} onClick={() => setCompartilhando(true)} className="!px-3"><Icone d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7" /><span className="ml-1.5">compartilhar</span></Botao>
              </div>}

              <div className="mt-9"><Recomendacoes key={carta} carta={carta} extra={
                <div className="flex h-full flex-col rounded-[14px] p-4" style={{ background: `color-mix(in srgb, ${DESENHOS[carta].g} 30%, var(--color-creme))` }}>
                  <p className="text-[12px] font-semibold text-bordo">desafio da carta</p>
                  <p className="mt-1 font-revista text-[19px] leading-tight font-semibold">{d.titulo}</p>
                  <p className="mt-1.5 text-[13px] leading-snug text-ameixa/80">{d.texto}</p>
                  <div className="mt-auto pt-3">
                    {meusDaCarta?.[`carta-${carta}`] ? <Link href={`/desafios/${meusDaCarta[`carta-${carta}`]}`} className="text-[13px] font-semibold text-bordo">ver desafio ›</Link> : eu ? (
                      erroDesafio ? <button type="button" className="min-h-9 text-[13px] font-semibold text-bordo" onClick={() => { setErroDesafio(false); setTentativa((x) => x + 1); }}>tentar de novo</button> :
                      <button type="button" onClick={comecarDesafio} disabled={criando || !meusDaCarta || revelar} className="min-h-9 rounded-full bg-bordo px-4 text-[13px] font-semibold text-creme disabled:opacity-60">{criando ? "começando…" : "aceitar desafio"}</button>
                    ) : <p className="text-[12px] text-cinza">Entre na sua conta para aceitar.</p>}
                  </div>
                </div>
              } /></div>
              {aviso ? <p role="status" className="mt-2 text-[13px] text-cinza">{aviso}</p> : null}

              <section aria-labelledby="t-baralho" className="mt-9">
                <Titulo id="t-baralho">no seu baralho</Titulo>
                {afinidade && afinidade !== carta ? <p className="mt-1 text-[14px] text-cinza">Em você, também vive um pouco de <b className="font-semibold text-ameixa">{nomeDaCarta(afinidade, forma)}</b>.</p> : null}
                <ul className="mt-4 grid grid-cols-2 gap-3">
                  {([["sua dupla", dupla], ["seu oposto", OPOSTA[carta]]] as const).map(([rotulo, k]) => (
                    <li key={rotulo}>
                      <Link href={`/nas-entrelinhas?carta=${k}${forma ? `&forma=${forma}` : ""}`} className="relative z-10 flex touch-manipulation flex-col items-center gap-2 rounded-[14px] border border-linha p-3 text-center">
                        <ArteCarta carta={k} forma={forma} largura={96} decorativa />
                        <span className="text-[12px] text-cinza">{rotulo}</span>
                        <span className="-mt-1.5 text-[14px] leading-tight font-semibold">{nomeDaCarta(k, forma)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
          <footer className="mx-auto mt-10 flex w-full max-w-[440px] flex-col items-center gap-2 border-t border-linha pt-5 text-[14px]">
            <BotaoLink href="/inicio">voltar ao início</BotaoLink>
            {consulta ? null : <button type="button" disabled={revelar} onClick={refazer} className="min-h-11 text-cinza underline underline-offset-4 disabled:opacity-50">refazer o teste</button>}
          </footer>
        </div> : null}
      </div>
      {compartilhando ? <CompartilharResultado carta={carta} forma={forma} dupla={dupla} aoFechar={() => setCompartilhando(false)} /> : null}
    </main>
  );
}
