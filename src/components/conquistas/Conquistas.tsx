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
    <section className="mt-5 rounded-2xl border border-current/20 bg-white/35 p-3.5 text-left" aria-label="Livros que contaram">
      <h3 className="text-[17px] font-bold">{semLivros ? "Como foi contabilizado" : "Livros que contaram"}</h3>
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
    </section>
  );
}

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
  const idx = Math.max(0, Object.keys(CATEGORIAS_SELOS).indexOf(c.categoria));
  const est = ESTILOS_CARTAO[idx % ESTILOS_CARTAO.length];
  const acab = c.ganhos ? NIVEL_ACABAMENTO[Math.min(c.ganhos, NIVEL_ACABAMENTO.length) - 1] : null;
  const molduraFolha = idx % 9 === 0 || idx % 9 === 8 ? "border-4 border-double border-b-0" : idx % 9 === 7 ? "border-2 border-dashed border-b-0" : "border border-b-0";
  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <button type="button" aria-label="Fechar" onClick={fechar} className="absolute inset-0 size-full bg-[#27272566]" />
      <section role="dialog" aria-modal aria-label={c.titulo} className={`absolute inset-x-0 bottom-0 mx-auto max-h-[88dvh] max-w-[480px] overflow-y-auto rounded-t-[28px] px-5 pb-[max(28px,env(safe-area-inset-bottom))] pt-14 text-center ${molduraFolha}`} style={{ background: est.fundo, color: est.cor, borderColor: est.cor + "55" }}>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[130px] overflow-hidden"><Enfeites i={idx} verso folha /></div>
        <p className="absolute inset-x-0 top-3.5 text-[11px] font-semibold uppercase tracking-[.16em]">{est.detalhe} · {c.categoria}</p>
        <div ref={selo} className="relative mx-auto grid size-[132px] place-items-center rounded-full" style={acab ? { boxShadow: `0 0 0 4px ${acab.cor}, 0 0 0 8px ${est.fundo}, 0 0 0 9.5px ${acab.cor}66` } : { border: "2px dashed currentColor", opacity: .6 }}>
          <SeloConquista id={c.desenho} nivel={c.ganhos} progresso={proprio ? c.progresso : undefined} tamanho={120} />
        </div>
        <p className="mt-4"><span className="inline-block rounded-full px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[.12em] text-white" style={{ background: acab ? acab.cor : "#00000055" }}>{acab ? `${acab.nome} · nível ${c.ganhos}` : "ainda bloqueado"}</span></p>
        <p className={`${est.fonte} mt-2 text-[26px] leading-tight`} style={{ fontSize: 26 }}>{c.titulo}</p>
        <p className="mt-1 text-[13px] opacity-70">{proprio ? `${c.ganhos} de ${c.niveis.length} níveis conquistados` : `${c.ganhos} ${c.ganhos === 1 ? "nível conquistado" : "níveis conquistados"}`}</p>
        {proprio && c.proxima ? (
          <div className="mt-4 rounded-2xl bg-white/40 p-4 text-left">
            <p className="text-[11px] font-bold uppercase tracking-[.12em]">próximo nível · {c.proxima.indice} de {c.niveis.length}</p>
            <p className="mt-1 text-[16px] font-semibold">{c.proxima.nome}</p>
            <p className="mt-1 text-sm opacity-75">{c.proxima.como}</p>
            {c.proxima.contagem && <><span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-current" style={{ width: `${c.proxima.alvo > 0 ? Math.min(100, Math.round(100 * c.proxima.valor / c.proxima.alvo)) : 0}%` }} /></span><p className="mt-1.5 text-xs opacity-75">{c.proxima.contagem} · {c.proxima.falta}</p></>}
          </div>
        ) : proprio ? <p className="mt-3 text-sm font-semibold">✓ todos os níveis concluídos</p> : null}
        {c.id === "tijolo" && (proprio || c.ganhos > 0) && (c.recordistas?.length ?? 0) > 0 ? (
          <section aria-label="Maior livro concluído" className="mt-4 rounded-2xl border border-current/20 bg-white/45 p-3.5 text-left">
            <h3 className="text-[15px] font-bold">{c.recordistas!.length > 1 ? "Maiores livros concluídos (empate)" : "Maior livro concluído"}</h3>
            <p className="mt-1 text-xs opacity-80">É esse tamanho que determina o progresso no Tijolão. Toque no livro para conferir a edição e as páginas.</p>
            <ul className="mt-2 divide-y divide-current/15">{c.recordistas!.map(l => <li key={l.id}><LivroContabilizado livro={l} fechar={fechar} recorde /></li>)}</ul>
          </section>
        ) : null}
        <p className="mt-5 text-left text-[11px] font-semibold uppercase tracking-[.14em] opacity-70">carimbos do cartão</p>
        <ul className="divide-y divide-current/15 text-left">
          {c.niveis.map((n, i) => (!proprio && !n.ganho) ? null : (
            <li key={n.id} className="flex items-start gap-3 py-3">
              <span aria-hidden className="mt-0.5 grid size-7 flex-none place-items-center rounded-full text-[12px]" style={n.ganho ? { background: NIVEL_ACABAMENTO[Math.min(i, NIVEL_ACABAMENTO.length - 1)].cor, color: "#fff" } : n.id === c.proxima?.id ? { border: "1.5px solid currentColor" } : { background: "#00000012", opacity: .7 }}>{n.ganho ? "✓" : i + 1}</span>
              <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{n.nome}</span><span className="block text-[12px] leading-snug opacity-70">{n.como}</span><span className="mt-1 block text-[11px] font-semibold">{n.ganho ? `nível ${i+1} · conquistado` : n.id === c.proxima?.id ? `nível ${i+1} · próximo` : `nível ${i+1} · pendente`}</span></span>
              {n.registradoEm && <span className="shrink-0 text-[11px] opacity-70">{new Date(n.registradoEm).toLocaleDateString("pt-BR")}</span>}
            </li>
          ))}
        </ul>
        <LivrosDoSelo key={c.id} c={c} proprio={proprio} fechar={fechar} />
        {proprio && c.ganhos ? <button type="button" disabled={enviando} onClick={compartilhar} className="mt-5 min-h-11 w-full rounded-full text-[15px] font-semibold text-white" style={{ background: est.cor }}>compartilhar</button> : null}
        <button type="button" onClick={fechar} className="mt-2 min-h-11 w-full rounded-full border border-current/30 text-[15px] font-semibold">fechar</button>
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
      <CartoesLiterarios itens={visiveis} abrir={setAberta} todos={visiveis} />
      {c ? <Detalhe c={c} proprio={proprio} fechar={() => setAberta(null)} /> : null}
    </div>
  );
}


