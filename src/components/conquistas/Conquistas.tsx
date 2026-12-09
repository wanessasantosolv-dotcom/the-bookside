"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MascoteCelebracao } from "@/components/MascoteCelebracao";
import { SeloConquista } from "@/components/conquistas/SeloConquista";
import { useCelebracao } from "@/lib/celebrar";
import { calcularSelosLiterarios, type SeloLiterario, calcularConquistas, guardarVistos, niveisVistos, type Conquista, type TrilhaId } from "@/lib/conquistas";
import { paisesDasAutoras, generosDasAutoras, type Pais, type GeneroAutoria } from "@/lib/nacionalidade";
import { ultimaAcaoNaEstante, usePerfil, type LivroSalvo } from "@/lib/perfil-store";

// ───────── os dados ─────────

/** os países já descobertos neste aparelho (o mesmo guardado da jornada) */
function paisesGuardados(): Record<string, { nome: string } | null> {
  try {
    return JSON.parse(localStorage.getItem("bookside-paises-v1") ?? "{}");
  } catch {
    return {};
  }
}

/** quantas leituras juntas a pessoa terminou (uma consulta pequena, guardada por 1 hora) */
function useLeiturasJuntas(_livros: LivroSalvo[], ligado: boolean) {
  const [resultado, setResultado] = useState<{ conta: string; total: number } | null>(null);
  const email = usePerfil(s => s.email);
  useEffect(() => {
    if (!ligado || !email) return;
    let vivo = true;
    const consultar = async () => {
      try {
        const [m, social] = await Promise.all([import("@/lib/lerjunto"), import("@/lib/social")]);
        const eu = social.meuId();
        if (!eu) return;
        const ls = await m.minhasLeiturasJuntas();
        if (vivo && social.meuId() === eu) setResultado({ conta: email, total: new Set(ls.filter(l => l.pessoas.some(p => p.usuario_id === eu && p.terminou)).map(l => l.id)).size });
      } catch {}
    };
    void consultar();
    const timer = setInterval(consultar, 60000);
    window.addEventListener("focus", consultar);
    return () => { vivo = false; clearInterval(timer); window.removeEventListener("focus", consultar); };
  }, [ligado, email]);
  return ligado && resultado?.conta === email ? resultado?.total : undefined;
}

export function useConquistas(livros: LivroSalvo[], meta: number | null, proprio: boolean) {
  const [paises, setPaises] = useState<Record<string, { nome: string } | null>>({});
  useEffect(() => setPaises(paisesGuardados()), [livros]);
  const juntas = useLeiturasJuntas(livros, proprio);
  return useMemo(() => calcularConquistas({ livros, meta, paises, juntas }), [livros, meta, paises, juntas]);
}

/** a próxima a chegar: a que já andou mais */
export const proxima = (lista: Conquista[]) =>
  [...lista].filter((c) => c.nivel < c.niveis.length && c.progresso).sort((a, b) => (b.progresso ?? 0) - (a.progresso ?? 0))[0];

// ───────── detalhe (toque num selo) ─────────

