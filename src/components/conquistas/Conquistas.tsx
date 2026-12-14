"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import { pontosDaEstrela } from "@/components/cadastro/Arte";
import { MascoteCelebracao, type MomentoMascote } from "@/components/MascoteCelebracao";
import { SeloConquista } from "@/components/conquistas/SeloConquista";
import { metasComemoradas, useCelebracao } from "@/lib/celebrar";
import { atualizarRegistro, calcularSelosLiterarios, montarSeries, SERIES_NO_PERFIL_ALHEIO, type SeloGuardado, type Serie, type TrilhaId } from "@/lib/conquistas";
import { paisesDasAutoras, generosDasAutoras, type Pais, type GeneroAutoria } from "@/lib/nacionalidade";
import { leiturasConcluidas } from "@/lib/leituras";
import { ultimaAcaoNaEstante, usePerfil, type LivroSalvo } from "@/lib/perfil-store";

// ───────── os dados ─────────

/** país e gênero de quem escreveu, para os selos que dependem disso */
function useLivrosComAutoria(livros: LivroSalvo[], ligado: boolean) {
  const [dados, setDados] = useState<{ autores: string; paises: Record<string, Pais | null>; generos: Record<string, GeneroAutoria | null> }>({ autores: "", paises: {}, generos: {} });
  const autores = useMemo(() => [...new Set(livros.filter(l => l.status === "lido" || l.releituras?.length).map(l => l.autor).filter(Boolean))].sort().join("\n"), [livros]);
  useEffect(() => {
    if (!ligado || !autores) return;
    let ativo = true;
    Promise.all([paisesDasAutoras(autores.split("\n")), generosDasAutoras(autores.split("\n"))]).then(([paises, generos]) => {
      if (ativo) setDados({ autores, paises, generos });
    }).catch(() => {});
    return () => { ativo = false; };
  }, [autores, ligado]);
  const comAutoria = useMemo(() => livros.map(l => ({ ...l, autoriaPais: l.autoriaPais ?? dados.paises[l.autor?.toLowerCase()] ?? undefined, autoriaGenero: l.autoriaGenero ?? dados.generos[l.autor?.toLowerCase()] ?? undefined })), [livros, dados]);
  return { livros: comAutoria, pronta: !autores || dados.autores === autores };
}

/*
 * Clubes e leituras juntas: consultados só ao abrir as conquistas ou ao
 * terminar um livro. Entre uma vez e outra, vale o que ficou no aparelho.
 */
type Social = { email: string; clubes: number; criados: number; coreads: number; juntas: number };
const CHAVE_SOCIAL = "bookside-selos-social-v1:";
const useSocialGuardado = create<{ dados: Social | null }>(() => ({ dados: null }));

async function consultarSocial(email: string) {
  try {
    const [clubes, coreads, social] = await Promise.all([import("@/lib/clubes"), import("@/lib/lerjunto"), import("@/lib/social")]);
    const eu = social.meuId();
    if (!eu) return;
    const [cs, ls] = await Promise.all([clubes.meusClubes(), coreads.minhasLeiturasJuntas()]);
    if (social.meuId() !== eu) return;
    const dados: Social = {
      email,
      clubes: cs.length,
      criados: cs.filter(c => c.criado_por === eu).length,
      coreads: ls.filter(l => l.pessoas.some(p => p.usuario_id === eu && p.estado !== "convidada")).length,
      juntas: new Set(ls.filter(l => l.pessoas.some(p => p.usuario_id === eu && p.terminou)).map(l => l.id)).size,
    };
    useSocialGuardado.setState({ dados });
    try { localStorage.setItem(CHAVE_SOCIAL + email.toLowerCase(), JSON.stringify(dados)); } catch {}
  } catch {}
}