// Cartões: cada carimbo corresponde a um nível real, sem alterar o registro.
const ARTES_CARTOES: Record<string, string> = {
  "Uma vida entre livros": "uma-vida-entre-livros",
  "Pequenos rituais": "pequenos-rituais",
  "Nas margens": "nas-margens",
  "Histórias de todas as formas": "historias-de-todas-as-formas",
  "Além das páginas": "alem-das-paginas",
  "Vozes que merecem ser ouvidas": "vozes-que-merecem-ser-ouvidas",
  "O mundo em páginas": "o-mundo-em-paginas",
  "Histórias compartilhadas": "historias-compartilhadas",
  "Entre segredos": "entre-segredos",
};

// Identidade visual de cada cartão: uma textura desenhada só para ele.
function texturaDoCartao(i: number, cor: string) {
  const c = encodeURIComponent(cor);
  const f: Record<number, [number, string]> = {
    0: [36, `<rect x='4' y='14' width='5' height='22' fill='${cor}'/><rect x='11' y='10' width='5' height='26' fill='${cor}'/><rect x='18' y='16' width='5' height='20' fill='${cor}'/><rect x='25' y='12' width='5' height='24' fill='${cor}'/>`],
    1: [34, `<path d='M10 22c0 6 10 6 10 0v-7H10z' fill='${cor}'/><path d='M14 11c0-3 3-3 3-6' stroke='${cor}' fill='none' stroke-width='1.4' stroke-linecap='round'/><circle cx='27' cy='27' r='1.6' fill='${cor}'/>`],
    2: [28, `<path d='M0 20h28' stroke='${cor}' stroke-width='1'/><path d='M0 6h28' stroke='${cor}' stroke-width='1' opacity='.5'/><path d='M6 0v28' stroke='#c44' stroke-width='.8' opacity='.5'/>`],
    3: [40, `<circle cx='8' cy='9' r='4' fill='${cor}'/><rect x='24' y='6' width='8' height='8' fill='${cor}' transform='rotate(18 28 10)'/><path d='M10 30l5-9 5 9z' fill='${cor}'/><circle cx='31' cy='31' r='2' fill='${cor}'/>`],
    4: [44, `<path d='M4 22q9-12 18 0t18 0' stroke='${cor}' fill='none' stroke-width='1.5' stroke-linecap='round'/><circle cx='22' cy='38' r='1.4' fill='${cor}'/>`],
    5: [38, `<g fill='${cor}'><circle cx='12' cy='10' r='3'/><circle cx='18' cy='13' r='3'/><circle cx='17' cy='19' r='3'/><circle cx='11' cy='19' r='3'/><circle cx='8' cy='14' r='3'/></g><circle cx='13' cy='15' r='2' fill='white'/><circle cx='31' cy='31' r='1.8' fill='${cor}'/>`],
    6: [44, `<ellipse cx='22' cy='22' rx='18' ry='7' fill='none' stroke='${cor}' stroke-width='1'/><ellipse cx='22' cy='22' rx='7' ry='18' fill='none' stroke='${cor}' stroke-width='1'/><circle cx='22' cy='22' r='1.6' fill='${cor}'/>`],
    7: [36, `<path d='M12 24c-7-5-8-10-4-12 2-1 4 0 4 2 0-2 2-3 4-2 4 2 3 7-4 12z' fill='${cor}'/><circle cx='30' cy='8' r='1.6' fill='${cor}'/>`],
    8: [42, `<path d='M21 8l2 5 5 .4-4 3.4 1.3 5L21 19l-4.3 2.8L18 16.8l-4-3.4 5-.4z' fill='${cor}'/><circle cx='6' cy='34' r='1.6' fill='${cor}'/><circle cx='37' cy='36' r='1.2' fill='${cor}'/>`],
  };
  const [t, corpo] = f[i % 9];
  void c;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${t}' height='${t}'>${corpo}</svg>`;
  return { backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, backgroundSize: `${t}px ${t}px` };
}
const NIVEL_ACABAMENTO = [
  { nome: "bronze", cor: "#C17F41" },
  { nome: "prata", cor: "#A7ADBA" },
  { nome: "ouro", cor: "#DDAE3C" },
  { nome: "rubi", cor: "#B3203F" },
];
const ESTILOS_CARTAO = [
  { fundo:"#f3e8da", cor:"#781c36", fonte:"font-revista", moldura:"rounded-2xl border", detalhe:"ex libris", recuo:"pl-6", centro:false },
  { fundo:"#f4c9cd", cor:"#781c36", fonte:"font-revista italic", moldura:"rounded-2xl border", detalhe:"diário de leitura", recuo:"", centro:false },
  { fundo:"#b9c4df", cor:"#283d65", fonte:"font-mono", moldura:"rounded-2xl border", detalhe:"notas de margem", recuo:"pl-8", centro:false },
  { fundo:"#f2dfaa", cor:"#781c36", fonte:"font-revista", moldura:"rounded-2xl border", detalhe:"edição especial", recuo:"", centro:true },
  { fundo:"#eac3a4", cor:"#713b30", fonte:"font-mono", moldura:"rounded-2xl border", detalhe:"bilhete de leitura", recuo:"", centro:false },
  { fundo:"#e9c6d8", cor:"#781c36", fonte:"font-revista", moldura:"rounded-2xl border", detalhe:"ficha da biblioteca", recuo:"", centro:false },
  { fundo:"#c2d1df", cor:"#29455b", fonte:"font-mono", moldura:"rounded-2xl border", detalhe:"passaporte literário", recuo:"", centro:false },
  { fundo:"#d0d8b8", cor:"#435332", fonte:"font-sans", moldura:"rounded-2xl border", detalhe:"carteirinha do clube", recuo:"", centro:false },
  { fundo:"#e2cce2", cor:"#59314f", fonte:"font-revista", moldura:"rounded-2xl border", detalhe:"arquivo reservado", recuo:"", centro:true },
];

