"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useImportacao } from "@/lib/importacao";
import { createPortal } from "react-dom";
import { create } from "zustand";
import { FecharFesta, useFocoFesta } from "@/components/Celebracao";
import festaCss from "@/components/Celebracao.module.css";
import { type MomentoMascote } from "@/components/MascoteCelebracao";
import { arteDoCartao, CapaCarimbos, CapaConquista, CarimboSolto, CartaoCarimbos, corEscura, FilaCarimbos } from "@/components/conquistas/CartaoCarimbos";
import { SeloConquista } from "@/components/conquistas/SeloConquista";
import { metasComemoradas, useCelebracao } from "@/lib/celebrar";
import { agruparSeries, classificarSeries, CATEGORIAS_SELOS, atualizarRegistro, calcularSelosLiterarios, montarSeries, SERIES_NO_PERFIL_ALHEIO, type SeloGuardado, type Serie, type TrilhaId, type LivroDoSelo } from "@/lib/conquistas";
import { paisesDasAutoras, generosDasAutoras, type Pais, type GeneroAutoria } from "@/lib/nacionalidade";
import { leiturasConcluidas } from "@/lib/leituras";
import { ultimaAcaoNaEstante, usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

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
type Social = { email: string; clubes: number; criados: number; coreads: number; juntas: number; livrosJuntos?: LivroSalvo[] };
const CHAVE_SOCIAL = "bookside-selos-social-v1:";
const useSocialGuardado = create<{ dados: Social | null }>(() => ({ dados: null }));

async function consultarSocial(email: string) {
  try {
    const [clubes, coreads, social] = await Promise.all([import("@/lib/clubes"), import("@/lib/lerjunto"), import("@/lib/social")]);
    const eu = social.meuId();
    if (!eu) return;
    const [cs, ls] = await Promise.all([clubes.meusClubes(), coreads.minhasLeiturasJuntas()]);
    if (social.meuId() !== eu) return;
    const terminadas = [...new Map(ls.filter(l => l.pessoas.some(p => p.usuario_id === eu && p.terminou)).map(l => [l.id, l])).values()];
    const dados: Social = {
      email,
      clubes: cs.length,
      criados: cs.filter(c => c.criado_por === eu).length,
      coreads: ls.filter(l => l.pessoas.some(p => p.usuario_id === eu && p.estado !== "convidada")).length,
      juntas: terminadas.length,
      livrosJuntos: terminadas.map(l => ({ ...l.livro, status: "lido" as const })),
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
  const calculados = useMemo(() => calcularSelosLiterarios({ livros, meta: perfil.meta, perfil, juntas: social?.juntas, livrosJuntos: social?.livrosJuntos, social }), [perfil, social, livros]);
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

// ───────── detalhe (toque num selo) ─────────

function LivroContabilizado({ livro, fechar, recorde = false }: { livro: LivroDoSelo; fechar: () => void; recorde?: boolean }) {
  return (
    <Link href={`/livro/${encodeURIComponent(livro.id)}`} onClick={fechar} className="flex min-w-0 items-center gap-3 rounded-xl py-2 text-left hover:opacity-85">
      <span className="w-[44px] flex-none"><CapaAuto livro={livro} className="aspect-[2/3] w-full shadow-sm [&>span:last-child]:hidden" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold leading-tight">{tituloLimpo(livro.titulo)}</span>
        <span className="mt-0.5 block text-[12px] opacity-75">{livro.autor}</span>
        {livro.paginas != null ? <span className={`mt-1 block text-[12px] ${recorde ? "font-bold" : "opacity-85"}`}>{livro.paginas.toLocaleString("pt-BR")} páginas {recorde && livro.origemPaginas ? <span className="font-normal opacity-75">· {livro.origemPaginas === "catalogo" ? "do catálogo" : "cadastradas na estante"}</span> : null}</span> : null}
        {livro.detalhe && <span className="mt-0.5 block text-[12px] opacity-80">{livro.detalhe}</span>}
      </span>
      <span aria-hidden className="shrink-0 text-lg">›</span>
    </Link>
  );
}

/** As fontes do nível selecionado: nunca mistura os livros de níveis diferentes. */
function LivrosDoSelo({ c, proprio, fechar }: { c: Serie; proprio: boolean; fechar: () => void }) {
  const niveis = c.niveis.filter(n => proprio || n.ganho);
  const [nivelId, setNivelId] = useState(() => (c.id === "tijolo" ? [...niveis].reverse().find(n => n.ganho)?.id : undefined) ?? (proprio ? c.proxima?.id : undefined) ?? niveis[niveis.length - 1]?.id);
  const [limite, setLimite] = useState(12);
  const [busca, setBusca] = useState("");
  const nivel = niveis.find(n => n.id === nivelId) ?? niveis[niveis.length - 1];
  if (!nivel) return null;
  const fontes = nivel.livros ?? [];
  const normalizar = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const filtrados = fontes.filter(l => normalizar(`${l.titulo} ${l.autor} ${l.paginas ?? ""} ${l.detalhe ?? ""}`).includes(normalizar(busca.trim())));
  const semLivros = ["estantes", "estante-publica", "meu-bookside", "primeiro-clube", "criar-clube", "iniciar-coread"].includes(c.id);
  return (
    <details className="group mt-4 rounded-2xl border border-current/20 px-3.5 text-left">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-[14px] font-semibold [&::-webkit-details-marker]:hidden">{semLivros ? "como foi contabilizado" : "livros que contaram"}<span aria-hidden className="transition-transform group-open:rotate-90">›</span></summary>
      <div className="pb-3.5">
      {niveis.length > 1 && <div role="group" aria-label="Escolher nível" className="mt-3 flex flex-wrap gap-1.5">
        {niveis.map((n,i) => <button key={n.id} type="button" aria-pressed={nivel.id === n.id} onClick={() => { setNivelId(n.id); setLimite(12); setBusca(""); }} className={`min-h-10 rounded-full border px-3 text-xs font-semibold ${nivel.id === n.id ? "border-current bg-black/10" : "border-current/20"}`}>{n.ganho ? "✓ " : ""}{c.id === "tijolo" ? `${n.alvo.toLocaleString("pt-BR")} p.` : `nível ${i+1}`}</button>)}
      </div>}
      <p className="mt-3 text-sm font-semibold">{nivel.nome}</p>
      <p className="mt-1 text-xs leading-relaxed opacity-80">{nivel.historico ? "Conquista registrada anteriormente. As fontes são as guardadas na época." : semLivros ? nivel.como : `${fontes.length} ${fontes.length === 1 ? "livro considerado" : "livros considerados"} para este nível. ${nivel.como}.`}</p>
      {nivel.contagem && <p className="mt-2 text-sm font-semibold">{nivel.contagem}</p>}
      {c.id === "autor-coracao" && <p className="mt-1 text-xs opacity-80">A contagem considera a autoria com mais obras; empates aparecem juntos.</p>}
      {["paises","lusofonos","mulheres-mundo","brasileiros","latinoamericanos","africa","asia","mulheres","generos"].includes(c.id) && <p className="mt-1 text-xs opacity-80">Os livros são as fontes da contagem; valores repetidos não aumentam o total.</p>}
      {fontes.length > 12 && <input type="search" value={busca} onChange={e => {setBusca(e.target.value);setLimite(12);}} placeholder="buscar título, autor ou páginas" aria-label="Buscar livros considerados" className="mt-3 h-11 w-full rounded-xl border border-current/20 bg-white/40 px-3 text-base placeholder:opacity-70" />}
      {filtrados.length ? <ul className="mt-2 divide-y divide-current/15">{filtrados.slice(0,limite).map(l => <li key={l.id}><LivroContabilizado livro={l} fechar={fechar} /></li>)}</ul> : <p className="mt-3 rounded-xl bg-white/40 p-3 text-[13px] leading-relaxed">{busca ? "Nenhum livro encontrado." : semLivros ? "Este selo é conquistado por ações no app, não por livros específicos." : c.id === "tijolo" ? `Nenhum livro concluído com ${nivel.alvo.toLocaleString("pt-BR")} páginas ou mais neste nível.` : nivel.valor > 0 ? "O progresso está registrado, mas a lista dos livros deste nível ainda não está disponível." : "Nenhum livro atende à regra deste nível ainda."}</p>}
      {filtrados.length > limite && <button type="button" onClick={() => setLimite(n => n+24)} className="mt-2 min-h-11 w-full rounded-full border border-current/30 text-sm font-semibold">ver mais ({filtrados.length - limite})</button>}
      </div>
    </details>
  );
}

const dataCurta = (d: string) => new Date(d).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" }).replace(/ de /g, " ").replace(".", "");

function Detalhe({ c, fechar, proprio }: { c: Serie; fechar: () => void; proprio: boolean }) {
  const selo = useRef<HTMLDivElement>(null);
  const [enviando, setEnviando] = useState(false);
  async function compartilhar() {
    const svg = selo.current?.querySelector("svg");
    if (!svg || enviando) return;
    setEnviando(true);
    try {
      const png = await imagemDoCartao(svg);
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
  const arte = arteDoCartao(c.categoria);
  // a folha é sempre clara: usa a cor mais escura do cartão para o texto
  const est = { fundo: "#FFFCF8", cor: corEscura(arte) };
  const prox = proprio ? c.proxima : undefined;
  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <button type="button" aria-label="Fechar" onClick={fechar} className="absolute inset-0 size-full bg-[#27272566]" />
      <section role="dialog" aria-modal aria-label={c.titulo} className="absolute inset-x-0 bottom-0 mx-auto max-h-[90dvh] max-w-[480px] overflow-y-auto rounded-t-[28px] px-4 pt-4 pb-[max(20px,env(safe-area-inset-bottom))] text-left" style={{ background: est.fundo, color: est.cor }}>
        <div className="flex items-center justify-between pb-2 pl-1">
          <p className="text-[12px] font-semibold opacity-75">{c.categoria}</p>
          <button type="button" aria-label="fechar" onClick={fechar} className="-my-1 -mr-1 grid size-11 place-items-center text-[22px] leading-none">×</button>
        </div>
        <h2 className="sr-only">{c.titulo}: {c.ganhos} {proprio ? `de ${c.niveis.length} selos` : "selos"}</h2>
        <div ref={selo}><CapaConquista categoria={c.categoria} titulo={c.titulo} ganhos={c.ganhos} total={proprio ? c.niveis.length : c.ganhos} comConta={proprio} className="block w-full rounded-2xl" /></div>
        {prox ? (
          <div className="mt-4 px-1">
            <p className="font-revista leading-tight" style={{ fontSize: 24 }}>{prox.falta || prox.como}</p>
            <p className="mt-1 text-[13px] opacity-80">para ganhar <b>{prox.nome}</b></p>
            {prox.contagem && prox.alvo > 1 ? <>
              <span aria-hidden className="mt-3 block h-2 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-current" style={{ width: `${Math.min(100, Math.round(100 * prox.valor / prox.alvo))}%` }} /></span>
              <p className="mt-1.5 text-[12px] opacity-80">{prox.contagem}</p>
            </> : null}
          </div>
        ) : proprio ? <p className="mt-4 px-1 font-revista" style={{ fontSize: 24 }}>cartela completa ✦</p> : null}
        {c.id === "tijolo" && (proprio || c.ganhos > 0) && (c.recordistas?.length ?? 0) > 0 ? (
          <section aria-label="Maior livro concluído" className="mt-4 rounded-2xl border border-current/20 bg-black/[.03] p-3.5 text-left">
            <h3 className="text-[15px] font-bold">{c.recordistas!.length > 1 ? "Maiores livros concluídos (empate)" : "Maior livro concluído"}</h3>
            <p className="mt-1 text-xs opacity-80">É esse tamanho que determina o progresso no Tijolão. Toque no livro para conferir a edição e as páginas.</p>
            <ul className="mt-2 divide-y divide-current/15">{c.recordistas!.map(l => <li key={l.id}><LivroContabilizado livro={l} fechar={fechar} recorde /></li>)}</ul>
          </section>
        ) : null}
        <ul className="mt-4 divide-y divide-dashed divide-current/25 px-1">
          {c.niveis.map((n, i) => (!proprio && !n.ganho) ? null : (
            <li key={n.id} className="flex min-h-14 items-center gap-3 py-2.5">
              <CarimboSolto categoria={c.categoria} i={i} cheio={n.ganho} cor={est.cor} papel={est.fundo} />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] leading-tight font-semibold">{n.nome}</span>
                <span className="mt-0.5 block text-[12px] leading-snug opacity-75">{n.como}</span>
              </span>
              {n.ganho ? (n.registradoEm ? <span className="flex-none text-[12px] opacity-75">{dataCurta(n.registradoEm)}</span> : null)
                : n.id === prox?.id ? <span className="flex-none rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: arte.fundo === est.cor ? arte.tinta : arte.fundo, color: est.cor }}>próximo</span> : null}
            </li>
          ))}
        </ul>
        <LivrosDoSelo key={c.id} c={c} proprio={proprio} fechar={fechar} />
        {proprio && c.ganhos ? <button type="button" disabled={enviando} onClick={compartilhar} className="mt-4 min-h-12 w-full rounded-full text-[14px] font-semibold text-white disabled:opacity-60" style={{ background: est.cor }}>compartilhar conquista</button> : null}
      </section>
    </div>,
    document.body,
  );
}

// ───────── a coleção (aba do perfil e /conquistas) ─────────

function Barra({ valor, alvo }: { valor: number; alvo: number }) {
  return <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${alvo > 0 ? Math.min(100, Math.max(0, valor / alvo * 100)) : 0}%` }} /></span>;
}

function SeloPendente({ c, abrir, categoria = false }: { c: Serie; abrir: () => void; categoria?: boolean }) {
  const p = c.proxima;
  if (!p) return null;
  return (
    <button type="button" onClick={abrir} className="flex w-full min-w-0 items-center gap-3 rounded-2xl border border-linha bg-creme-quente p-3 text-left text-ameixa">
      <span className="shrink-0"><SeloConquista id={c.desenho} nivel={c.ganhos} progresso={c.progresso} tamanho={58} /></span>
      <span className="min-w-0 flex-1">
        {categoria && <span className="mb-0.5 block text-[11px] text-cinza">{CATEGORIAS_SELOS[c.categoria] ?? c.categoria}</span>}
        <span className="block text-[14px] font-semibold leading-snug">{c.titulo}</span>
        <span className="mt-0.5 block text-xs leading-snug text-cinza">{c.niveis.length > 1 ? `nível ${p.indice} de ${c.niveis.length} · ${p.nome}` : p.nome}</span>
        {p.contagem ? <><Barra valor={p.valor} alvo={p.alvo} /><span className="mt-1.5 block text-[12px] leading-snug text-cinza">{p.contagem}</span><span className="mt-0.5 block text-[12px] font-semibold text-bordo">{p.falta}</span>{c.id === "tijolo" && c.recordistas?.[0] ? <span className="mt-1 block truncate text-xs text-cinza">{tituloLimpo(c.recordistas[0].titulo)} · {c.recordistas[0].paginas?.toLocaleString("pt-BR")} p.</span> : null}</> : <span className="mt-1.5 block text-[12px] leading-snug text-cinza">{p.como}</span>}
      </span>
      <span aria-hidden className="shrink-0 text-lg text-cinza">›</span>
    </button>
  );
}

function Pendentes({ titulo, itens, abrir, destaque = false, recolher = false }: { titulo: string; itens: Serie[]; abrir: (id: string) => void; destaque?: boolean; recolher?: boolean }) {
  if (!itens.length) return null;
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3"><Titulo>{titulo}</Titulo><span className="text-xs text-cinza">{itens.length} {itens.length === 1 ? "selo" : "selos"}</span></div>
      {destaque ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{itens.map(c => <SeloPendente key={c.id} c={c} categoria abrir={() => abrir(c.id)} />)}</div>
      ) : (
        <div className="mt-3 space-y-3">{agruparSeries(itens).map(grupo => (
          <details key={grupo.categoria} open={!recolher || undefined} className="rounded-2xl border border-linha px-3.5 py-1">
            <summary className="cursor-pointer py-3 text-sm font-semibold text-ameixa"><span>{grupo.titulo}</span><span className="float-right font-normal text-cinza">{grupo.itens.length}</span></summary>
            <div className="grid gap-2 pb-3 sm:grid-cols-2">{grupo.itens.map(c => <SeloPendente key={c.id} c={c} abrir={() => abrir(c.id)} />)}</div>
          </details>
        ))}</div>
      )}
    </section>
  );
}

function Grade({ titulo, itens, abrir, proprio }: { titulo: string; itens: Serie[]; abrir: (id: string) => void; proprio: boolean }) {
  if (!itens.length) return null;
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3"><Titulo>{titulo}</Titulo><span className="text-xs text-cinza">{itens.length} {itens.length === 1 ? "selo" : "selos"}</span></div>
      <div className="mt-4 space-y-5">{agruparSeries(itens).map(grupo => (
        <div key={grupo.categoria}>
          <p className="border-b border-linha pb-2 text-[13px] font-semibold text-cinza">{grupo.titulo}</p>
          <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-4 lg:grid-cols-5">
            {grupo.itens.map(c => <button key={c.id} type="button" onClick={() => abrir(c.id)} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
              <SeloConquista id={c.desenho} nivel={c.ganhos} tamanho={76} />
              <span className="text-[12px] font-semibold leading-tight">{c.nome}</span>
              <span className="text-[11px] leading-tight text-cinza">{proprio ? (c.niveis.length > 1 ? `${c.ganhos}/${c.niveis.length} níveis · ✓` : "✓ concluído") : `${c.ganhos} ${c.ganhos === 1 ? "nível" : "níveis"}`}</span>
            </button>)}
          </div>
        </div>
      ))}</div>
    </section>
  );
}

/** os selos de quem é o perfil: no seu, com o que falta; no de outra pessoa, só os já ganhos */
export function AbaConquistas({ livros, meta, proprio, nome }: { livros: LivroSalvo[]; meta: number | null; proprio: boolean; nome?: string }) {
  const email = usePerfil((s) => s.email);
  useEffect(() => { if (proprio && email) void consultarSocial(email); }, [proprio, email]);
  const lista = useColecao(proprio, livros, meta);
  const [aberta, setAberta] = useState<string | null>(null);
  const [categoria, setCategoria] = useState("");
  const ganhas = lista.filter(c => c.ganhos);
  const visiveis = proprio ? lista.filter(c => !c.segredo || c.ganhos > 0) : ganhas;
  const grupos = agruparSeries(visiveis);
  const filtro = grupos.some(g => g.categoria === categoria) ? categoria : "";
  const filtradas = visiveis.filter(c => !filtro || c.categoria === filtro);
  const meus = lista.reduce((n, c) => n + c.ganhos, 0);
  const c = visiveis.find(x => x.id === aberta);
  if (!proprio && !ganhas.length) return <p className="text-[15px] text-[var(--suave)]">{nome ?? "este leitor"} ainda não tem conquistas à mostra.</p>;
  if (!proprio) return (
    <div className="space-y-4 text-ameixa">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-linha bg-creme-quente px-4 py-3">
        <div><p className="font-revista text-xl text-bordo">{ganhas.length} selos</p><p className="text-xs text-cinza">{meus} níveis conquistados</p></div>
        <select aria-label="Filtrar selos por categoria" value={filtro} onChange={e => setCategoria(e.target.value)} className="min-h-10 max-w-full rounded-full border border-linha bg-creme px-3 text-xs text-ameixa"><option value="">Todas as categorias</option>{grupos.map(g => <option key={g.categoria} value={g.categoria}>{g.titulo}</option>)}</select>
      </div>
      {agruparSeries(filtradas).map(grupo => <section key={grupo.categoria} className="rounded-xl border border-linha p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{grupo.titulo}</h3><span className="text-xs text-cinza">{grupo.itens.length}</span></div>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">{grupo.itens.map(selo => <button key={selo.id} type="button" onClick={() => setAberta(selo.id)} className="flex min-w-0 flex-col items-center rounded-lg bg-creme-quente px-1 py-3 text-center hover:bg-bege/30"><SeloConquista id={selo.desenho} nivel={selo.ganhos} tamanho={58} /><span className="mt-1 break-words text-xs font-semibold leading-tight">{selo.nome}</span>{selo.niveis.length > 1 && <span className="mt-1 text-[11px] text-cinza">Nível {selo.ganhos}/{selo.niveis.length}</span>}</button>)}</div>
      </section>)}
      {c ? <Detalhe c={c} proprio={false} fechar={() => setAberta(null)} /> : null}
    </div>
  );
  return (
    <div className="space-y-4 text-ameixa">
      <ColecaoCarimbos itens={visiveis} abrir={setAberta} />
      {c ? <Detalhe c={c} proprio={proprio} fechar={() => setAberta(null)} /> : null}
    </div>
  );
}


// recordes de um livro só, de um dia ou de uma sequência não avançam a cada leitura
const NAO_ACUMULA = new Set(["tijolo", "maratona", "sequencia", "retomada", "fora-da-bolha"]);

/** o próximo selo que dá para alcançar lendo e registrando aos poucos */
function maisPerto(itens: Serie[]) {
  return itens
    .filter((c) => c.proxima && c.proxima.alvo > 1 && c.proxima.valor > 0 && c.proxima.falta && !NAO_ACUMULA.has(c.id))
    .sort((x, y) => y.proxima!.valor / y.proxima!.alvo - x.proxima!.valor / x.proxima!.alvo)[0];
}

/** o cartão desenhado na tela, como imagem */
async function imagemDoCartao(svg: SVGSVGElement): Promise<Blob> {
  const { width, height } = svg.viewBox.baseVal;
  const largura = 1080, altura = Math.round(1080 * height / width);
  const copia = svg.cloneNode(true) as SVGSVGElement;
  copia.removeAttribute("class");
  copia.setAttribute("width", String(largura));
  copia.setAttribute("height", String(altura));
  const im = await carregar("data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(copia)));
  const cv = document.createElement("canvas");
  cv.width = largura;
  cv.height = altura;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(im, 0, 0, cv.width, cv.height);
  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error("imagem"))), "image/png"));
}

type Grupo = ReturnType<typeof agruparSeries>[number];
const contar = (g: Grupo) => ({ ganhos: g.itens.reduce((n, c) => n + c.ganhos, 0), total: g.itens.reduce((n, c) => n + c.niveis.length, 0) });

function CartaoAberto({ g, abrir, voltar }: { g: Grupo; abrir: (id: string) => void; voltar: () => void }) {
  const inteiro = useRef<HTMLDivElement>(null);
  const topo = useRef<HTMLDivElement>(null);
  const [aviso, setAviso] = useState("");
  const { ganhos, total } = contar(g);
  useEffect(() => { topo.current?.scrollIntoView({ block: "start" }); }, []);
  async function compartilhar() {
    setAviso("");
    try {
      const svg = inteiro.current?.querySelector("svg");
      if (!svg) throw new Error("cartão");
      const blob = await imagemDoCartao(svg);
      const arquivo = new File([blob], "bookside-cartao.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [arquivo] })) {
        try { await navigator.share({ files: [arquivo], title: g.categoria }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = arquivo.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch { setAviso("Não foi possível preparar o cartão. Tente novamente."); }
  }
  return (
    <section ref={topo} data-sem-mais aria-label={g.categoria} className="mx-auto w-full max-w-[480px] scroll-mt-20">
      <button type="button" onClick={voltar} className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo">‹ coleção</button>
      <h2 className="sr-only">{g.categoria}: {ganhos} de {total} selos</h2>
      <CapaCarimbos categoria={g.categoria} ganhos={ganhos} total={total} className="block w-full rounded-2xl" />
      <ul className="mt-3 divide-y divide-dashed divide-linha rounded-2xl bg-creme-quente px-4">
        {g.itens.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => abrir(c.id)} aria-label={`${c.titulo}: ${c.ganhos} de ${c.niveis.length} selos. Ver detalhes`} className="block w-full py-3.5 text-left">
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-[15px] font-semibold text-ameixa">{c.titulo}</span>
                <span className="flex-none text-[12px] text-cinza">{c.proxima ? `${c.ganhos} de ${c.niveis.length}` : "completo ✦"}</span>
              </span>
              <span className="mt-2 block"><FilaCarimbos categoria={g.categoria} ganhos={c.ganhos} total={c.niveis.length} /></span>
              {c.proxima ? <span className="mt-1.5 block text-[12px] leading-snug text-cinza">{c.proxima.falta || c.proxima.como}</span> : null}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => void compartilhar()} className="mt-4 min-h-12 w-full rounded-full bg-bordo text-[14px] font-semibold text-creme">compartilhar meu cartão</button>
      {aviso ? <p role="status" className="mt-2 text-xs text-bordo">{aviso}</p> : null}
      {/* o cartão inteiro, fora da vista, só para virar imagem */}
      <div ref={inteiro} hidden><CartaoCarimbos categoria={g.categoria} ganhos={ganhos} total={total} /></div>
    </section>
  );
}

function ColecaoCarimbos({ itens, abrir }: { itens: Serie[]; abrir: (id: string) => void }) {
  const [aberto, setAberto] = useState<string | null>(null);
  const grupos = agruparSeries(itens);
  const g = grupos.find((x) => x.categoria === aberto);
  if (g) return <CartaoAberto g={g} abrir={abrir} voltar={() => setAberto(null)} />;
  const total = itens.reduce((n, c) => n + c.niveis.length, 0);
  const ganhos = itens.reduce((n, c) => n + c.ganhos, 0);
  const perto = maisPerto(itens);
  const mes = new Date().toISOString().slice(0, 7);
  const noMes = itens.reduce((n, c) => n + c.niveis.filter((v) => v.ganho && v.registradoEm?.startsWith(mes)).length, 0);
  return (
    <section>
      <h2 className="font-revista leading-none text-ameixa" style={{ fontSize: 30 }}>minha <em className="font-normal text-bordo">coleção</em></h2>
      <div className="mt-3 overflow-hidden rounded-[22px] border border-linha bg-creme-quente">
        <div className="relative overflow-hidden bg-[#711427] px-5 py-4 text-[#F8F4EE]">
          <p className="text-[12px] font-semibold opacity-85">você já guardou</p>
          <p className="mt-1 font-revista leading-none tabular-nums" style={{ fontSize: 46 }}>{ganhos}<span className="ml-1.5 text-[16px] opacity-75">de {total} selos</span></p>
          <span aria-hidden className="mt-3 block h-1.5 w-[56%] overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-[#FBDB91]" style={{ width: `${total ? (100 * ganhos) / total : 0}%` }} /></span>
          {noMes ? <p className="mt-2 text-[12px] opacity-85">{noMes} {noMes === 1 ? "novo" : "novos"} este mês</p> : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/conquistas/catalogo-de-selos.webp" alt="" width={720} height={480} className="pointer-events-none absolute -right-3 -bottom-2 h-auto w-[40%] max-w-[170px]" decoding="async" />
        </div>
        {perto ? (
          <button type="button" onClick={() => abrir(perto.id)} className="flex min-h-14 w-full items-center gap-3 px-5 py-2.5 text-left">
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold text-bordo">quase lá · {perto.titulo}</span>
              <span className="block text-[14px] leading-snug text-ameixa">{perto.proxima!.falta}</span>
            </span>
            <span aria-hidden className="text-bordo">›</span>
          </button>
        ) : null}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
        {grupos.map((x) => {
          const n = contar(x);
          return (
            <li key={x.categoria}>
              <button type="button" onClick={() => setAberto(x.categoria)} aria-label={`${x.categoria}: ${n.ganhos} de ${n.total} selos. Abrir cartão`} className="block w-full overflow-hidden rounded-[14px] transition-transform active:scale-[.98] motion-reduce:transition-none">
                <CartaoCarimbos categoria={x.categoria} ganhos={n.ganhos} total={n.total} className="block w-full" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ColecaoConquistas() {
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  return (
    <div className="largura-app mx-auto w-full max-w-[1000px] px-5 pb-10 text-ameixa">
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

function NovaConquista({ c, fechar }: { c: Festa; fechar: () => void }) {
  const [selecionada, setSelecionada] = useState(0);
  const seloAtual = c.itens?.[selecionada] ?? c;
  const ref = useRef<HTMLDivElement>(null);
  const [enviando, setEnviando] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  useFocoFesta(true, fechar, caixa);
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
    <div className={`${festaCss.fundo} celebra-fundo`} style={{ zIndex: 95 }} onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div ref={caixa} role="dialog" aria-modal="true" aria-label={`nova conquista: ${c.nome}`} className={`${festaCss.cartao} celebra-cartao`}>
        <FecharFesta fechar={fechar} />
        <div className="flex items-center justify-center py-2">
          <div ref={ref} className="shrink-0 motion-safe:animate-[selo-chega_.6s_cubic-bezier(.2,1.4,.4,1)]"><SeloConquista id={seloAtual.id} nivel={seloAtual.nivel} tamanho={110} /></div>
        </div>
        <h2 className={festaCss.titulo}>{c.itens?.length ? c.nome : seloAtual.momento === "sequencia" ? "sequência de leitura!" : "nova conquista!"}</h2>
        <div className={festaCss.painel}><p className="text-base font-bold">{seloAtual.nome}</p><p className={festaCss.detalhe}>{seloAtual.frase}</p></div>
        {c.itens?.length ? <div className={festaCss.seloscards} aria-label="Selos conquistados">
          {c.itens.map((item,i) => <button type="button" key={i} aria-pressed={selecionada === i} onClick={() => setSelecionada(i)}><SeloConquista id={item.id} nivel={item.nivel} tamanho={42} /><span>{item.nome}</span></button>)}
        </div> : null}
        {c.proxima ? <p className={festaCss.detalhe}>Próximo nível: {c.proxima}</p> : null}
        <div className={festaCss.acoes}>
          <button type="button" data-foco onClick={compartilhar} disabled={enviando} className={festaCss.primario}>{enviando ? "Preparando a imagem" : "compartilhar selo"}</button>
          <Link href="/perfil?aba=conquistas" onClick={fechar} className={festaCss.secundario}>ver minhas conquistas</Link>
          <button type="button" onClick={fechar} className={festaCss.terciario}>continuar</button>
        </div>
      </div>
    </div>, document.body,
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
    for (const d of novos) celebrar({ tipo: "desafio", titulo: d.titulo, desafioId: d.id, desafioMeta: d.meta, desafioUnidade: d.tipo === "minutos" ? "minutos" : d.tipo === "dias" ? "dias" : d.tipo === "paginas" ? "páginas" : d.tipo === "bingo" ? "casas" : "livros" });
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
    return { id: c.desenho, momento, nivel: c.ganhos, nome: `${novos.length} selos novos`, frase: "", itens: novos.flatMap((s) => { const serie = achar(s); return serie ? [{ id: serie.desenho, momento: serie.id === "sequencia" ? "sequencia" : serie.id.startsWith("meta-") ? "meta" : "conquista", nivel: Math.max(1, serie.niveis.findIndex((n) => n.id === s.id) + 1), nome: s.nome, frase: `Um selo novo em ${serie.titulo}.` }] : []; }) };
  return { id: c.desenho, momento, nivel: c.ganhos, nome: novos[0].nome, frase: `Um selo novo em ${c.titulo}.`, proxima: c.proxima?.nome };
}

/**
 * Registra os selos e comemora os que chegam por uma ação da própria pessoa
 * (guardar a leitura, terminar um livro). O que chega pela sincronização só é
 * anotado, sem festa. Espera a celebração do livro fechar.
 */
export function AvisoConquista() {
  const { perfil, calculados, autoriaPronta } = useMeusSelos();
  const gesto = useGesto();
  // na importação, cada livro confirmado mexe na estante: os selos são anotados sem festa
  // (senão vira uma comemoração atrás da outra). Eles continuam aparecendo em conquistas.
  const pathname = usePathname();
  const importando = useImportacao((s) => s.atual?.situacao === "importando");
  const emImportacao = useRef(false);
  emImportacao.current = importando || !!pathname?.startsWith("/estantes/importar");
  const porAcao = () => !emImportacao.current && gesto();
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

