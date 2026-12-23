"use client";

import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useImportacao } from "@/lib/importacao";
import { createPortal } from "react-dom";
import { create } from "zustand";
import { useFocoFesta } from "@/components/Celebracao";
import { Figurinha } from "@/components/conquistas/Figurinha";
import { imagemDoMural, imagemDosSelos, Mural } from "@/components/conquistas/Mural";
import css from "@/components/conquistas/mural.module.css";
import { metasComemoradas, useCelebracao } from "@/lib/celebrar";
import { agruparSeries, atualizarRegistro, calcularSelosLiterarios, montarSeries, SERIES_NO_PERFIL_ALHEIO, type SeloGuardado, type Serie, type LivroDoSelo } from "@/lib/conquistas";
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

/** conquistas por ações no app, não por livros */
const SEM_LIVROS = new Set(["estantes", "estante-publica", "meu-bookside", "primeiro-clube", "criar-clube", "iniciar-coread"]);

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
  const semLivros = SEM_LIVROS.has(c.id);
  return (
    <section aria-label={semLivros ? "Como foi contabilizado" : "Livros que contaram"} className="text-left">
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
    </section>
  );
}

/** a cartinha de uma conquista: o desenho, onde a pessoa está e o que falta */
function Detalhe({ c, fechar, proprio }: { c: Serie; fechar: () => void; proprio: boolean }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [livros, setLivros] = useState(false);
  useFocoFesta(true, fechar, caixa);
  async function compartilhar() {
    const svg = caixa.current?.querySelector<SVGSVGElement>("svg[viewBox='0 0 100 100']");
    if (!svg || enviando) return;
    setEnviando(true);
    try {
      await enviarImagem(await imagemDosSelos([svg], c.nome, c.niveis[c.ganhos - 1] ? `por ${c.niveis[c.ganhos - 1].como}` : c.titulo, familia("font-revista", "Georgia, serif"), familia("font-sans", "system-ui, sans-serif")), "bookside-conquista.png");
    } catch {
      /* não deu para montar a imagem: a cartinha continua aberta */
    }
    setEnviando(false);
  }
  const prox = proprio ? c.proxima : undefined;
  const total = c.niveis.length;
  return createPortal(
    <div className="fixed inset-0 z-[80] grid place-items-center bg-[#2B1420]/55 px-6 py-[max(24px,env(safe-area-inset-top))]" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <section ref={caixa} role="dialog" aria-modal="true" aria-label={c.titulo} className={`${css.carta} relative max-h-full w-full max-w-[340px] overflow-y-auto overscroll-contain rounded-[30px] bg-creme-quente p-3 text-ameixa shadow-[0_24px_50px_-14px_rgba(0,0,0,.5)]`}>
        <button type="button" aria-label="fechar" onClick={fechar} className="absolute top-4 right-4 z-10 grid size-10 place-items-center rounded-full bg-white/70 text-[20px] leading-none text-[#38252C]">×</button>
        {livros ? null : <Figurinha id={c.id} vaga={!c.ganhos} className="w-full rounded-[22px]" />}
        <div className="px-2 pt-4 pb-2">
          <div className={`flex items-baseline justify-between gap-3 ${livros ? "pr-12" : ""}`}>
            <h2 className="min-w-0"><span className="font-revista block text-[26px] leading-[1.1]">{c.titulo}</span></h2>
            <span className="flex-none text-[13px] text-cinza tabular-nums">{proprio ? `${c.ganhos} de ${total}` : `${c.ganhos} ${c.ganhos === 1 ? "selo" : "selos"}`}</span>
          </div>
          {livros ? (
            <div className="mt-2">
              {c.id === "tijolo" && (c.recordistas?.length ?? 0) > 0 ? (
                <section aria-label="Maior livro concluído" className="mt-3">
                  <h3 className="text-[14px] font-semibold">{c.recordistas!.length > 1 ? "seus maiores livros (empate)" : "seu maior livro"}</h3>
                  <ul>{c.recordistas!.map((l) => <li key={l.id}><LivroContabilizado livro={l} fechar={fechar} recorde /></li>)}</ul>
                </section>
              ) : null}
              <LivrosDoSelo key={c.id} c={c} proprio={proprio} fechar={fechar} />
            </div>
          ) : (
            <>
              {proprio && total > 1 ? <span aria-hidden className="mt-3.5 flex gap-1">{c.niveis.map((n) => <i key={n.id} className={`h-[7px] flex-1 rounded-full ${n.ganho ? "bg-bordo" : "bg-linha"}`} />)}</span> : null}
              <p className="mt-3 text-[15px] leading-snug">
                {prox ? (prox.falta ? <><b className="text-bordo">{prox.falta}</b> para ganhar <b>{prox.nome}</b></> : <>{prox.como} para ganhar <b>{prox.nome}</b></>)
                  : proprio ? <>você ganhou todos ✦ o último foi <b>{c.nome}</b></> : <b>{c.nome}</b>}
              </p>
            </>
          )}
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setLivros((v) => !v)} className="min-h-12 flex-1 rounded-full bg-papel text-[14px] font-semibold text-ameixa">{livros ? "‹ voltar" : SEM_LIVROS.has(c.id) ? "como ganhar" : "ver livros"}</button>
            {proprio && c.ganhos ? <button type="button" data-foco disabled={enviando} onClick={() => void compartilhar()} className="min-h-12 flex-1 rounded-full bg-bordo text-[14px] font-semibold text-creme disabled:opacity-60">{enviando ? "preparando…" : "compartilhar"}</button> : null}
          </div>
        </div>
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
      const figurinhas = [...(guardados.current?.querySelectorAll<SVGSVGElement>("svg") ?? [])];
      await enviarImagem(await imagemDoMural(figurinhas, ganhos, familia("font-revista", "Georgia, serif")), "bookside-mural.png");
    } catch { setAviso("Não foi possível preparar o mural. Tente novamente."); }
    setPreparando(false);
  }
  return (
    <section>
      <h2><span className="font-revista text-[30px] leading-none text-ameixa">meu <em className="text-bordo">mural</em></span></h2>
      <p className="mt-3 mb-4 flex items-end gap-2.5">
        <span className="font-revista text-[64px] leading-[.85] text-bordo tabular-nums">{ganhos}</span>
        <span className="text-[13px] leading-[1.35] text-cinza">{ganhos === 1 ? "selo ganho" : "selos ganhos"}{noMes ? `, ${noMes} este mês` : ""}<br />{total - ganhos ? `${total - ganhos} esperando você` : "mural completo ✦"}</span>
      </p>
      <Mural grupos={grupos} abrir={abrir} proprio dono={dono} />
      {perto ? (
        <button type="button" onClick={() => abrir(perto.id)} className="mt-4 flex min-h-[72px] w-full items-center gap-3 rounded-[22px] bg-papel p-2 pr-4 text-left">
          <Figurinha id={perto.id} className="w-14 flex-none rounded-[16px]" />
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-semibold text-bordo">falta pouco · {perto.titulo}</span>
            <span className="block text-[14px] leading-snug text-ameixa">{perto.proxima!.falta}</span>
          </span>
          <span aria-hidden className="text-bordo">›</span>
        </button>
      ) : null}
      {ganhos ? <button type="button" disabled={preparando} onClick={() => void compartilhar()} className="mt-4 min-h-12 w-full rounded-full border border-bordo text-[14px] font-semibold text-bordo disabled:opacity-60">{preparando ? "preparando…" : "compartilhar meu mural"}</button> : null}
      {aviso ? <p role="status" className="mt-2 text-xs text-bordo">{aviso}</p> : null}
      {/* os selos ganhos, fora da vista, só para virar imagem */}
      <div ref={guardados} hidden>{itens.filter((c) => c.ganhos).map((c) => <span key={c.id}><Figurinha id={c.id} /></span>)}</div>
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
/** a imagem para os stories: fundo bordô, o selo, o nome e a marca */
const POR_EXTENSO = ["", "um selo", "dois selos", "três selos", "quatro selos", "cinco selos"];

function NovaConquista({ c, fechar }: { c: Festa; fechar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [enviando, setEnviando] = useState(false);
  useFocoFesta(true, fechar, caixa);
  const varios = c.selos.length > 1;
  const leque = c.selos.slice(0, 3);
  const nomes = c.selos.map((x) => x.nome);
  const lista = nomes.length > 3 ? `${nomes.slice(0, 2).join(", ")} e mais ${nomes.length - 2}` : nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0];
  const titulo = varios ? POR_EXTENSO[c.selos.length] ?? `${c.selos.length} selos` : lista;
  const detalhe = varios ? lista : `por ${c.selos[0].como}`;
  async function compartilhar() {
    const figurinhas = [...(caixa.current?.querySelectorAll<SVGSVGElement>("svg[viewBox='0 0 100 100']") ?? [])];
    if (!figurinhas.length) return;
    setEnviando(true);
    try {
      await enviarImagem(await imagemDosSelos(figurinhas, varios ? `ganhei ${titulo}` : titulo, detalhe, familia("font-revista", "Georgia, serif"), familia("font-sans", "system-ui, sans-serif")), "bookside-conquista.png");
    } catch {
      /* não deu para montar a imagem: a tela continua aberta */
    }
    setEnviando(false);
  }
  const lado = leque.length === 1 ? 210 : leque.length === 2 ? 168 : 142;
  return createPortal(
    <div ref={caixa} role="dialog" aria-modal="true" aria-label={`você ganhou ${titulo}`} className={`${css.festa} fixed inset-0 z-[95] flex flex-col overflow-y-auto overflow-x-hidden bg-creme text-center text-ameixa`}>
      <span aria-hidden className={`${css.clarao} pointer-events-none absolute top-[4%] left-1/2 -ml-[280px] size-[560px] rounded-full`} />
      <div className="relative m-auto w-full max-w-[420px] px-6 py-10">
        <div className="flex items-center justify-center" style={{ height: lado + 40 }}>
          {leque.map((x, i) => {
            const p = i - (leque.length - 1) / 2;
            return (
              <span key={x.id + i} className="relative" style={{ marginLeft: i ? -lado * 0.3 : 0, zIndex: leque.length - i, transform: `translateY(${Math.abs(p) * 10}px) rotate(${leque.length === 1 ? -4 : p * 14}deg)` }}>
                <span className={`${css.leque} block rounded-[24%] bg-white p-[6px] shadow-[0_12px_26px_rgba(60,20,30,.25)]`} style={{ animationDelay: `${120 + i * 130}ms` }}>
                  <span className="block overflow-hidden rounded-[22%]" style={{ width: lado, height: lado }}><Figurinha id={x.id} className="size-full" /></span>
                </span>
              </span>
            );
          })}
        </div>
        <div className={css.texto}>
          <h2 className="mt-9"><span className="font-revista block text-[40px] leading-[1.06] text-ameixa">você ganhou<em className="block text-bordo">{titulo}</em></span></h2>
          <p className="mx-auto mt-3.5 max-w-[320px] text-[15px] leading-snug text-cinza">{detalhe}</p>
        </div>
      </div>
      <div className="relative mx-auto w-full max-w-[420px] px-6 pb-[max(18px,env(safe-area-inset-bottom))]">
        <button type="button" data-foco onClick={fechar} className="min-h-[52px] w-full rounded-full bg-bordo text-[15px] font-semibold text-creme">continuar</button>
        <button type="button" onClick={() => void compartilhar()} disabled={enviando} className="mt-1 min-h-12 w-full text-[15px] font-semibold text-bordo disabled:opacity-60">{enviando ? "preparando…" : "compartilhar"}</button>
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

/** os selos que acabaram de chegar: a série escolhe a figurinha */
type Festa = { selos: { id: string; nome: string; como: string }[] };

/** um selo vira uma comemoração; vários de uma vez, uma só */
function festaDe(novos: SeloGuardado[], series: Serie[]): Festa | null {
  const selos = novos.flatMap((s) => {
    const serie = series.find((c) => c.niveis.some((n) => n.id === s.id));
    return serie ? [{ id: serie.id, nome: s.nome, como: serie.niveis.find((n) => n.id === s.id)!.como }] : [];
  });
  return selos.length ? { selos } : null;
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