export function DetalheConquista({ c, fechar }: { c: Conquista; fechar: () => void }) {
  useEffect(() => {
    const t = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", t);
    return () => document.removeEventListener("keydown", t);
  }, [fechar]);
  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <button type="button" aria-label="Fechar" onClick={fechar} className="absolute inset-0 size-full bg-[#27272566]" />
      <section role="dialog" aria-modal aria-label={c.nome} className="absolute inset-x-0 bottom-0 mx-auto max-w-[480px] rounded-t-[28px] bg-creme-quente px-5 pt-7 pb-[max(28px,env(safe-area-inset-bottom))] text-center text-ameixa">
        <div className="flex justify-center"><SeloConquista id={c.id} nivel={c.nivel} progresso={c.progresso} tamanho={120} /></div>
        <p className="mt-3.5 font-revista text-[24px] leading-tight">{c.nome}</p>
        <p className="mt-1.5 text-[15px] text-cinza">{c.texto}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {c.rotulos.map((r, i) => (
            <span key={r} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${i < c.nivel ? "bg-bordo text-[#f6f0e5]" : "bg-[#edeae1] text-cinza"}`}>{r}</span>
          ))}
        </div>
        <button type="button" onClick={fechar} className="mt-6 min-h-11 w-full rounded-full border border-linha text-[15px] font-semibold">Fechar</button>
      </section>
    </div>,
    document.body,
  );
}

// ───────── no perfil ─────────

export function ConquistasNoPerfil({ livros, meta, proprio, nome }: { livros: LivroSalvo[]; meta: number | null; proprio: boolean; nome?: string }) {
  const lista = useConquistas(livros, meta, proprio);
  const [aberta, setAberta] = useState<TrilhaId | null>(null);
  const ganhas = lista.filter((c) => c.nivel);
  const prox = proprio ? proxima(lista) : undefined;
  if (!proprio && !ganhas.length) return null;
  const c = lista.find((x) => x.id === aberta);
  return (
    <section aria-labelledby="conquistas" className="rounded-[24px] bg-[var(--cartao,var(--color-creme-quente))] py-4 shadow-[0_0_0_1px_var(--linha,#deded6)]">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-3 px-4">
        <h2 id="conquistas" className="text-[15px] leading-tight font-semibold text-[var(--tinta)]">conquistas</h2>
        {proprio ? <Link href="/conquistas" className="flex min-h-9 items-center text-[13px] font-semibold text-[var(--acc)] hover:underline">ver as {lista.length}</Link> : null}
      </div>
      {ganhas.length ? (
        <div className="flex gap-1.5 overflow-x-auto px-2.5 [scrollbar-width:none]">
          {ganhas.map((g) => (
            <button key={g.id} type="button" onClick={() => setAberta(g.id)} className="flex w-[84px] flex-none flex-col items-center gap-1.5 text-center text-[12px] leading-tight font-medium text-[var(--tinta)]">
              <SeloConquista id={g.id} nivel={g.nivel} tamanho={68} />
              <span>{g.nome}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="px-4 text-[14px] text-[var(--suave)]">Os selos chegam sozinhos, conforme você lê.</p>
      )}
      {proprio ? (
        <p className="mt-2.5 px-4 text-[14px] text-[var(--suave)]">
          {ganhas.length} de {lista.length}
          {prox?.proxima ? <> · a próxima: <b className="font-semibold text-[var(--tinta)]">{prox.proxima.nome}</b>, {prox.proxima.falta}</> : null}
        </p>
      ) : (
        <p className="mt-2.5 px-4 text-[14px] text-[var(--suave)]">{ganhas.length === 1 ? `1 conquista de ${nome ?? "leitura"}` : `${ganhas.length} conquistas`}</p>
      )}
      {c ? <DetalheConquista c={c} fechar={() => setAberta(null)} /> : null}
    </section>
  );
}

// ───────── a coleção (/conquistas) ─────────

function Linha({ c, abrir }: { c: Conquista; abrir: () => void }) {
  return (
    <button type="button" onClick={abrir} className="flex min-h-[84px] w-full items-center gap-3.5 border-b border-linha py-1.5 text-left">
      <SeloConquista id={c.id} nivel={c.nivel} progresso={c.progresso} tamanho={64} />
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-semibold ${c.nivel ? "" : "text-cinza"}`}>{c.nome}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-cinza">{c.texto}</span>
      </span>
      {!c.nivel && c.progresso ? <span className="text-[12px] text-cinza">{Math.round(c.progresso * 100)}%</span> : null}
    </button>
  );
}

type SeloGanho = SeloLiterario & { registradoEm: string };

function AlbumLiterario() {
  const perfil = usePerfil();
  const juntas = useLeiturasJuntas(perfil.livros, true);
  const livrosComAutoria = useLivrosComAutoria(perfil.livros, !!perfil.email);
  const social = useDadosSociais(perfil.email);
  const calculados = useMemo(() => calcularSelosLiterarios({ livros: livrosComAutoria, meta: perfil.meta, perfil, juntas, social }), [perfil, juntas, livrosComAutoria, social]);
  const [aberto, setAberto] = useState<string | null>(null);
  const [filtro, setFiltro] = useState("todos");
  const ganhos = perfil.selosLiterarios ?? {};
  const lista = [...new Map([...calculados, ...Object.values(ganhos)].map(s=>[s.id,s])).values()];
  const categorias = [...new Set(lista.map(s=>s.categoria))];
  const detalhe = lista.find(s=>s.id===aberto);
  return <section className="px-5 pt-6">
    <Titulo>meu álbum literário</Titulo>
    <p className="mt-1 text-sm text-cinza">{Object.keys(ganhos).length} selos registrados no perfil · catálogo em expansão</p>
    <div className="my-4 flex flex-wrap gap-2">{["todos","conquistados","a conquistar"].map(f=><button key={f} type="button" aria-pressed={filtro===f} onClick={()=>setFiltro(f)} className={`rounded-full border border-linha px-3 py-2 text-xs ${filtro===f?"bg-bordo text-creme":""}`}>{f}</button>)}</div>
    {categorias.map(cat=>{
      const itens=lista.filter(s=>s.categoria===cat && (cat!=="Entre segredos" || ganhos[s.id]) && (filtro==="todos" || (filtro==="conquistados"?!!ganhos[s.id]:!ganhos[s.id])));
      return itens.length ? <div key={cat} className="mb-6"><h3 className="mb-3 font-revista text-xl">{cat}</h3><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{itens.map(s=><button key={s.id} type="button" onClick={()=>setAberto(s.id)} className="flex min-w-0 flex-col items-center rounded-xl border border-linha p-3 text-center">
        <span aria-hidden className={`mb-2 grid size-16 place-items-center rounded-lg border-4 border-double font-revista text-2xl ${ganhos[s.id]?"bg-bordo text-creme":"bg-papel text-cinza"}`}>✦</span>
        <span className="text-sm font-semibold">{s.nome}</span><span className="mt-1 text-xs text-cinza">{ganhos[s.id]?"Conquistado":Math.min(s.valor,s.alvo)+" / "+s.alvo}</span>
      </button>)}</div></div>:null;
    })}
    {detalhe?<div role="dialog" aria-modal="true" aria-label={detalhe.nome} className="fixed inset-0 z-[85] flex items-end justify-center bg-black/40" onClick={()=>setAberto(null)}><section onClick={e=>e.stopPropagation()} className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-creme-quente p-5 text-ameixa"><h3 className="font-revista text-2xl">{detalhe.nome}</h3><p className="mt-2 text-sm">{Math.min(detalhe.valor,detalhe.alvo)} / {detalhe.alvo}</p>{ganhos[detalhe.id]?<p className="text-xs text-cinza">Registrado em {new Date(ganhos[detalhe.id].registradoEm).toLocaleDateString("pt-BR")}</p>:null}<h4 className="mt-4 font-semibold">Livros associados</h4>{detalhe.livros.length?<ul className="mt-2 divide-y divide-linha">{detalhe.livros.map(l=><li key={l.id} className="py-2"><Link href={`/livro/${l.id}`} className="text-sm font-semibold">{l.titulo}</Link><p className="text-xs text-cinza">{l.autor}</p></li>)}</ul>:<p className="mt-2 text-sm text-cinza">Nenhum livro associado a este critério.</p>}<button type="button" onClick={()=>setAberto(null)} className="mt-5 min-h-11 w-full rounded-full border border-linha">Fechar</button></section></div>:null}
  </section>;
}

export function ColecaoConquistas() {
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const lista = useConquistas(livros, meta, true);
  const [aberta, setAberta] = useState<TrilhaId | null>(null);
  // descobre os países que ainda faltam (Wikidata, gratuito), como a jornada
  const [, setPaisesProntos] = useState(0);
  useEffect(() => {
    const autores = livros.filter((l) => l.status === "lido" && !l.autoriaPais).map((l) => l.autor).filter(Boolean);
    if (autores.length) paisesDasAutoras(autores).then(() => setPaisesProntos((n) => n + 1)).catch(() => {});
  }, [livros]);
  const ganhas = lista.filter((c) => c.nivel);
  const faltam = lista.filter((c) => !c.nivel);
  const c = lista.find((x) => x.id === aberta);
  return (
    <div className="mx-auto w-full max-w-[640px] pb-10 text-ameixa">
      <AlbumLiterario />
      <p className="px-5 text-[15px] leading-relaxed text-cinza">Elas chegam sozinhas, conforme você lê. Cada uma tem níveis: as estrelinhas na fita mostram até onde você foi.</p>
      {ganhas.length ? (
        <section className="px-5 pt-5">
          <h2 className="mb-1 text-[15px] font-semibold">suas</h2>
          {ganhas.map((g) => <Linha key={g.id} c={g} abrir={() => setAberta(g.id)} />)}
        </section>
      ) : null}
      {faltam.length ? (
        <section className="px-5 pt-7">
          <h2 className="mb-1 text-[15px] font-semibold">para conquistar</h2>
          {faltam.map((g) => <Linha key={g.id} c={g} abrir={() => setAberta(g.id)} />)}
        </section>
      ) : null}
      {c ? <DetalheConquista c={c} fechar={() => setAberta(null)} /> : null}
    </div>
  );
}

// ───────── a comemoração (nova conquista) ─────────

function familia(classe: string, reserva: string) {
  const el = document.createElement("span");
  el.className = classe;
  el.style.position = "absolute";
  el.style.visibility = "hidden";
  document.body.appendChild(el);
  const f = getComputedStyle(el).fontFamily || reserva;
  el.remove();
  return f;
}
const carregar = (src: string) =>
  new Promise<HTMLImageElement>((ok, erro) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = erro;
    im.src = src;
  });

/** a imagem para os stories: fundo bordô, o selo, o nome e a marca */
async function imagemDoSelo(svg: SVGSVGElement, c: Conquista): Promise<Blob> {
  const W = 1080, H = 1920;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;
  await document.fonts?.ready;
  const revista = familia("font-revista", "Georgia, serif");
  const sans = familia("font-sans", "system-ui, sans-serif");
  const copia = svg.cloneNode(true) as SVGSVGElement;
  copia.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copia.setAttribute("width", "640");
  copia.setAttribute("height", "640");
  const [selo, marca] = await Promise.all([
    carregar(`data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copia))}`),
    carregar("/brand/wordmark-creme.png"),
  ]);
  ctx.fillStyle = "#75132c";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f1dfa0";
  ctx.font = `600 34px ${sans}`;
  ctx.letterSpacing = "6px";
  ctx.fillText("NOVA CONQUISTA", W / 2, 420);
  ctx.letterSpacing = "0px";
  ctx.shadowColor = "rgba(0,0,0,.35)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 30;
  ctx.drawImage(selo, (W - 640) / 2, 500, 640, 640);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#f6f0e5";
  ctx.font = `400 96px ${revista}`;
  ctx.fillText(c.nome, W / 2, 1290, W - 120);
  ctx.font = `400 40px ${sans}`;
  // a frase em até duas linhas
  const palavras = c.frase.split(" ");
  const linhas: string[] = [""];
  for (const p of palavras) {
    const t = `${linhas.at(-1)} ${p}`.trim();
    if (ctx.measureText(t).width > W - 200 && linhas.at(-1)) linhas.push(p);
    else linhas[linhas.length - 1] = t;
  }
  linhas.slice(0, 3).forEach((l, i) => ctx.fillText(l, W / 2, 1380 + i * 56));
  const lm = 230;
  ctx.drawImage(marca, (W - lm) / 2, H - 150 - (lm * marca.height) / marca.width, lm, (lm * marca.height) / marca.width);
  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error("sem imagem"))), "image/png"));
}