function Cadeado() {
  return <svg aria-hidden viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" fillOpacity=".15"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>;
}

// Enfeites de papel: cada cartão é um objeto diferente. "borda" aparece nas duas faces; "miolo" só na frente.
function Enfeites({ i, verso, folha = false }: { i: number; verso: boolean; folha?: boolean }) {
  const A = (cls: string, style?: React.CSSProperties, children?: React.ReactNode) => <span aria-hidden className={`pointer-events-none absolute ${cls}`} style={style}>{children}</span>;
  const pag = "bg-[#f4f2ee]";
  switch (i % 9) {
    case 0: return <>
      {!folha && A("inset-[7px] border border-[#c9a0a0]")}
      {A("right-6 -top-1 h-[60px] w-5 bg-[#F5A5C6]", { clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" })}
      {A("left-4 top-4 text-lg text-[#c9a0a0]", undefined, "❦")}
      {!folha && A("bottom-4 right-4 rotate-180 text-lg text-[#c9a0a0]", undefined, "❦")}
      {!verso && A("left-8 bottom-9 text-xs italic opacity-80 font-revista", undefined, "pertence a quem lê")}
    </>;
    case 1: return <>
      {A("-top-1.5 left-7 h-[22px] w-[70px] -rotate-[4deg] bg-[#FBDB91] opacity-85")}
      {A("-top-1.5 right-8 h-[22px] w-[60px] rotate-[5deg] bg-[#99BFE4] opacity-80")}
      {!verso && <>
        {A("right-6 top-12 text-xl text-white", undefined, "♡")}
        {A("left-5 bottom-14 text-base text-white", undefined, "✦")}
        {A("left-16 bottom-8 text-xs text-white", undefined, "♡")}
        {A("left-5 top-[140px] -rotate-3 text-xs italic opacity-80 font-revista", undefined, <>querido diário,<br/>hoje li um pouquinho...</>)}
      </>}
    </>;
    case 2: return <>
      {A("inset-0", { backgroundImage: "repeating-linear-gradient(transparent 0 23px,rgba(255,255,255,.45) 23px 24px)" })}
      {A("bottom-0 left-[38px] top-0 border-l-[1.5px] border-[#d66]")}
      {[36, 150, 264].map(t => A(`left-2.5 size-3 rounded-full ${pag}`, { top: t }))}
      {A("-top-2 right-8 h-[50px] w-4 rounded-lg border-[2.5px] border-[#8a8f9c]")}
      {!verso && <>
        {A("left-[120px] top-[170px] size-[46px] rounded-full border-[3px] border-[#8b5a3c]/20")}
        {A("left-12 top-[158px] -rotate-[4deg] text-xs italic text-[#d66] font-revista", undefined, "← anotar aqui!")}
      </>}
    </>;
    case 3: return <>
      {!verso && A("left-1/2 top-[170px] size-[400px] -translate-x-1/2 rounded-full", { background: "repeating-conic-gradient(rgba(255,255,255,.4) 0 8deg,transparent 8deg 16deg)" })}
      {!verso && A("left-4 bottom-16 size-14 rounded-full bg-[#DDAE3C] text-[11px] text-white grid place-items-center text-center leading-tight tracking-wider", { boxShadow: "0 0 0 3px #f2dfaa,0 0 0 4px #DDAE3C" }, <>EDIÇÃO<br/>ÚNICA</>)}
    </>;
    case 4: return <>
      {A(`-left-3.5 top-1/2 -mt-3.5 size-7 rounded-full ${pag}`)}
      {A(`-right-3.5 top-1/2 -mt-3.5 size-7 rounded-full ${pag}`)}
      {!verso && <>
        {A("left-4 right-4 top-10 border-t-2 border-dashed border-current/30")}
        {A("right-4 top-4 font-mono text-[11px] font-bold", undefined, "ADMIT ONE")}
        {A("bottom-4 left-4 h-[26px] w-[90px]", { background: "repeating-linear-gradient(90deg,currentColor 0 2px,transparent 2px 4px,currentColor 4px 7px,transparent 7px 9px)" })}
      </>}
    </>;
    case 5: return <>
      {A("left-1/2 top-2 -ml-[7px] size-3.5 rounded-full bg-[#f4f2ee]")}
      {A("inset-x-0 top-10 border-t-2 border-[#b4457a]/50")}
      {!verso && <>
        {A("inset-x-0 bottom-0 top-10", { backgroundImage: "repeating-linear-gradient(transparent 0 27px,rgba(255,255,255,.55) 27px 28px)" })}
        {A("left-4 bottom-12 font-mono text-[11px] leading-[2.2]", undefined, <>DEVOLVER ATÉ<br/>__ / __ / __</>)}
        {A("left-4 bottom-4 text-lg text-[#b4457a]", undefined, "✿ ❀ ✿")}
      </>}
    </>;
    case 6: return <>
      {A("inset-x-0 top-10 border-t-[1.5px] border-dashed border-current/50")}
      {!verso && A("left-4 bottom-[52px] grid size-11 -rotate-[14deg] place-items-center rounded-full border-2 border-current/50 text-center font-mono text-[7px]", undefined, <>LISBOA<br/>ENTRADA</>)}
      {!verso && A("left-[68px] bottom-16 grid h-[34px] w-[50px] rotate-[8deg] place-items-center border-2 border-[#b4457a]/60 font-mono text-[7px] text-[#b4457a]", undefined, "TÓQUIO")}
      {A("inset-x-3 bottom-2.5 overflow-hidden whitespace-nowrap font-mono text-[11px] tracking-[.12em] opacity-55", undefined, "P<BRA<LEITORA<<<<<<<<<<<<<<<<<<<<<<")}
    </>;
    case 7: return <>
      {!verso && A("right-[18px] top-[18px] grid size-9 rotate-[10deg] place-items-center rounded-full bg-[#F5A5C6] text-base text-white", undefined, "♡")}
      {!verso && <>
        {A("left-4 bottom-[88px] w-[110px] border-t-[1.5px] border-current/50")}
        {A("left-4 bottom-[76px] font-mono text-[11px] tracking-[.14em]", undefined, "NOME DO LEITOR")}
        {A("left-4 bottom-[56px] w-[110px] border-t-[1.5px] border-current/50")}
        {A("left-4 bottom-[44px] font-mono text-[11px] tracking-[.14em]", undefined, "MEMBRO DESDE")}
        {A("left-4 bottom-3 text-sm tracking-[6px] opacity-70", undefined, "✦ ✦ ✦")}
      </>}
    </>;
    default: return <>
      {A("-left-2.5 top-10 h-[18px] w-[70px] -rotate-[35deg] bg-[#FBDB91] opacity-80")}
      {A("-right-2.5 top-10 h-[18px] w-[70px] rotate-[35deg] bg-[#FBDB91] opacity-80")}
      {A("bottom-5 right-6 grid size-10 place-items-center rounded-full bg-[#b3204f] text-white", { boxShadow: "inset 0 0 0 3px #d9667f" }, "✦")}
      {!verso && A("left-3 top-[176px] -rotate-[14deg] border-2 border-[#b3204f] px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-[.14em] text-[#b3204f]", undefined, "CONFIDENCIAL")}
    </>;
  }
}

function TopoColecao({ grupos, itens, abrir }: { grupos: ReturnType<typeof agruparSeries>; itens: Serie[]; abrir: (id: string) => void }) {
  const total = itens.reduce((t, c) => t + c.niveis.length, 0);
  const ganhos = itens.reduce((t, c) => t + c.ganhos, 0);
  const mes = new Date().toISOString().slice(0, 7);
  const recentes = itens.flatMap(c => c.niveis.filter(n => n.ganho && n.registradoEm).map(n => ({ c, n, t: n.registradoEm as string }))).sort((x, y) => y.t.localeCompare(x.t));
  const noMes = recentes.filter(r => r.t.startsWith(mes)).length;
  const ultimos = recentes.filter((r, k, l) => l.findIndex(o => o.c.id === r.c.id) === k).slice(0, 4);
  const completos = grupos.filter(g => g.itens.length && g.itens.every(c => c.niveis.every(n => n.ganho))).length;
  const quase = itens.filter(c => c.proxima && c.proxima.alvo > 0).sort((x, y) => (y.proxima!.valor / y.proxima!.alvo) - (x.proxima!.valor / x.proxima!.alvo))[0];
  return <header className="mx-auto w-full max-w-[480px] space-y-3 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:mx-0 lg:max-w-none">
    <h2 className="px-1 font-revista text-[30px] leading-none text-ameixa" style={{ fontSize: 30 }}>minha <em className="font-normal text-bordo">coleção</em></h2>
    <div className="relative overflow-hidden rounded-[24px] bg-bordo p-5 text-creme">
      <p className="text-[11px] font-semibold uppercase tracking-[.16em] opacity-80">você já guardou</p>
      <p className="mt-1 font-revista leading-none" style={{ fontSize: 54 }}>{ganhos}<span className="ml-1.5 text-[18px] opacity-70">/ {total} selos</span></p>
      <span aria-hidden className="mt-2 block h-1.5 w-[52%] overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-[#FBDB91]" style={{ width: `${total ? Math.max(ganhos ? 4 : 0, Math.round(100 * ganhos / total)) : 0}%` }}/></span>
      <p className="mt-3 text-[11px] opacity-85">{noMes ? `${noMes} ${noMes === 1 ? "novo" : "novos"} este mês · ` : ""}{grupos.length} cartões · {completos} {completos === 1 ? "completo" : "completos"}</p>
      <img src="/conquistas/catalogo-de-selos.webp" alt="" width={720} height={480} className="pointer-events-none absolute -bottom-2 -right-3 h-auto w-[44%] max-w-[190px]" decoding="async"/>
    </div>
    {(quase || ultimos.length > 0) && <div className="divide-y divide-linha rounded-[20px] bg-creme-quente px-4 text-ameixa">
      {quase && <button type="button" onClick={() => abrir(quase.id)} className="flex w-full items-center gap-3 py-3.5 text-left">
        <span className="grid size-[60px] flex-none place-items-center"><SeloConquista id={quase.desenho} nivel={quase.ganhos} progresso={quase.progresso} tamanho={56}/></span>
        <span className="min-w-0 flex-1"><span className="block text-[11px] font-bold uppercase tracking-[.14em] text-bordo">quase lá</span><span className="block truncate text-[15px] font-semibold">{quase.proxima!.nome}</span><span className="block text-[12px] text-cinza">{quase.proxima!.falta || quase.proxima!.como}</span><Barra valor={quase.proxima!.valor} alvo={quase.proxima!.alvo}/>{quase.id === "tijolo" && quase.recordistas?.[0] ? <span className="mt-1 block truncate text-xs text-cinza">{tituloLimpo(quase.recordistas[0].titulo)} · {quase.recordistas[0].paginas?.toLocaleString("pt-BR")} p.</span> : null}</span>
      </button>}
      {ultimos.length > 0 && <div className="py-3.5"><p className="text-[11px] font-bold uppercase tracking-[.14em] text-bordo">últimas conquistas</p><div className="mt-2.5 grid grid-cols-4 gap-2">{ultimos.map(({ c }) => <button key={c.id} type="button" onClick={() => abrir(c.id)} className="flex min-w-0 flex-col items-center gap-1"><SeloConquista id={c.desenho} nivel={c.ganhos} tamanho={54}/><span className="line-clamp-2 w-full text-center text-[11px] leading-tight text-cinza">{c.titulo}</span></button>)}</div></div>}
    </div>}

  </header>;
}

function CartoesLiterarios({ itens, abrir, todos }: { itens: Serie[]; abrir: (id: string) => void; todos: Serie[] }) {
  const [virados, setVirados] = useState<string[]>([]);
  const [ativo, setAtivo] = useState(0);
  const trilho = useRef<HTMLDivElement>(null);
  const grupos = agruparSeries(itens);
  function ir(indice: number) {
    const el = trilho.current;
    if (!el) return;
    const destino = Math.max(0, Math.min(grupos.length-1, indice));
    el.scrollTo({left:destino*el.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  }
  const [novos, setNovos] = useState<string[]>([]);
  const [aviso, setAviso] = useState("");
  const email = usePerfil(s => s.email);
  const anteriores = useRef<{ email: string | null; ids: Set<string> } | null>(null);
  const ids = todos.flatMap(c => c.niveis.filter(n => n.ganho).map(n => n.id)).sort().join("|");
  useEffect(() => {
    const atuais = new Set(ids.split("|").filter(Boolean));
    const antes = anteriores.current;
    anteriores.current = { email, ids: atuais };
    if (!antes || antes.email !== email) return;
    const chegaram = [...atuais].filter(id => !antes.ids.has(id));
    if (chegaram.length) setNovos(chegaram);
  }, [ids, email]);
  useEffect(() => {
    if (!novos.length) return;
    const t = setTimeout(() => setNovos([]), 1100);
    return () => clearTimeout(t);
  }, [novos]);
  async function compartilhar(titulo: string, fundo: string, cor: string, marcas: { ganho: boolean; svg?: SVGSVGElement }[], indice: number) {
    try {
      await document.fonts?.ready;
      const cv = document.createElement("canvas");
      cv.width = 1080;
      cv.height = Math.max(740, 700 + Math.ceil(marcas.length / 10) * 84);
      const ctx = cv.getContext("2d");
      if (!ctx) throw new Error("canvas");
      ctx.fillStyle = fundo; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = cor;
      ctx.font = "600 28px " + familia("font-sans", "sans-serif");
      ctx.fillText("THE BOOKSIDE", 65, 80);
      ctx.font = "54px " + familia("font-revista", "Georgia");
      ctx.fillText(titulo, 65, 175, 950);
      const arte = ARTES_CARTOES[titulo];
      if (arte) {
        const im = await carregar(`/conquistas/${arte}.png`);
        const escala = Math.min(360/im.width, 230/im.height);
        ctx.drawImage(im, (1080-im.width*escala)/2, 205, im.width*escala, im.height*escala);
      }
      for (const [j, marca] of marcas.entries()) {
        const ganho = marca.ganho;
        const x = 100 + j % 10 * 96, y = 490 + Math.floor(j / 10) * 84;
        ctx.beginPath();
        if (indice % 3 === 2) ctx.rect(x-29,y-29,58,58);
        else ctx.arc(x,y,29,0,Math.PI*2);
        ctx.strokeStyle = cor; ctx.lineWidth = 3; ctx.stroke();
        if (ganho && marca.svg) {
          const copia = marca.svg.cloneNode(true) as SVGSVGElement;
          copia.setAttribute("xmlns", "http://www.w3.org/2000/svg");
          copia.setAttribute("width", "76"); copia.setAttribute("height", "76");
          const imagem = await carregar("data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(copia)));
          ctx.fillStyle = fundo; ctx.fillRect(x-39,y-39,78,78);
          ctx.drawImage(imagem,x-38,y-38,76,76);
        }
      }
      ctx.fillStyle = cor; ctx.font = "32px " + familia("font-sans", "sans-serif");
      ctx.fillText(marcas.filter(m => m.ganho).length + " de " + marcas.length + " selos",65,cv.height-80);
      const blob = await new Promise<Blob>((ok, erro) => cv.toBlob(b => b ? ok(b) : erro(new Error("imagem")), "image/png"));
      const arquivo = new File([blob], "bookside-cartao-" + (indice+1) + ".png", {type:"image/png"});
      if (navigator.canShare?.({files:[arquivo]})) {
        try { await navigator.share({files:[arquivo],title:titulo}); return; } catch(e) { if ((e as Error).name === "AbortError") return; }
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href=url; link.download=arquivo.name; link.click();
      setTimeout(()=>URL.revokeObjectURL(url),2000);
    } catch { setAviso("Não foi possível preparar o cartão. Tente novamente."); }
  }
  const estilos = ESTILOS_CARTAO;
  return <section className="space-y-3 lg:grid lg:grid-cols-[minmax(0,1fr)_480px] lg:items-start lg:gap-x-10 lg:gap-y-3 lg:space-y-0">
    <TopoColecao grupos={grupos} itens={itens} abrir={abrir}/>
    <div ref={trilho} onScroll={()=>{const el=trilho.current;if(el?.clientWidth)setAtivo(Math.round(el.scrollLeft/el.clientWidth));}} className="mx-auto flex w-full max-w-[480px] lg:col-start-2 lg:row-start-1 lg:mx-0 snap-x snap-mandatory items-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Cartões literários">
      {grupos.map(g => {
        const i = Math.max(0, Object.keys(CATEGORIAS_SELOS).indexOf(g.categoria));
        const estilo = estilos[i % estilos.length];
        const { fundo: background, cor: color } = estilo;
        const marcas = g.itens.flatMap(c => c.niveis.map(n => ({ c, n })));
        const ganhos = marcas.filter(m => m.n.ganho).length;
        const verso = virados.includes(g.categoria);
        const completo = marcas.length > 0 && ganhos === marcas.length;
        return <article key={g.categoria} className="relative w-full min-w-0 shrink-0 snap-start px-1" style={{perspective:1400}}>
          <div className="grid aspect-square w-full grid-cols-1 grid-rows-1" style={{transformStyle:"preserve-3d"}}>
            <div inert={verso} className={`relative col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col overflow-hidden p-4 sm:p-5 motion-safe:transition-[transform,opacity] motion-safe:duration-500 ${estilo.moldura} ${completo?"ring-2 ring-inset ring-[#b18a36]":""}`} style={{background,color,borderColor:color+"55",backfaceVisibility:"hidden",transform:verso?"rotateY(180deg)":"rotateY(0deg)",opacity:verso?0:1}}>
              <Enfeites i={i} verso={false}/>
              <div className={`relative min-h-0 flex-1 ${estilo.recuo}`}>
                <p className={`relative text-[11px] font-semibold uppercase tracking-[.18em] ${estilo.centro?"text-center":""}`}>{estilo.detalhe} · {String(i+1).padStart(2,"0")}</p>
                <h3 className={`${estilo.fonte} relative mt-3 font-semibold tracking-tight ${estilo.centro?"mx-auto max-w-[85%] text-center":"max-w-[66%]"}`} style={{fontSize:estilo.fonte.includes("revista")?"clamp(32px,8.5vw,40px)":"clamp(26px,6.8vw,34px)",lineHeight:1.02}}>{g.categoria}</h3>
                <p className={`relative mt-2 text-[11px] uppercase tracking-widest opacity-80 ${estilo.centro?"text-center":"max-w-[50%]"}`}>{g.titulo}</p>
                {ARTES_CARTOES[g.categoria] && <img src={`/conquistas/${ARTES_CARTOES[g.categoria]}.png`} alt="" className={`absolute bottom-0 aspect-square w-[52%] max-w-[168px] object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,.12)] ${estilo.centro?"left-1/2 -translate-x-1/2":"-right-1"}`} loading="lazy"/>}
              </div>
              <p className="relative pl-1 text-[11px] opacity-80">toque para virar →</p>
              <button type="button" aria-label={"Virar cartão "+g.categoria} className="absolute inset-0 rounded-[inherit] focus-visible:outline focus-visible:outline-2" onClick={()=>setVirados(v=>[...v,g.categoria])}/>
            </div>
            <div inert={!verso} className={`relative col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col overflow-hidden p-4 sm:p-5 motion-safe:transition-[transform,opacity] motion-safe:duration-500 ${estilo.moldura}`} style={{background,color,borderColor:color+"55",backfaceVisibility:"hidden",transform:verso?"rotateY(0deg)":"rotateY(-180deg)",opacity:verso?1:0}}>
              <button type="button" aria-label={"Voltar à frente de "+g.categoria} onClick={()=>setVirados(v=>v.filter(k=>k!==g.categoria))} className="absolute right-2 top-2 z-10 grid size-10 place-items-center rounded-full text-lg">↻</button>
              <Enfeites i={i} verso/>
              <h4 className={`${estilo.fonte} relative shrink-0 pr-9 text-lg font-semibold leading-tight ${estilo.recuo} ${estilo.centro?"pt-8 text-center":""}`}>{g.categoria}</h4>
              <p className={`relative mt-1 shrink-0 text-[11px] uppercase tracking-widest ${estilo.recuo} ${estilo.centro?"text-center":""}`}>{ganhos} de {marcas.length} níveis conquistados</p>
              <div className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-y-contain pr-1"><div className="grid grid-cols-2 content-start gap-2 sm:grid-cols-3">
                {g.itens.map(c=>{
                  const acab = c.ganhos ? NIVEL_ACABAMENTO[Math.min(c.ganhos,NIVEL_ACABAMENTO.length)-1] : null;
                  return <button key={c.id} type="button" onClick={()=>abrir(c.id)} className="relative flex aspect-square min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-xl bg-white/30 p-1.5 text-center">
                    <span className={`relative grid size-[46px] shrink-0 place-items-center rounded-full ${c.niveis.some(n=>novos.includes(n.id))?"motion-safe:animate-[selo-chega_.6s_cubic-bezier(.2,1.4,.4,1)]":""}`} style={acab?{boxShadow:`0 0 0 3px ${acab.cor}, 0 0 0 5px ${background}, 0 0 0 6.5px ${acab.cor}66`}:{border:"2px dashed currentColor",opacity:.45}}>
                      <SeloConquista id={c.desenho} nivel={c.ganhos} tamanho={40}/>
                      {!c.ganhos && <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-white/90"><Cadeado/></span>}
                    </span>
                    <span className="line-clamp-2 mt-0.5 text-[11px] font-semibold leading-tight">{c.titulo}</span>
                    <span className="text-[11px] uppercase tracking-wider opacity-70">{acab?acab.nome:"bloqueado"}</span>
                    <span aria-label={c.ganhos+" de "+c.niveis.length+" níveis"} className="flex gap-1">{c.niveis.map((n,k)=><span key={k} className="size-1.5 rounded-full" style={{background:n.ganho?(NIVEL_ACABAMENTO[Math.min(k,NIVEL_ACABAMENTO.length-1)].cor):"currentColor",opacity:n.ganho?1:.2}}/>)}</span>
                  </button>;
                })}
              </div></div>
              <div aria-hidden="true" className="pointer-events-none absolute h-0 w-0 overflow-hidden">{g.itens.map(c=>c.ganhos>0?<span key={c.id} data-selo-exportacao={c.id}><SeloConquista id={c.desenho} nivel={c.ganhos} tamanho={76}/></span>:null)}</div>
              <button type="button" className="mt-2 min-h-9 shrink-0 self-start text-[11px] underline underline-offset-4" onClick={e=>{const artigo=e.currentTarget.closest("article");const desenhos=Array.from(artigo?.querySelectorAll<HTMLElement>("[data-selo-exportacao]")??[]);void compartilhar(g.categoria,background,color,g.itens.map(c=>({ganho:c.ganhos>0,svg:desenhos.find(d=>d.dataset.seloExportacao===c.id)?.querySelector("svg")??undefined})),i);}}>compartilhar cartão</button>
            </div>
          </div>
        </article>;
      })}
    </div>
    {grupos.length>1 && <div className="mx-auto flex max-w-[480px] items-center justify-between px-2 lg:col-start-2 lg:row-start-2 lg:mx-0 lg:w-full"><button type="button" aria-label="Cartão anterior" disabled={ativo<=0} onClick={()=>ir(ativo-1)} className="grid size-11 place-items-center rounded-full border border-linha text-xl disabled:opacity-30">‹</button><div className="flex flex-col items-center gap-2"><span className="font-mono text-xs tabular-nums">{String(Math.min(ativo+1,grupos.length)).padStart(2,"0")} / {String(grupos.length).padStart(2,"0")}</span><div className="flex gap-1">{grupos.map((g,j)=><button key={g.categoria} type="button" aria-label={g.categoria} aria-current={ativo===j?"true":undefined} onClick={()=>ir(j)} className="grid size-5 place-items-center"><span className={`size-1.5 rounded-full bg-current ${ativo===j?"opacity-100":"opacity-25"}`}/></button>)}</div></div><button type="button" aria-label="Próximo cartão" disabled={ativo>=grupos.length-1} onClick={()=>ir(ativo+1)} className="grid size-11 place-items-center rounded-full border border-linha text-xl disabled:opacity-30">›</button></div>}
  {aviso && <p role="status" className="text-xs text-bordo lg:col-start-2">{aviso}</p>}
  </section>;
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