function useSocial(email: string | null) {
  const dados = useSocialGuardado(s => s.dados);
  useEffect(() => {
    if (!email || useSocialGuardado.getState().dados?.email === email) return;
    try {
      const guardado = JSON.parse(localStorage.getItem(CHAVE_SOCIAL + email.toLowerCase()) ?? "null") as Social | null;
      if (guardado) useSocialGuardado.setState({ dados: guardado });
    } catch {}
  }, [email]);
  return dados && dados.email === email ? dados : undefined;
}

/** os selos da própria pessoa, calculados do mesmo jeito em qualquer tela */
function useMeusSelos() {
  const perfil = usePerfil();
  const social = useSocial(perfil.email);
  const { livros, pronta } = useLivrosComAutoria(perfil.livros, !!perfil.email);
  const calculados = useMemo(() => calcularSelosLiterarios({ livros, meta: perfil.meta, perfil, juntas: social?.juntas, social }), [perfil, social, livros]);
  return { perfil, calculados, autoriaPronta: pronta };
}

const visivel = (c: Serie) => !c.segredo || c.ganhos > 0;

/** a coleção: a minha, ou (com os livros de outra pessoa) a que aparece no perfil dela */
function useColecao(proprio: boolean, livrosDela: LivroSalvo[], meta: number | null) {
  const meus = useMeusSelos();
  return useMemo(() => {
    if (proprio) return montarSeries(meus.calculados, meus.perfil.selosLiterarios).filter(visivel);
    const calculados = calcularSelosLiterarios({ livros: livrosDela, meta });
    return montarSeries(calculados).filter((c) => SERIES_NO_PERFIL_ALHEIO.some((s) => c.id === s || (s.endsWith("-") && c.id.startsWith(s))));
  }, [proprio, meus.calculados, meus.perfil.selosLiterarios, livrosDela, meta]);
}

/** as próximas a chegar: as que já andaram mais */
const proximas = (lista: Serie[], quantas: number) =>
  lista.filter((c) => c.progresso).sort((a, b) => (b.progresso ?? 0) - (a.progresso ?? 0)).slice(0, quantas);

// ───────── detalhe (toque num selo) ─────────

function Detalhe({ c, fechar, proprio }: { c: Serie; fechar: () => void; proprio: boolean }) {
  const selo = useRef<HTMLDivElement>(null);
  const [enviando, setEnviando] = useState(false);
  async function compartilhar() {
    const svg = selo.current?.querySelector("svg");
    if (!svg || enviando) return;
    setEnviando(true);
    try {
      const png = await imagemDoSelo(svg, { id: c.desenho, momento: "conquista", nivel: c.ganhos, nome: c.nome, frase: c.texto }, "CONQUISTA");
      const arquivo = new File([png], "bookside-conquista.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo] });
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(png);
        a.download = arquivo.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
    } catch {
      /* a pessoa desistiu de compartilhar */
    } finally {
      setEnviando(false);
    }
  }
  useEffect(() => {
    const t = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", t);
    return () => document.removeEventListener("keydown", t);
  }, [fechar]);
  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <button type="button" aria-label="Fechar" onClick={fechar} className="absolute inset-0 size-full bg-[#27272566]" />
      <section role="dialog" aria-modal aria-label={c.titulo} className="absolute inset-x-0 bottom-0 mx-auto max-h-[85dvh] max-w-[480px] overflow-y-auto rounded-t-[28px] bg-creme-quente px-5 pt-7 pb-[max(28px,env(safe-area-inset-bottom))] text-center text-ameixa">
        <div ref={selo} className="flex justify-center"><SeloConquista id={c.desenho} nivel={c.ganhos} progresso={c.progresso} tamanho={120} /></div>
        <p className="mt-3.5 font-revista text-[24px] leading-tight">{c.titulo}</p>
        <p className="mt-1.5 text-[16px] leading-snug">{c.proxima ? `para ganhar: ${c.proxima.como}.` : `o que precisava: ${c.niveis.at(-1)?.como ?? ""}.`}</p>
        {c.proxima && c.proxima.falta !== "ainda não" ? <p className="mt-1 text-[14px] text-cinza">{c.proxima.falta}</p> : null}
        <ul className="mt-4 divide-y divide-linha text-left">
          {c.niveis.map((n) => (
            <li key={n.id} className="flex items-center gap-3 py-2.5">
              <span aria-hidden className={`grid size-6 flex-none place-items-center rounded-full text-[12px] ${n.ganho ? "bg-bordo text-[#f6f0e5]" : "bg-[#edeae1] text-cinza"}`}>{n.ganho ? "✓" : ""}</span>
              <span className="min-w-0 flex-1"><span className={`block text-[14px] ${n.ganho ? "font-semibold" : ""}`}>{n.nome}</span><span className="block text-[12px] leading-snug text-cinza">{n.como}</span></span>
              <span className="text-[12px] text-cinza">{n.registradoEm ? new Date(n.registradoEm).toLocaleDateString("pt-BR") : ""}</span>
            </li>
          ))}
        </ul>
        {c.livros.length ? (
          <details className="mt-3 text-left">
            <summary className="flex min-h-11 cursor-pointer items-center text-[14px] font-semibold text-bordo">livros que contaram ({c.livros.length})</summary>
            <ul className="divide-y divide-linha">
              {c.livros.map((l) => (
                <li key={l.id} className="py-2"><Link href={`/livro/${l.id}`} className="text-sm font-semibold">{l.titulo}</Link><p className="text-xs text-cinza">{l.autor}</p></li>
              ))}
            </ul>
          </details>
        ) : null}
        {proprio && c.ganhos ? <button type="button" disabled={enviando} onClick={compartilhar} className="mt-5 min-h-11 w-full rounded-full bg-bordo text-[15px] font-semibold text-creme">compartilhar</button> : null}
        <button type="button" onClick={fechar} className="mt-2 min-h-11 w-full rounded-full border border-linha text-[15px] font-semibold">fechar</button>
      </section>
    </div>,
    document.body,
  );
}

