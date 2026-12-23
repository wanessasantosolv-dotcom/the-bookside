"use client";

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
import { Figurinha, imagemDoMural, Mural } from "@/components/conquistas/Mural";
import muralCss from "@/components/conquistas/mural.module.css";
import { SeloConquista } from "@/components/conquistas/SeloConquista";
import { metasComemoradas, useCelebracao } from "@/lib/celebrar";
import { agruparSeries, atualizarRegistro, calcularSelosLiterarios, montarSeries, SERIES_NO_PERFIL_ALHEIO, type SeloGuardado, type Serie, type TrilhaId, type LivroDoSelo } from "@/lib/conquistas";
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
      {fontes.length > 12 && <input type="search" value={busca} onChange={e => {setBusca(e.target.value);setLimite(12);}} placeholder="buscar título, autor ou páginas" aria-label="Buscar livros considerados" className="mt-3 h-11 w-full rounded-xl border border-current/20 bg-papel px-3 text-base placeholder:opacity-70" />}
      {filtrados.length ? <ul className="mt-2 divide-y divide-current/15">{filtrados.slice(0,limite).map(l => <li key={l.id}><LivroContabilizado livro={l} fechar={fechar} /></li>)}</ul> : <p className="mt-3 rounded-xl bg-papel p-3 text-[13px] leading-relaxed">{busca ? "Nenhum livro encontrado." : semLivros ? "Este selo é conquistado por ações no app, não por livros específicos." : c.id === "tijolo" ? `Nenhum livro concluído com ${nivel.alvo.toLocaleString("pt-BR")} páginas ou mais neste nível.` : nivel.valor > 0 ? "O progresso está registrado, mas a lista dos livros deste nível ainda não está disponível." : "Nenhum livro atende à regra deste nível ainda."}</p>}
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
    const svg = selo.current?.querySelector<SVGSVGElement>("svg:last-of-type");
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
  const prox = proprio ? c.proxima : undefined;
  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <button type="button" aria-label="Fechar" onClick={fechar} className="absolute inset-0 size-full bg-[#27272566]" />
      <section role="dialog" aria-modal aria-label={c.titulo} className="absolute inset-x-0 bottom-0 mx-auto max-h-[90dvh] max-w-[480px] overflow-y-auto rounded-t-[28px] px-4 pt-4 pb-[max(20px,env(safe-area-inset-bottom))] bg-creme-quente text-left text-ameixa">
        <div className="flex items-center justify-between pb-2 pl-1">
          <p className="text-[12px] font-semibold opacity-75">{c.categoria}</p>
          <button type="button" aria-label="fechar" onClick={fechar} className="-my-1 -mr-1 grid size-11 place-items-center text-[22px] leading-none">×</button>
        </div>
        <div className={`${muralCss.papel} flex flex-col items-center rounded-[22px] px-4 pt-5 pb-4 text-center`}>
          <div ref={selo} className="-rotate-[5deg]">{c.ganhos ? <Figurinha c={c} tamanho={128} /> : <SeloConquista id={c.desenho} nivel={0} progresso={proprio ? c.progresso : undefined} tamanho={118} />}</div>
          <h2 className="mt-3 font-revista leading-tight text-ameixa" style={{ fontSize: 26 }}>{c.titulo}</h2>
          <p className="mt-0.5 text-[13px] text-cinza">{proprio ? `${c.ganhos} de ${c.niveis.length} ${c.niveis.length === 1 ? "selo" : "selos"}` : `${c.ganhos} ${c.ganhos === 1 ? "selo" : "selos"}`}</p>
        </div>
        {prox ? (
          <div className="mt-4 px-1">
            <p className="font-revista leading-tight" style={{ fontSize: 24 }}>{prox.falta || prox.como}</p>
            <p className="mt-1 text-[13px] opacity-80">para ganhar <b>{prox.nome}</b></p>
            {prox.contagem && prox.alvo > 1 ? <>
              <span aria-hidden className="mt-3 block h-2 overflow-hidden rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${Math.min(100, Math.round(100 * prox.valor / prox.alvo))}%` }} /></span>
              <p className="mt-1.5 text-[12px] opacity-80">{prox.contagem}</p>
            </> : null}
          </div>
        ) : proprio ? <p className="mt-4 px-1 font-revista" style={{ fontSize: 24 }}>coleção completa ✦</p> : null}
        {c.id === "tijolo" && (proprio || c.ganhos > 0) && (c.recordistas?.length ?? 0) > 0 ? (
          <section aria-label="Maior livro concluído" className="mt-4 rounded-2xl border border-linha bg-transparent p-3.5 text-left">
            <h3 className="text-[15px] font-bold">{c.recordistas!.length > 1 ? "Maiores livros concluídos (empate)" : "Maior livro concluído"}</h3>
            <p className="mt-1 text-xs opacity-80">É esse tamanho que determina o progresso no Tijolão. Toque no livro para conferir a edição e as páginas.</p>
            <ul className="mt-2 divide-y divide-current/15">{c.recordistas!.map(l => <li key={l.id}><LivroContabilizado livro={l} fechar={fechar} recorde /></li>)}</ul>
          </section>
        ) : null}
        <ul className="mt-4 divide-y divide-dashed divide-current/25 px-1">
          {c.niveis.map((n, i) => (!proprio && !n.ganho) ? null : (
            <li key={n.id} className="flex min-h-14 items-center gap-3 py-2.5">
              {n.ganho ? <Figurinha c={c} nivel={i + 1} tamanho={42} className="flex-none" /> : <SeloConquista id={c.desenho} nivel={0} tamanho={42} />}
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] leading-tight font-semibold">{n.nome}</span>
                <span className="mt-0.5 block text-[12px] leading-snug opacity-75">{n.como}</span>
              </span>
              {n.ganho ? (n.registradoEm ? <span className="flex-none text-[12px] opacity-75">{dataCurta(n.registradoEm)}</span> : null)
                : n.id === prox?.id ? <span className="flex-none rounded-full bg-bordo px-2.5 py-1 text-[11px] font-semibold text-creme">próximo</span> : null}
            </li>
          ))}
        </ul>
        <LivrosDoSelo key={c.id} c={c} proprio={proprio} fechar={fechar} />
        {proprio && c.ganhos ? <button type="button" disabled={enviando} onClick={compartilhar} className="mt-4 min-h-12 w-full rounded-full bg-bordo text-[14px] font-semibold text-creme disabled:opacity-60">compartilhar conquista</button> : null}
      </section>
    </div>,
    document.body,
  );
}

