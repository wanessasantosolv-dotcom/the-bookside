"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { corDoLivro } from "@/lib/cores";
import { usePerfil } from "@/lib/perfil-store";

/** a sessão em andamento fica guardada: dá para sair da tela e voltar */
const CHAVE = "bookside-foco";
type Sessao = {
  livroId: string;
  /** quando começou a contar (ms) — ou null se está pausada */
  desde: number | null;
  /** tempo já contado antes da última pausa (ms) */
  acumulado: number;
  /** meta em minutos (0 = livre) */
  meta: number;
  paginaInicial?: number;
};
const ler = (): Sessao | null => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "null");
  } catch {
    return null;
  }
};
const gravar = (s: Sessao | null) => {
  try {
    if (s) localStorage.setItem(CHAVE, JSON.stringify(s));
    else localStorage.removeItem(CHAVE);
  } catch {
    /* sem armazenamento */
  }
};
const decorrido = (s: Sessao) =>
  s.acumulado + (s.desde ? Date.now() - s.desde : 0);
const relogio = (ms: number) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const ss = t % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(ss).padStart(2, "0")}`;
};

/** ruído marrom bem baixinho (feito no navegador, sem arquivo de som) */
function useRuido(ligado: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!ligado) return;
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const c = new AC();
    ctx.current = c;
    const tamanho = 2 * c.sampleRate;
    const buffer = c.createBuffer(1, tamanho, c.sampleRate);
    const dados = buffer.getChannelData(0);
    let ultimo = 0;
    for (let i = 0; i < tamanho; i++) {
      const branco = Math.random() * 2 - 1;
      ultimo = (ultimo + 0.02 * branco) / 1.02;
      dados[i] = ultimo * 3.5;
    }
    const fonte = c.createBufferSource();
    fonte.buffer = buffer;
    fonte.loop = true;
    const volume = c.createGain();
    volume.gain.value = 0.18;
    fonte.connect(volume).connect(c.destination);
    fonte.start();
    return () => {
      fonte.stop();
      void c.close();
    };
  }, [ligado]);
}

/** Os seis quadros são da ilustração original aprovada; nenhum desenho é recriado em SVG. */
function MascoteFoco({ lendo, concluido, pausado }: { lendo: boolean; concluido: boolean; pausado: boolean }) {
  const [quadro,setQuadro] = useState(0);
  const [toque,setToque] = useState(0);
  useEffect(() => {
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let intervalo: ReturnType<typeof setInterval> | undefined;
    const tempos: ReturnType<typeof setTimeout>[] = [];
    const depois = (q: number, ms: number) => tempos.push(setTimeout(() => setQuadro(q), ms));
    if (concluido) {
      setQuadro(5);
    } else if (lendo || (toque > 0 && !pausado)) {
      if (reduzido) setQuadro(4);
      else {
        setQuadro(1); depois(2,400); depois(3,800); depois(4,1250);
        if (lendo) intervalo = setInterval(() => { setQuadro(3); depois(4,650); }, 11000);
      }
    } else {
      setQuadro(0);
      if (toque > 0 && pausado && !reduzido) { setQuadro(1); depois(0,1000); }
    }
    return () => { tempos.forEach(clearTimeout); if (intervalo) clearInterval(intervalo); };
  }, [lendo,concluido,pausado,toque]);
  return (
    <div className="relative mt-6 overflow-hidden rounded-xl border border-linha" style={{background:"#faf5ee"}}>
      <button type="button" aria-label="Interagir com o mascote" onClick={()=>setToque(t=>t+1)} className="mx-auto block w-[min(100%,144px)] cursor-pointer rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-bordo">
        <span role="img" aria-label="Mascote Bookside, gato bordô com livro verde" className="block aspect-square w-full" style={{backgroundImage:"url('/brand/foco-mascote-web.webp')",backgroundSize:"300% 200%",backgroundPosition:`${(quadro%3)*50}% ${Math.floor(quadro/3)*100}%`,backgroundRepeat:"no-repeat",borderRadius:"12px"}}/>
      </button>
      <p className="pb-3 text-center text-xs" style={{color:"#64665f"}}>{concluido?"Meta alcançada":lendo?"Lendo com você":pausado?"Pausa na leitura":"Toque no gato"}</p>
    </div>
  );
}

function Foco() {
  const router = useRouter();
  const params = useSearchParams();
  const livros = usePerfil((s) => s.livros);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const lendo = livros.filter((l) => l.status === "lendo");
  const [sessao, setSessao] = useState<Sessao | null>(() => ler());
  const [livroId, setLivroId] = useState(
    () => sessao?.livroId ?? params.get("livro") ?? lendo[0]?.id ?? "",
  );
  const [meta, setMeta] = useState(sessao?.meta ?? 25);
  const [, setTique] = useState(0);
  const [terminando, setTerminando] = useState(false);
  const [pagina, setPagina] = useState("");
  const [som, setSom] = useState(false);
  useRuido(som && !!sessao?.desde);

  // atualiza o relógio a cada segundo
  useEffect(() => {
    if (!sessao?.desde) return;
    const t = setInterval(() => setTique((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [sessao?.desde]);

  // a tela não apaga enquanto conta
  useEffect(() => {
    if (!sessao?.desde || !("wakeLock" in navigator)) return;
    let trava: WakeLockSentinel | null = null;
    navigator.wakeLock
      .request("screen")
      .then((w) => (trava = w))
      .catch(() => {});
    return () => {
      void trava?.release();
    };
  }, [sessao?.desde]);

  const livro = livros.find((l) => l.id === livroId);
  const ms = sessao ? decorrido(sessao) : 0;
  const alvo = (sessao?.meta ?? meta) * 60000;
  const chegou = !!alvo && ms >= alvo;

  // avisa (vibra) quando chega na meta
  const avisou = useRef(false);
  useEffect(() => {
    if (chegou && !avisou.current) {
      avisou.current = true;
      navigator.vibrate?.([120, 80, 120]);
    }
  }, [chegou]);

  function mudar(s: Sessao | null) {
    gravar(s);
    setSessao(s);
  }
  function comecar() {
    if (!livro) return;
    avisou.current = false;
    mudar({
      livroId: livro.id,
      desde: Date.now(),
      acumulado: 0,
      meta,
      paginaInicial: livro.paginaAtual,
    });
  }
  const pausar = () =>
    sessao && mudar({ ...sessao, acumulado: decorrido(sessao), desde: null });
  const continuar = () => sessao && mudar({ ...sessao, desde: Date.now() });

  function concluir() {
    if (!sessao || !livro) return;
    const duracao = decorrido(sessao);
    if (duracao < 60000) return;
    const minutos = Math.floor(duracao / 60000);
    const p = Number(pagina);
    if (pagina.trim() && (!Number.isInteger(p) || p < (livro.paginaAtual ?? 0) || (livro.paginas && p > livro.paginas))) return;
    const paginas =
      p && sessao.paginaInicial !== undefined
        ? Math.max(0, p - sessao.paginaInicial)
        : undefined;
    editarLivro(livro, {
      sessoes: [
        ...(livro.sessoes ?? []),
        {
          em: new Date(Date.now() - decorrido(sessao)).toISOString(),
          minutos,
          paginas,
        },
      ].slice(-300),
      ...(p
        ? { paginaAtual: livro.paginas ? Math.min(p, livro.paginas) : p }
        : {}),
    });
    mudar(null);
    setTerminando(false);
    setPagina("");
    router.push(`/livro/${livro.id}`);
  }

  function descartar() {
    mudar(null);
    setTerminando(false);
    setPagina("");
  }
  const curta = !!sessao && decorrido(sessao) < 60000;
  const paginaInvalida = !!pagina.trim() && (!Number.isInteger(Number(pagina)) || Number(pagina) < (livro?.paginaAtual ?? 0) || (!!livro?.paginas && Number(pagina) > livro.paginas));

  const sessoes = livros.flatMap(l => l.sessoes ?? []);
  const dias = new Set(sessoes.map(s => new Date(s.em).toLocaleDateString("pt-BR")));
  const hoje = new Date().toLocaleDateString("pt-BR");
  const minutosHoje = sessoes.filter(s => new Date(s.em).toLocaleDateString("pt-BR") === hoje).reduce((n,s)=>n+s.minutos,0);
  const ultimos = Array.from({length:7},(_,i)=>{ const d=new Date(); d.setDate(d.getDate()-6+i); return { dia:d.toLocaleDateString("pt-BR",{weekday:"short"}), minutos:sessoes.filter(s=>new Date(s.em).toLocaleDateString("pt-BR")===d.toLocaleDateString("pt-BR")).reduce((n,s)=>n+s.minutos,0) }; });
  const semana = ultimos.reduce((n,d)=>n+d.minutos,0);
  const diasSemana = ultimos.filter(d=>d.minutos>0).length;
  const minutosTotais = Math.round(
    (livro?.sessoes ?? []).reduce((t, x) => t + x.minutos, 0),
  );

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-creme px-5 pt-4 pb-10 text-ameixa lg:px-12 lg:pt-8">
      <div className="mx-auto flex w-full max-w-[480px] flex-col">
        <div className="flex items-center justify-between">
          <Voltar
            padrao="/inicio"
            className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-medium text-bordo"
          />
          <span className="text-sm font-semibold text-ameixa">
            Modo foco
          </span>
        </div>

        {!lendo.length && !livro ? (
          <p className="mt-16 text-center text-sm text-cinza">
            marque um livro como “lendo” para usar o modo foco.
          </p>
        ) : (
          <>
            {/* o livro */}
            <div className="mt-6 flex items-center gap-4">
              {livro ? (
                <CapaLivro
                  titulo={livro.titulo}
                  capa={livro.capa}
                  cor={corDoLivro(livro.id)}
                  className="w-14 flex-none [&>span:last-child]:hidden"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                {sessao ? (
                  <p className="truncate text-sm font-medium">
                    {livro?.titulo}
                  </p>
                ) : (
                  <select
                    value={livroId}
                    onChange={(e) => setLivroId(e.target.value)}
                    aria-label="qual livro"
                    className="h-11 w-full rounded-md border border-linha bg-creme-quente px-3 text-sm text-ameixa outline-none"
                  >
                    {lendo.map((l) => (
                      <option key={l.id} value={l.id} className="text-ameixa">
                        {l.titulo}
                      </option>
                    ))}
                  </select>
                )}
                <p className="mt-1 text-xs text-cinza">
                  {livro?.paginaAtual && livro.paginas
                    ? `página ${livro.paginaAtual} de ${livro.paginas}`
                    : livro?.autor}
                  {minutosTotais
                    ? ` · ${minutosTotais >= 60 ? `${Math.floor(minutosTotais / 60)}h${String(minutosTotais % 60).padStart(2, "0")}` : `${minutosTotais} min`} lidos neste livro`
                    : ""}
                </p>
              </div>
            </div>

            <MascoteFoco lendo={!!sessao?.desde} concluido={chegou} pausado={!!sessao && !sessao.desde} />
            {/* o relógio */}
            <div className="relative mx-auto mt-2 flex h-[110px] w-full items-center justify-center">
              <div className="text-center">
                <p
                  className="font-texto text-[56px] font-medium tracking-[-.06em] leading-none tabular-nums text-bordo"
                  aria-live="off"
                >
                  {sessao ? relogio(alvo ? Math.max(0, alvo-ms) : ms) : meta ? `${meta}:00` : "0:00"}
                </p>
                <p className="mt-2 text-[11px] tracking-[.16em] text-cinza uppercase">
                  {!sessao
                    ? meta
                      ? `meta de ${meta} min`
                      : "tempo livre"
                    : chegou
                      ? "meta cumprida ✦ continue se quiser"
                      : sessao.desde
                        ? "lendo…"
                        : "pausado"}
                </p>
              </div>
            </div>

            {!sessao ? (
              <div className="mt-8 flex flex-wrap justify-center gap-2">
                {[15, 25, 45, 60, 0].map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={meta === m}
                    onClick={() => setMeta(m)}
                    className={`flex h-10 items-center rounded-pill border px-4 text-[13px] font-semibold ${
                      meta === m
                        ? "border-bordo bg-bordo text-creme-quente"
                        : "border-linha text-cinza"
                    }`}
                  >
                    {m ? `${m} min` : "livre"}
                  </button>
                ))}
              </div>
            ) : null}

            <label className="mx-auto mt-6 flex items-center gap-2 text-xs text-cinza">
              <input
                type="checkbox"
                checked={som}
                onChange={(e) => setSom(e.target.checked)}
                className="size-4 accent-[var(--color-bordo)]"
              />
              som de fundo suave (ruído marrom)
            </label>

            <div className="mt-6 flex flex-col gap-2.5">
              {!sessao ? (
                <button
                  type="button"
                  onClick={comecar}
                  disabled={!livro}
                  className="h-11 rounded-md bg-bordo text-sm font-semibold text-creme-quente disabled:opacity-40"
                >
                  Começar leitura
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={sessao.desde ? pausar : continuar}
                    className="h-11 rounded-md bg-bordo text-sm font-semibold text-creme-quente"
                  >
                    {sessao.desde ? "pausar" : "continuar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pausar();
                      setTerminando(true);
                    }}
                    className="h-11 rounded-md border border-linha text-sm font-medium text-ameixa"
                  >
                    Finalizar sessão
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>

      <section className="mx-auto mt-8 w-full max-w-[480px] space-y-4">
        <h2 className="text-base font-semibold">Seu ritmo de leitura</h2>
        <div className="grid grid-cols-3 gap-2">{[[minutosHoje+" min","Hoje"],[semana+" min","Últimos 7 dias"],[dias.size+" dias","Dias registrados"]].map(([v,t])=><div key={t} className="rounded-lg border border-linha bg-creme-quente p-3"><p className="text-lg font-medium tabular-nums">{v}</p><p className="text-xs text-cinza">{t}</p></div>)}</div>
        <div className="flex h-24 items-end gap-2 rounded-lg bg-creme-quente p-3">{ultimos.map((d,i)=><div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span title={d.minutos+" min"} className="w-full max-w-8 rounded-sm bg-progresso" style={{height:Math.max(3, d.minutos/Math.max(1,...ultimos.map(x=>x.minutos))*48)}}/><span className="text-[10px] text-cinza">{d.dia}</span></div>)}</div>
        <h2 className="text-base font-semibold">Desafios de foco</h2>
        {[[diasSemana,7,"Sete dias de leitura"],[semana,60,"Uma hora de leitura"]].map(([v,m,t])=><div key={t} className="rounded-lg border border-linha bg-creme-quente p-3"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-[#e5e8d4] text-[#52664e]">✦</span><div className="flex-1"><p className="text-sm font-medium">{t}</p><p className="text-xs text-cinza">{Math.min(Number(v),Number(m))} de {m} {Number(m)===7?"dias":"min"}</p><div className="mt-2 h-1 rounded-full bg-linha"><div className="h-full rounded-full bg-progresso" style={{width:Math.min(100,Number(v)/Number(m)*100)+"%"}}/></div></div></div></div>)}
      </section>
      {terminando && sessao ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center">
          <div className="w-full max-w-[420px] animate-subir rounded-t-[20px] bg-creme px-6 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] text-ameixa sm:rounded-[20px]">
            <p className="text-xs font-medium text-cinza">Sessão de {relogio(decorrido(sessao))}</p>
            <h2 className="mt-2 text-xl font-semibold text-ameixa">{curta ? "Sessão muito curta" : "Finalizar leitura"}</h2>
            {curta ? <p className="mt-3 text-sm text-cinza">Sessões com menos de 1 minuto não entram no histórico. Você pode descartar ou continuar lendo.</p> : <>
              <p className="mt-3 text-sm text-cinza">Registre a página em que parou, se desejar.</p>
              <input aria-label="Página atual" type="number" inputMode="numeric" min={livro?.paginaAtual ?? 0} max={livro?.paginas || undefined} step={1} value={pagina} onChange={e=>setPagina(e.target.value)} placeholder={String(livro?.paginaAtual ?? "Página atual")} className="mt-3 h-11 w-full rounded-md border border-linha bg-creme-quente px-3 text-sm outline-none focus:border-bordo"/>
              {paginaInvalida ? <p role="alert" className="mt-2 text-xs text-bordo">Informe uma página válida, entre a página atual e o total do livro.</p> : null}
              <button type="button" onClick={concluir} disabled={paginaInvalida} className="mt-4 h-11 w-full rounded-md bg-bordo text-sm font-semibold text-creme-quente disabled:opacity-40">Salvar sessão</button>
            </>}
            <button type="button" onClick={()=>{setTerminando(false); continuar();}} className="mt-2 h-11 w-full rounded-md border border-linha text-sm font-medium">Continuar lendo</button>
            <button type="button" onClick={()=>{if(curta || window.confirm("Descartar esta sessão? O tempo e o progresso não serão registrados.")) descartar();}} className="mt-2 h-10 w-full text-sm font-medium text-bordo">Descartar sessão</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function FocoPage() {
  const hidratado = useHidratado();
  return (
    <AppShell aba="foco">
      {hidratado ? (
        <Suspense fallback={null}>
          <Foco />
        </Suspense>
      ) : null}
    </AppShell>
  );
}