const CONFETE = [[14, 16, 10, 18, "#f1dfa0", 0.9], [80, 12, -20, 14, "#ecaabb", 0.9], [24, 40, 30, 10, "#f6f0e5", 0.6], [86, 36, 5, 20, "#f1dfa0", 0.8], [10, 60, -12, 12, "#ecaabb", 0.7], [74, 58, 22, 10, "#f6f0e5", 0.6], [50, 8, 0, 12, "#f6f0e5", 0.5]] as const;

function NovaConquista({ c, fechar }: { c: Conquista; fechar: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", t);
    return () => { document.body.style.overflow = antes; document.removeEventListener("keydown", t); };
  }, [fechar]);
  async function compartilhar() {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    setEnviando(true);
    try {
      const blob = await imagemDoSelo(svg, c);
      const arquivo = new File([blob], `conquista-${c.id}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [arquivo] })) {
        try { await navigator.share({ files: [arquivo], title: c.nome }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = arquivo.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } finally {
      setEnviando(false);
    }
  }
  const proximo = c.proxima && c.proxima.nome !== c.nome ? c.proxima.nome : null;
  return createPortal(
    <div role="dialog" aria-modal aria-label={`nova conquista: ${c.nome}`} className="fixed inset-0 z-[95] flex flex-col items-center justify-start overflow-y-auto bg-bordo px-7 py-6 [@media(min-height:740px)]:justify-center text-center text-[#f6f0e5]">
      {CONFETE.map(([x, y, r, s, cor, o], i) => (
        <svg key={i} aria-hidden viewBox="0 0 24 24" width={s} height={s} className="absolute" style={{ left: `${x}%`, top: `${y}%`, transform: `rotate(${r}deg)`, opacity: o }}>
          <path d="M12 1.5c.6 4.9 2.6 8.2 10.5 10.5-7.9 2.3-9.9 5.6-10.5 10.5-.6-4.9-2.6-8.2-10.5-10.5C9.4 9.7 11.4 6.4 12 1.5z" fill={cor} />
        </svg>
      ))}
      <p className="text-[14px] tracking-[.08em] text-manteiga uppercase">nova conquista</p>
      <MascoteCelebracao momento={c.id === "seguidos" ? "sequencia" : c.id === "meta" ? "meta" : "conquista"} />
      <div ref={ref} className="mt-2 drop-shadow-[0_18px_30px_rgba(0,0,0,.35)] motion-safe:animate-[selo-chega_.6s_cubic-bezier(.2,1.4,.4,1)]">
        <SeloConquista id={c.id} nivel={c.nivel} tamanho={132} />
      </div>
      <p className="mt-6 font-revista text-[32px] leading-[1.1]">{c.nome}</p>
      <p className="mt-2.5 max-w-[320px] text-[16px] leading-snug">{c.frase}</p>
      {proximo ? <p className="mt-3.5 text-[14px] opacity-85">próximo nível: {proximo}</p> : null}
      <div className="relative mt-6 mb-[env(safe-area-inset-bottom)] mx-auto flex w-full max-w-[420px] flex-col gap-2.5">
        <button type="button" onClick={compartilhar} disabled={enviando} className="min-h-12 rounded-full bg-manteiga text-[15px] font-semibold text-bordo disabled:opacity-70">{enviando ? "Preparando a imagem" : "Compartilhar nos stories"}</button>
        <button type="button" onClick={fechar} className="min-h-12 rounded-full border border-[#f6f0e5]/40 text-[15px] font-semibold">Continuar</button>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Vigia a estante e comemora quando um selo sobe de nível por uma ação da
 * própria pessoa (guardar a leitura, terminar um livro). O que chega pela
 * sincronização só é anotado, sem festa. Espera a celebração do livro fechar.
 */
function useLivrosComAutoria(livros: LivroSalvo[], ligado: boolean) {
  const [dados, setDados] = useState<{ paises: Record<string, Pais | null>; generos: Record<string, GeneroAutoria | null> }>({ paises: {}, generos: {} });
  const autores = useMemo(() => [...new Set(livros.filter(l => l.status === "lido" || l.releituras?.length).map(l => l.autor).filter(Boolean))].sort().join("\n"), [livros]);
  useEffect(() => {
    if (!ligado || !autores) return;
    let ativo = true;
    Promise.all([paisesDasAutoras(autores.split("\n")), generosDasAutoras(autores.split("\n"))]).then(([paises, generos]) => {
      if (ativo) setDados({ paises, generos });
    }).catch(() => {});
    return () => { ativo = false; };
  }, [autores, ligado]);
  return useMemo(() => livros.map(l => ({ ...l, autoriaPais: l.autoriaPais ?? dados.paises[l.autor.toLowerCase()] ?? undefined, autoriaGenero: l.autoriaGenero ?? dados.generos[l.autor.toLowerCase()] ?? undefined })), [livros, dados]);
}

function useDadosSociais(email: string | null) {
  const [dados,setDados] = useState<{ email: string; clubes: number; criados: number; coreads: number } | null>(null);
  useEffect(() => {
    if (!email) return;
    let ativo = true;
    const consultar = async () => {
      try {
        const [clubes, coreads, social] = await Promise.all([import("@/lib/clubes"),import("@/lib/lerjunto"),import("@/lib/social")]);
        const eu = social.meuId();
        if (!eu) return;
        const [cs, ls] = await Promise.all([clubes.meusClubes(),coreads.minhasLeiturasJuntas()]);
        if (ativo && social.meuId() === eu) setDados({email, clubes: cs.length, criados: cs.filter(c=>c.criado_por===eu).length, coreads: ls.filter(l=>l.pessoas.some(p=>p.usuario_id===eu && p.estado!=="convidada")).length});
      } catch {}
    };
    void consultar();
    const timer = setInterval(consultar,60000);
    window.addEventListener("focus",consultar);
    return () => { ativo=false; clearInterval(timer); window.removeEventListener("focus",consultar); };
  },[email]);
  return dados?.email===email ? dados : undefined;
}

function useRegistrarSelos() {
  const perfil = usePerfil();
  const juntas = useLeiturasJuntas(perfil.livros, !!perfil.email);
  const livrosComAutoria = useLivrosComAutoria(perfil.livros, !!perfil.email);
  const social = useDadosSociais(perfil.email);
  const calculados = useMemo(() => calcularSelosLiterarios({ livros: livrosComAutoria, meta: perfil.meta, perfil, juntas, social }), [perfil, juntas, livrosComAutoria, social]);
  useEffect(() => {
    if (!perfil.email) return;
    const estado = usePerfil.getState();
    if (estado.email !== perfil.email) return;
    const anteriores = { ...estado.selosLiterarios };
    let mudou = false;
    try {
      const locais = JSON.parse(localStorage.getItem("bookside-selos-v1:" + perfil.email.toLowerCase()) ?? "{}") as Record<string, SeloGanho>;
      for (const [id, selo] of Object.entries(locais)) {
        if (!anteriores[id] || selo.registradoEm < anteriores[id].registradoEm) {
          anteriores[id] = selo;
          mudou = true;
        }
      }
    } catch {}
    for (const selo of calculados) if (selo.valor >= selo.alvo && !anteriores[selo.id]) {
      anteriores[selo.id] = { ...selo, registradoEm: new Date().toISOString() };
      mudou = true;
    }
    if (mudou) estado.atualizar({ selosLiterarios: anteriores });
  }, [perfil.email, perfil.selosLiterarios, calculados]);

}

export function AvisoConquista() {
  useRegistrarSelos();
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const email = usePerfil((s) => s.email);
  const celebrando = useCelebracao((s) => !!s.atual);
  const [fila, setFila] = useState<Conquista[]>([]);
  // só conta o que a pessoa fez com as mãos: toques e teclas recentes (ajustes automáticos e sincronização não)
  const gesto = useRef(0);
  useEffect(() => {
    const marcar = () => { gesto.current = Date.now(); };
    document.addEventListener("pointerup", marcar, true);
    document.addEventListener("keydown", marcar, true);
    return () => { document.removeEventListener("pointerup", marcar, true); document.removeEventListener("keydown", marcar, true); };
  }, []);
  useEffect(() => {
    if (!email) return;
    const t = setTimeout(() => {
      const lista = calcularConquistas({ livros, meta, paises: paisesGuardados() });
      const vistos = niveisVistos();
      const agora = Object.fromEntries(lista.map((c) => [c.id, c.nivel]));
      if (!vistos) { guardarVistos(agora); return; }
      const porAcao = Date.now() - ultimaAcaoNaEstante < 10000 && Date.now() - gesto.current < 8000 && ultimaAcaoNaEstante - gesto.current < 6000 && ultimaAcaoNaEstante >= gesto.current - 50;
      const novas = porAcao ? lista.filter((c) => vistos[c.id] !== undefined && c.nivel > (vistos[c.id] ?? 0)) : [];
      guardarVistos({ ...vistos, ...Object.fromEntries(lista.filter((c) => c.nivel > (vistos[c.id] ?? -1) || vistos[c.id] === undefined).map((c) => [c.id, c.nivel])) });
      if (novas.length) setFila((f) => [...f, ...novas.filter((n) => !f.some((x) => x.id === n.id))]);
    }, 1200);
    return () => clearTimeout(t);
  }, [livros, meta, email]);
  const atual = fila[0];
  if (!atual || celebrando || typeof document === "undefined") return null;
  return <NovaConquista key={atual.id} c={atual} fechar={() => setFila((f) => f.slice(1))} />;
}