// ───────── a coleção (aba do perfil e /conquistas) ─────────

/** os selos de quem é o perfil: no seu, com o que falta; no de outra pessoa, só os já ganhos */
export function AbaConquistas({ livros, meta, proprio, nome }: { livros: LivroSalvo[]; meta: number | null; proprio: boolean; nome?: string }) {
  const email = usePerfil((s) => s.email);
  useEffect(() => { if (proprio && email) void consultarSocial(email); }, [proprio, email]);
  const lista = useColecao(proprio, livros, meta);
  const [aberta, setAberta] = useState<string | null>(null);
  const ganhas = lista.filter(c => c.ganhos);
  const visiveis = proprio ? lista.filter(c => !c.segredo || c.ganhos > 0) : ganhas;
  const meus = lista.reduce((n, c) => n + c.ganhos, 0);
  const c = visiveis.find(x => x.id === aberta);
  if (!proprio && !ganhas.length) return <p className="text-[15px] text-[var(--suave)]">{nome ?? "este leitor"} ainda não tem conquistas à mostra.</p>;
  if (!proprio) return (
    <div className="space-y-3 text-ameixa">
      <p className="text-[13px] text-cinza">{meus} {meus === 1 ? "selo" : "selos"} no mural de {nome ?? "leitura"}</p>
      <Mural grupos={agruparSeries(ganhas)} abrir={setAberta} proprio={false} dono={null} />
      {c ? <Detalhe c={c} proprio={false} fechar={() => setAberta(null)} /> : null}
    </div>
  );
  return (
    <div className="space-y-4 text-ameixa">
      <ColecaoMural itens={visiveis} abrir={setAberta} />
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

async function enviarImagem(blob: Blob, nome: string) {
  const arquivo = new File([blob], nome, { type: "image/png" });
  if (navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function ColecaoMural({ itens, abrir }: { itens: Serie[]; abrir: (id: string) => void }) {
  const dono = usePerfil((s) => s.email);
  const guardados = useRef<HTMLDivElement>(null);
  const [preparando, setPreparando] = useState(false);
  const [aviso, setAviso] = useState("");
  const grupos = agruparSeries(itens);
  const total = itens.reduce((n, c) => n + c.niveis.length, 0);
  const ganhos = itens.reduce((n, c) => n + c.ganhos, 0);
  const perto = maisPerto(itens);
  const mes = new Date().toISOString().slice(0, 7);
  const noMes = itens.reduce((n, c) => n + c.niveis.filter((v) => v.ganho && v.registradoEm?.startsWith(mes)).length, 0);
  async function compartilhar() {
    setAviso("");
    setPreparando(true);
    try {
      const desenhos = new Map([...(guardados.current?.querySelectorAll<HTMLElement>("[data-selo]") ?? [])].flatMap((e) => {
        const svg = e.querySelector("svg");
        return svg ? [[e.dataset.selo!, svg] as const] : [];
      }));
      await enviarImagem(await imagemDoMural(grupos, desenhos, familia("font-revista", "Georgia, serif")), "bookside-mural.png");
    } catch { setAviso("Não foi possível preparar o mural. Tente novamente."); }
    setPreparando(false);
  }
  return (
    <section>
      <h2 className="font-revista leading-none text-ameixa" style={{ fontSize: 30 }}>meu <em className="font-normal text-bordo">mural</em></h2>
      <div className="mt-3 overflow-hidden rounded-[22px] border border-linha bg-creme-quente">
        <div className="bg-[#711427] px-5 py-4 text-[#F8F4EE]">
          <p className="font-revista leading-none tabular-nums" style={{ fontSize: 46 }}>{ganhos}<span className="ml-1.5 text-[16px] opacity-75">de {total} selos</span></p>
          <span aria-hidden className="mt-3 block h-1.5 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-[#FBDB91]" style={{ width: `${total ? (100 * ganhos) / total : 0}%` }} /></span>
          {noMes ? <p className="mt-2 text-[12px] opacity-85">{noMes} {noMes === 1 ? "novo" : "novos"} este mês</p> : null}
        </div>
        {perto ? (
          <button type="button" onClick={() => abrir(perto.id)} className="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left">
            <SeloConquista id={perto.desenho} nivel={0} progresso={perto.proxima!.valor / perto.proxima!.alvo} tamanho={46} />
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold text-bordo">próximo selo · {perto.titulo}</span>
              <span className="block text-[14px] leading-snug text-ameixa">{perto.proxima!.falta}</span>
            </span>
            <span aria-hidden className="text-bordo">›</span>
          </button>
        ) : null}
      </div>
      <p className="mt-4 mb-2 text-[13px] text-cinza">as figurinhas se colam sozinhas conforme você lê. toque numa para ver.</p>
      <Mural grupos={grupos} abrir={abrir} proprio dono={dono} />
      {ganhos ? <button type="button" disabled={preparando} onClick={() => void compartilhar()} className="mt-4 min-h-12 w-full rounded-full border border-bordo text-[14px] font-semibold text-bordo disabled:opacity-60">{preparando ? "preparando…" : "compartilhar meu mural"}</button> : null}
      {aviso ? <p role="status" className="mt-2 text-xs text-bordo">{aviso}</p> : null}
      {/* os selos ganhos, fora da vista, só para virar imagem */}
      <div ref={guardados} hidden>{itens.filter((c) => c.ganhos).map((c) => <span key={c.id} data-selo={c.id}><SeloConquista id={c.desenho} nivel={c.ganhos} /></span>)}</div>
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

