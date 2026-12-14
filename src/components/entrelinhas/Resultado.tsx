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
import { DESAFIO_DA_CARTA, FICHA, duplaDaCarta, partesDoGrifo } from "@/lib/entrelinhas-conteudo";
import { marcarVisibilidade, useEntrelinhas } from "@/lib/entrelinhas-store";
import { usePerfil } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";

const MARCA = ["#efc9d1", "#efe1ab", "#dce3bf", "#dce3f5"];
const primario = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-bordo px-2 text-[13px] sm:px-4 sm:text-[14px] font-semibold text-creme disabled:opacity-60";
const secundario = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-linha px-2 text-[13px] font-semibold text-bordo disabled:opacity-60 sm:px-4 sm:text-[14px]";
const Icone = ({ d }: { d: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

/** os desafios de carta em que participo e que ainda valem */
async function desafiosDeCarta(): Promise<Record<string, string>> {
  const { desafios, participo } = await meusDesafios();
  const hoje = diaHoje();
  return Object.fromEntries(desafios.filter((x) => x.modelo?.startsWith("carta-") && participo.has(x.id) && x.fim >= hoje).map((x) => [x.modelo!, x.id]));
}

export function ResultadoCarta({ carta, execucaoId, respostas, revelar = false, aoAbrir, refazer, consulta = false, formaDaOutra = null }: {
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
  const forma = consulta ? formaDaOutra : tratamento;
  const nome = nomeDaCarta(carta, forma);
  const [confirmar, setConfirmar] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [compartilhando, setCompartilhando] = useState(false);
  const [criando, setCriando] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [meusDaCarta, setMeusDaCarta] = useState<Record<string, string> | null>(null);
  const [erroDesafio, setErroDesafio] = useState(false);
  const aberta = fase === "aberta";
  const temCarta = useEntrelinhas((s) => !!s.resultado);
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
              <p className="mb-2 text-center text-[13px] text-cinza sm:text-left">{consulta ? "carta literária" : "sua carta literária"}</p>
              <h1 className="font-revista text-bordo text-center text-[34px] leading-[1.08] tracking-[-.035em] text-balance sm:text-left sm:text-[39px]">{nome}</h1>
              <p className="mt-3 font-revista text-[21px] leading-[1.35] text-bordo italic text-center sm:text-left">{c.assinatura}</p>
              <p className="mt-5 text-[15px] leading-[1.8] text-ameixa">
                {partesDoGrifo(carta).map((x, i) => x.grifo ? (
                  <mark key={i} className={css.grifo} style={{ "--m": MARCA[Math.floor(i / 2) % 4], "--d": `${(revelar ? 1.4 : 0.35) + Math.floor(i / 2) * 0.28}s` } as CSSProperties}>{x.texto}</mark>
                ) : x.texto)}
              </p>
            </div>
          ) : null}
        </section>

        {aberta ? <div className="mx-auto max-w-[740px]">
          {consulta ? (
            <div className="mt-6">
              <p className="text-[13px] text-cinza">gênero de cabeceira</p>
              <p className="font-revista text-[20px] italic text-bordo">{FICHA[carta][1]}</p>
              <Link href={temCarta ? "/nas-entrelinhas?ver=carta" : "/nas-entrelinhas"} className={`${primario} mt-5`}>{temCarta ? "ver minha carta" : "descobrir minha carta"}</Link>
            </div>
          ) : (
            <>
              {confirmar ? <div className="mt-5 rounded-[18px] border border-linha p-4">
                <p className="text-[14px]">Seu perfil mostra <b>{ehCarta(noPerfil?.carta) ? nomeDaCarta(noPerfil.carta, forma) : "outra carta"}</b>. Trocar por {nome}?</p>
                <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={guardar} className={primario}>trocar</button><button type="button" onClick={() => setConfirmar(false)} className={secundario}>manter a atual</button></div>
              </div> : <div className="mx-auto mt-5 grid max-w-[440px] grid-cols-2 gap-2.5">
                {jaGuardada ? <Link href="/perfil" className={secundario}>✓ no seu perfil</Link> : <button type="button" disabled={revelar} onClick={guardar} className={primario}><Icone d="M6 3h12v18l-6-4-6 4z" /> guardar no perfil</button>}
                <button type="button" disabled={revelar} onClick={() => setCompartilhando(true)} className={secundario}><Icone d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7" /> compartilhar</button>
              </div>}
              <dl className="mt-6 grid grid-cols-2 gap-3 border-b border-linha pb-5">
                <div><dt className="text-[12px] text-cinza">gênero de cabeceira</dt><dd className="mt-1 font-revista text-[18px] leading-snug italic text-bordo">{FICHA[carta][1]}</dd></div>
                <div><dt className="text-[12px] text-cinza">dupla de leitura</dt><dd className="mt-1 font-revista text-[18px] leading-snug italic text-bordo">{nomeDaCarta(dupla, forma)}</dd></div>
              </dl>
              <div className="mt-6"><Recomendacoes key={carta} carta={carta} /></div>
              <section className="mt-6 border-b border-linha pb-5">
                <h2 className="mb-3 font-revista text-[24px] leading-tight text-bordo">seu desafio de leitura</h2>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 basis-[220px]"><p className="text-[16px] font-semibold">{d.titulo}</p><p className="mt-1 text-[14px] leading-relaxed text-cinza">{d.texto} Até o fim do ano.</p></div>
                  {meusDaCarta?.[`carta-${carta}`] ? <Link href={`/desafios/${meusDaCarta[`carta-${carta}`]}`} className={secundario}>ver desafio</Link> : eu ? (
                    erroDesafio ? <button type="button" className={secundario} onClick={() => { setErroDesafio(false); setTentativa((x) => x + 1); }}>tentar de novo</button> :
                    <button type="button" onClick={comecarDesafio} disabled={criando || !meusDaCarta || revelar} className={secundario}>{criando ? "começando…" : meusDaCarta ? "começar desafio" : "carregando…"}</button>
                  ) : <p className="text-[13px] text-cinza">Com uma conta, o desafio entra nos seus desafios.</p>}
                </div>
                {aviso ? <p role="status" className="mt-2 text-[13px] text-cinza">{aviso}</p> : null}
              </section>
            </>
          )}
          <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[14px]">
            <Link href="/inicio" className="flex min-h-11 items-center font-semibold text-bordo">voltar ao início</Link>
            {!consulta ? <button type="button" disabled={revelar} onClick={refazer} className="min-h-11 text-cinza underline underline-offset-4 disabled:opacity-50">refazer o teste</button> : null}
          </footer>
        </div> : null}
      </div>
      {compartilhando ? <CompartilharResultado carta={carta} forma={forma} dupla={dupla} aoFechar={() => setCompartilhando(false)} /> : null}
    </main>
  );
}