// ───────── a coleção (aba do perfil e /conquistas) ─────────

function Selo({ c, abrir }: { c: Serie; abrir: () => void }) {
  return (
    <button type="button" onClick={abrir} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
      <SeloConquista id={c.desenho} nivel={c.ganhos} progresso={c.progresso} tamanho={76} />
      <span className={`line-clamp-2 text-[12px] leading-tight font-semibold ${c.ganhos ? "" : "text-cinza"}`}>{c.ganhos ? c.nome : c.titulo}</span>
      {c.niveis.length > 1 ? <span className="text-[11px] text-cinza">nível {c.ganhos} de {c.niveis.length}</span> : null}
    </button>
  );
}

function Grade({ titulo, itens, abrir }: { titulo: string; itens: Serie[]; abrir: (id: string) => void }) {
  if (!itens.length) return null;
  return (
    <section>
      <Titulo>{titulo}</Titulo>
      <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-4 lg:grid-cols-5">
        {itens.map((x) => <Selo key={x.id} c={x} abrir={() => abrir(x.id)} />)}
      </div>
    </section>
  );
}

/** os selos de quem é o perfil: no seu, com o que falta; no de outra pessoa, só os já ganhos */
export function AbaConquistas({ livros, meta, proprio, nome }: { livros: LivroSalvo[]; meta: number | null; proprio: boolean; nome?: string }) {
  const email = usePerfil((s) => s.email);
  useEffect(() => { if (proprio && email) void consultarSocial(email); }, [proprio, email]);
  const lista = useColecao(proprio, livros, meta);
  const [aberta, setAberta] = useState<string | null>(null);
  const ganhas = lista.filter((c) => c.ganhos);
  const faltam = proprio ? lista.filter((c) => !c.ganhos) : [];
  const perto = proprio ? proximas(lista, 3) : [];
  const niveis = lista.reduce((n, c) => n + c.niveis.length, 0);
  const meus = lista.reduce((n, c) => n + c.ganhos, 0);
  const c = lista.find((x) => x.id === aberta);
  if (!proprio && !ganhas.length) return <p className="text-[15px] text-[var(--suave)]">{nome ?? "este leitor"} ainda não tem conquistas à mostra.</p>;
  return (
    <div className="space-y-7 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-10 lg:space-y-0">
      <aside className="space-y-5 lg:order-2">
        <div className="rounded-[22px] border border-linha bg-creme-quente p-4 text-ameixa">
          <p className="text-[13px] text-cinza">a coleção</p>
          <p className="mt-0.5 text-[15px]"><b className="mr-1.5 font-revista text-[30px] leading-none font-medium text-bordo">{ganhas.length}</b>{proprio ? `de ${lista.length} selos` : ganhas.length === 1 ? "selo" : "selos"}</p>
          {proprio && niveis ? (
            <>
              <span aria-hidden className="mt-3 block h-1.5 overflow-hidden rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${(meus / niveis) * 100}%` }} /></span>
              <p className="mt-1.5 text-[12px] text-cinza">{meus} de {niveis} níveis</p>
            </>
          ) : null}
        </div>
        {perto.length ? (
          <section>
            <Titulo>próximas</Titulo>
            <ul className="mt-2 divide-y divide-linha">
              {perto.map((x) => (
                <li key={x.id}>
                  <button type="button" onClick={() => setAberta(x.id)} className="flex w-full items-center gap-3 py-2.5 text-left">
                    <SeloConquista id={x.desenho} nivel={x.ganhos} progresso={x.progresso} tamanho={48} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold">{x.proxima?.nome ?? x.titulo}</span>
                      {x.proxima ? <span className="block text-[12px] leading-snug text-cinza">{x.proxima.como} · {x.proxima.falta}</span> : null}
                      <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${(x.progresso ?? 0) * 100}%` }} /></span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </aside>
      <div className="space-y-8 lg:order-1">
        <p className="text-[13px] text-cinza">toque num selo para ver o que ele é e como ganhar.</p>
        <Grade titulo="conquistados" itens={ganhas} abrir={setAberta} />
        <Grade titulo="a conquistar" itens={faltam} abrir={setAberta} />
      </div>
      {c ? <Detalhe c={c} proprio={proprio} fechar={() => setAberta(null)} /> : null}
    </div>
  );
}

export function ColecaoConquistas() {
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  return (
    <div className="mx-auto w-full max-w-[1000px] px-5 pb-10 text-ameixa">
      <AbaConquistas livros={livros} meta={meta} proprio />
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
async function imagemDoSelo(svg: SVGSVGElement, c: Festa, rotulo = "NOVA CONQUISTA"): Promise<Blob> {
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
  ctx.fillText(rotulo, W / 2, 420);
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

function NovaConquista({ c, fechar }: { c: Festa; fechar: () => void }) {
  const [selecionada, setSelecionada] = useState(0);
  const seloAtual = c.itens?.[selecionada] ?? c;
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
      const blob = await imagemDoSelo(svg, seloAtual);
      const arquivo = new File([blob], `conquista-${seloAtual.id}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [arquivo] })) {
        try { await navigator.share({ files: [arquivo], title: seloAtual.nome }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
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
  return createPortal(
    <div role="dialog" aria-modal aria-label={`nova conquista: ${c.nome}`} className="fixed inset-0 z-[95] flex flex-col items-center justify-start overflow-y-auto bg-[#711427] px-7 pt-[max(24px,env(safe-area-inset-top))] pb-6 text-center text-[#f6f0e5]">
      {CONFETE.map(([x, y, r, s, cor, o], i) => (
        <svg key={i} aria-hidden viewBox="0 0 24 24" width={s} height={s} className="absolute" style={{ left: `${x}%`, top: `${y}%`, transform: `rotate(${r}deg)`, opacity: o }}>
          <polygon points={pontosDaEstrela(12, 12, 11)} fill={cor} />
        </svg>
      ))}
      <p className="text-[14px] tracking-[.08em] text-manteiga uppercase">nova conquista</p>
      <p className="mt-3 font-revista text-[32px] leading-[1.1]">{c.nome}</p>
      <div className="mt-4 flex shrink-0 items-center justify-center gap-3"><MascoteCelebracao momento={seloAtual.momento} variante={seloAtual.nivel - 1} compacto /><div ref={ref} className="shrink-0 motion-safe:animate-[selo-chega_.6s_cubic-bezier(.2,1.4,.4,1)]"><SeloConquista id={seloAtual.id} nivel={seloAtual.nivel} tamanho={148} /></div></div>
      {c.itens?.length ? <>
        <p className="mt-2 font-revista text-[22px]">{seloAtual.nome}</p>
        <div className="mt-4 grid w-full max-w-[420px] grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Selos conquistados">
          {c.itens.map((item, i) => <button type="button" key={i} aria-pressed={selecionada === i} onClick={() => setSelecionada(i)} className={`flex min-w-0 flex-col items-center rounded-xl border px-1 py-2 ${selecionada === i ? "border-manteiga bg-manteiga/10" : "border-white/15"}`}><SeloConquista id={item.id} nivel={item.nivel} tamanho={48} /><span className="text-[11px] leading-tight">{item.nome}</span></button>)}
        </div>
      </> : <p className="mt-2.5 max-w-[320px] text-[16px] leading-snug">{c.frase}</p>}
      {c.proxima ? <p className="mt-3.5 text-[14px] opacity-85">próximo nível: {c.proxima}</p> : null}
      <div className="relative mt-6 mb-[env(safe-area-inset-bottom)] mx-auto flex w-full max-w-[420px] flex-col gap-2.5">
        <button type="button" onClick={compartilhar} disabled={enviando} className="min-h-12 rounded-full bg-manteiga text-[15px] font-semibold text-[#711427] disabled:opacity-70">{enviando ? "Preparando a imagem" : "Compartilhar selo nos stories"}</button>
        <button type="button" onClick={fechar} className="min-h-12 rounded-full border border-[#f6f0e5]/40 text-[15px] font-semibold">Continuar</button>
      </div>
    </div>,
    document.body,
  );
}

/** a própria pessoa acabou de mexer na estante (a sincronização da nuvem não conta) */
function useGesto() {
  const gesto = useRef(0);
  useEffect(() => {
    const marcar = () => { gesto.current = Date.now(); };
    document.addEventListener("pointerup", marcar, true);
    document.addEventListener("keydown", marcar, true);
    return () => { document.removeEventListener("pointerup", marcar, true); document.removeEventListener("keydown", marcar, true); };
  }, []);
  return () => Date.now() - ultimaAcaoNaEstante < 10000 && Date.now() - gesto.current < 8000 && ultimaAcaoNaEstante - gesto.current < 6000 && ultimaAcaoNaEstante >= gesto.current - 50;
}

/** os desafios são calculados no app: conclui na hora em que o livro é marcado, em qualquer tela */
async function concluirDesafios() {
  try {
    const [d, social, { celebrar }] = await Promise.all([import("@/lib/desafios"), import("@/lib/social"), import("@/lib/celebrar")]);
    const eu = social.meuId();
    if (!eu) return;
    const r = await d.meusDesafios();
    const jaConcluidos = new Set([...d.concluidosVistos(), ...r.participantes.filter((p) => p.usuario_id === eu && p.concluido_em).map((p) => p.desafio_id)]);
    const novos = await d.sincronizarMeuProgresso(r.desafios, r.participo, usePerfil.getState().livros, jaConcluidos);
    if (!novos.length) return;
    d.marcarConcluidos(novos.map((x) => x.id));
    celebrar({ tipo: "desafio", chamada: "Desafio concluído", titulo: novos[0].titulo, texto: "você completou o desafio ✦" });
  } catch {}
}

type Festa = { id: TrilhaId; momento: MomentoMascote; nivel: number; nome: string; frase: string; proxima?: string; itens?: Omit<Festa, "itens">[] };

/** um selo vira uma comemoração; vários de uma vez, uma só */
function festaDe(novos: SeloGuardado[], series: Serie[]): Festa | null {
  const achar = (s: SeloGuardado) => series.find((c) => c.niveis.some((n) => n.id === s.id));
  const c = novos[0] && achar(novos[0]);
  if (!c) return null;
  // o mascote segue o assunto do selo, não o desenho da medalha
  const momento: MomentoMascote = c.id === "sequencia" ? "sequencia" : c.id.startsWith("meta-") ? "meta" : "conquista";
  if (novos.length > 1)
    return { id: c.desenho, momento, nivel: c.ganhos, nome: `${novos.length} selos novos`, frase: "", itens: novos.flatMap((s) => { const serie = achar(s); return serie ? [{ id: serie.desenho, momento, nivel: Math.max(1, serie.niveis.findIndex((n) => n.id === s.id) + 1), nome: s.nome, frase: `Um selo novo em ${serie.titulo}.` }] : []; }) };
  return { id: c.desenho, momento, nivel: c.ganhos, nome: novos[0].nome, frase: `Um selo novo em ${c.titulo}.`, proxima: c.proxima?.nome };
}

/**
 * Registra os selos e comemora os que chegam por uma ação da própria pessoa
 * (guardar a leitura, terminar um livro). O que chega pela sincronização só é
 * anotado, sem festa. Espera a celebração do livro fechar.
 */
export function AvisoConquista() {
  const { perfil, calculados, autoriaPronta } = useMeusSelos();
  const porAcao = useGesto();
  const celebrando = useCelebracao((s) => !!s.atual);
  const [novos, setNovos] = useState<SeloGuardado[]>([]);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    if (!perfil.email) return;
    const estado = usePerfil.getState();
    if (estado.email !== perfil.email) return;
    const anteriores = { ...estado.selosLiterarios };
    let mudou = false;
    try {
      const locais = JSON.parse(localStorage.getItem("bookside-selos-v1:" + perfil.email.toLowerCase()) ?? "{}") as Record<string, SeloGuardado>;
      for (const [id, selo] of Object.entries(locais)) {
        const antes = anteriores[id];
        if (!antes || (!antes.retiradoEm && selo.registradoEm < antes.registradoEm)) {
          anteriores[id] = selo;
          mudou = true;
        }
      }
    } catch {}
    const r = atualizarRegistro(anteriores, calculados, porAcao(), autoriaPronta);
    if (mudou || r.mudou) estado.atualizar({ selosLiterarios: r.selos });
    if (r.novos.length) setNovos((n) => [...n, ...r.novos]);
    // porAcao só lê refs: não precisa refazer o efeito
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil.email, perfil.selosLiterarios, calculados, autoriaPronta]);

  // terminou um livro (ou andou na leitura): clubes, leituras juntas e desafios
  const concluidos = useMemo(() => leiturasConcluidas(perfil.livros).length, [perfil.livros]);
  const antesConcluidos = useRef(concluidos);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const terminou = concluidos !== antesConcluidos.current;
    antesConcluidos.current = concluidos;
    if (!perfil.email || !porAcao()) return;
    const email = perfil.email;
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      if (terminou) void consultarSocial(email);
      void concluirDesafios();
    }, 2500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil.livros]);

  // um instante para juntar os selos que chegam em sequência
  useEffect(() => {
    setPronto(false);
    if (!novos.length) return;
    const t = setTimeout(() => setPronto(true), 1200);
    return () => clearTimeout(t);
  }, [novos]);
  const festa = useMemo(() => {
    if (!pronto) return null;
    const mostrar = novos.filter((s) => !metasComemoradas.has(Number(/^meta-(\d{4})$/.exec(s.id)?.[1])));
    return festaDe(mostrar, montarSeries(calculados, perfil.selosLiterarios));
  }, [pronto, novos, calculados, perfil.selosLiterarios]);
  if (!festa || celebrando || typeof document === "undefined") return null;
  return <NovaConquista c={festa} fechar={() => setNovos([])} />;
}
