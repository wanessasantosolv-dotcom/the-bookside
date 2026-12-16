"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import { FecharFesta, useFocoFesta } from "@/components/Celebracao";
import festaCss from "@/components/Celebracao.module.css";
import { MascoteCelebracao, type MomentoMascote } from "@/components/MascoteCelebracao";
import { SeloConquista } from "@/components/conquistas/SeloConquista";
import { metasComemoradas, useCelebracao } from "@/lib/celebrar";
import { agruparSeries, classificarSeries, CATEGORIAS_SELOS, atualizarRegistro, calcularSelosLiterarios, montarSeries, SERIES_NO_PERFIL_ALHEIO, type SeloGuardado, type Serie, type TrilhaId } from "@/lib/conquistas";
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
        <div ref={selo} className="flex justify-center"><SeloConquista id={c.desenho} nivel={c.ganhos} progresso={proprio ? c.progresso : undefined} tamanho={120} /></div>
        <p className="mt-3.5 font-revista text-[24px] leading-tight">{c.titulo}</p>
        <p className="mt-1 text-[13px] text-cinza">{CATEGORIAS_SELOS[c.categoria] ?? c.categoria} · {proprio ? `${c.ganhos} de ${c.niveis.length} níveis conquistados` : `${c.ganhos} ${c.ganhos === 1 ? "nível conquistado" : "níveis conquistados"}`}</p>
        {proprio && c.proxima ? (
          <div className="mt-4 rounded-2xl border border-linha bg-creme-quente p-4 text-left">
            <p className="text-xs font-semibold text-bordo">próximo nível · {c.proxima.indice} de {c.niveis.length}</p>
            <p className="mt-1 text-[16px] font-semibold">{c.proxima.nome}</p>
            <p className="mt-1 text-sm text-cinza">{c.proxima.como}</p>
            {c.proxima.contagem && <><Barra valor={c.proxima.valor} alvo={c.proxima.alvo} /><p className="mt-1.5 text-xs text-cinza">{c.proxima.contagem} · {c.proxima.falta}</p></>}
          </div>
        ) : proprio ? <p className="mt-3 text-sm font-semibold text-bordo">✓ todos os níveis concluídos</p> : null}
        <ul className="mt-4 divide-y divide-linha text-left">
          {c.niveis.map((n, i) => (!proprio && !n.ganho) ? null : (
            <li key={n.id} className="flex items-start gap-3 py-3">
              <span aria-hidden className={`mt-0.5 grid size-7 flex-none place-items-center rounded-full text-[12px] ${n.ganho ? "bg-bordo text-creme" : n.id === c.proxima?.id ? "border border-bordo text-bordo" : "bg-linha text-cinza"}`}>{n.ganho ? "✓" : i+1}</span>
              <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{n.nome}</span><span className="block text-[12px] leading-snug text-cinza">{n.como}</span><span className="mt-1 block text-[11px] font-medium text-bordo">{n.ganho ? `nível ${i+1} · conquistado` : n.id === c.proxima?.id ? `nível ${i+1} · próximo` : `nível ${i+1} · pendente`}</span></span>
              {n.registradoEm && <span className="shrink-0 text-[11px] text-cinza">{new Date(n.registradoEm).toLocaleDateString("pt-BR")}</span>}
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
        {p.contagem ? <><Barra valor={p.valor} alvo={p.alvo} /><span className="mt-1.5 block text-[12px] leading-snug text-cinza">{p.contagem}</span><span className="mt-0.5 block text-[12px] font-semibold text-bordo">{p.falta}</span></> : <span className="mt-1.5 block text-[12px] leading-snug text-cinza">{p.como}</span>}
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
  const { proximas, emAndamento, aConquistar, completas } = classificarSeries(filtradas);
  const niveis = lista.reduce((n, c) => n + c.niveis.length, 0);
  const meus = lista.reduce((n, c) => n + c.ganhos, 0);
  const concluidos = lista.filter(c => !c.proxima).length;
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
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">{grupo.itens.map(selo => <button key={selo.id} type="button" onClick={() => setAberta(selo.id)} className="flex min-w-0 flex-col items-center rounded-lg bg-creme-quente px-1 py-3 text-center hover:bg-bege/30"><SeloConquista id={selo.desenho} nivel={selo.ganhos} tamanho={58} /><span className="mt-1 break-words text-xs font-semibold leading-tight">{selo.nome}</span>{selo.niveis.length > 1 && <span className="mt-1 text-[10px] text-cinza">Nível {selo.ganhos}/{selo.niveis.length}</span>}</button>)}</div>
      </section>)}
      {c ? <Detalhe c={c} proprio={false} fechar={() => setAberta(null)} /> : null}
    </div>
  );
  return (
    <div className="space-y-7 text-ameixa">
      <div className="rounded-[22px] border border-linha bg-creme-quente p-4 sm:p-5">
        <div className={`grid divide-x divide-linha text-center ${proprio ? "grid-cols-3" : "grid-cols-2"}`}>
          <div className="px-1"><p className="font-revista text-[27px] leading-none text-bordo">{ganhas.length}{proprio && <span className="text-[16px] text-cinza">/{lista.length}</span>}</p><p className="mt-1.5 text-[11px] leading-snug text-cinza">selos desbloqueados</p></div>
          <div className="px-1"><p className="font-revista text-[27px] leading-none text-bordo">{meus}{proprio && <span className="text-[16px] text-cinza">/{niveis}</span>}</p><p className="mt-1.5 text-[11px] leading-snug text-cinza">níveis conquistados</p></div>
          {proprio && <div className="px-1"><p className="font-revista text-[27px] leading-none text-bordo">{concluidos}</p><p className="mt-1.5 text-[11px] leading-snug text-cinza">selos completos</p></div>}
        </div>
        {proprio && niveis > 0 && <Barra valor={meus} alvo={niveis} />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-cinza">toque em um selo para ver os níveis.</p>
        <select aria-label="Filtrar selos por categoria" value={filtro} onChange={e => setCategoria(e.target.value)} className="min-h-10 max-w-full rounded-full border border-linha bg-creme-quente px-3 py-2 text-[13px] text-ameixa">
          <option value="">todas as categorias</option>{grupos.map(g => <option key={g.categoria} value={g.categoria}>{g.titulo}</option>)}
        </select>
      </div>
      <CartoesLiterarios itens={filtradas} abrir={setAberta} todos={visiveis} />
      <details><summary className="cursor-pointer text-sm text-bordo">ver conquistas em lista</summary><div className="mt-4 space-y-5"><Pendentes titulo="próximos níveis" itens={proximas} abrir={setAberta} destaque /><Pendentes titulo="em andamento" itens={emAndamento} abrir={setAberta} /><Pendentes titulo="a conquistar" itens={aConquistar} abrir={setAberta} recolher={!filtro} /><Grade titulo="concluídos" itens={completas} abrir={setAberta} proprio /></div></details>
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

function CartoesLiterarios({ itens, abrir, todos }: { itens: Serie[]; abrir: (id: string) => void; todos: Serie[] }) {
  const [virados, setVirados] = useState<string[]>([]);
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
      ctx.fillText(marcas.filter(m => m.ganho).length + " de " + marcas.length + " carimbos",65,cv.height-80);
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
  const estilos = [
    { fundo:"#f3e8da", cor:"#781c36", fonte:"font-revista", moldura:"rounded-[8px] border-double border-4", cabeca:"flex-row", selos:"rounded-sm border-y border-current/25", forma:"50%", detalhe:"EX LIBRIS", ornamento:"✦" },
    { fundo:"#f4c9cd", cor:"#781c36", fonte:"font-sans", moldura:"rounded-[24px] border", cabeca:"flex-row-reverse", selos:"rounded-[20px] bg-white/25", forma:"50%", detalhe:"DIÁRIO DE LEITURA", ornamento:"♡" },
    { fundo:"#b9c4df", cor:"#283d65", fonte:"font-mono", moldura:"rounded-[5px] border-2 border-dashed", cabeca:"flex-row", selos:"border-t-2 border-dashed border-current/40", forma:"5px", detalhe:"NOTAS DE MARGEM", ornamento:"✎" },
    { fundo:"#f2dfaa", cor:"#781c36", fonte:"font-revista", moldura:"rounded-t-[32px] rounded-b-lg border", cabeca:"flex-col text-center", selos:"rounded-full border border-current/20", forma:"50%", detalhe:"EDIÇÃO ESPECIAL", ornamento:"✷" },
    { fundo:"#eac3a4", cor:"#713b30", fonte:"font-mono", moldura:"rounded-lg border-2", cabeca:"flex-row-reverse", selos:"border-y border-dashed border-current/40", forma:"3px", detalhe:"PASSAPORTE DE GÊNEROS", ornamento:"↗" },
    { fundo:"#e9c6d8", cor:"#781c36", fonte:"font-revista", moldura:"rounded-[20px] border", cabeca:"flex-col text-center", selos:"rounded-2xl bg-white/25", forma:"50%", detalhe:"BIBLIOTECA DE VOZES", ornamento:"✿" },
    { fundo:"#c2d1df", cor:"#29455b", fonte:"font-mono", moldura:"rounded-md border-2 border-dashed", cabeca:"flex-row", selos:"border-y-2 border-dashed border-current/30", forma:"4px", detalhe:"PASSAPORTE LITERÁRIO", ornamento:"◎" },
    { fundo:"#d0d8b8", cor:"#435332", fonte:"font-sans", moldura:"rounded-[26px] border", cabeca:"flex-row-reverse", selos:"rounded-2xl bg-white/30", forma:"50%", detalhe:"CLUBE DE LEITURA", ornamento:"♡" },
    { fundo:"#e2cce2", cor:"#59314f", fonte:"font-revista", moldura:"rounded-t-[40px] rounded-b-xl border-double border-4", cabeca:"flex-col text-center", selos:"rounded-xl border border-dashed border-current/30", forma:"9px", detalhe:"ARQUIVO RESERVADO", ornamento:"✧" },
  ];
  return <section className="space-y-3">
    <Titulo>meus cartões literários</Titulo>
    <p className="text-xs text-cinza">Uma coleção de pequenos momentos literários.</p>
    <div className="grid gap-[18px] md:grid-cols-2">
      {agruparSeries(itens).map(g => {
        const i = Math.max(0, Object.keys(CATEGORIAS_SELOS).indexOf(g.categoria));
        const estilo = estilos[i % estilos.length];
        const { fundo: background, cor: color } = estilo;
        const marcas = g.itens.flatMap(c => c.niveis.map(n => ({ c, n })));
        const ganhos = marcas.filter(m => m.n.ganho).length;
        const verso = virados.includes(g.categoria);
        const completo = marcas.length > 0 && ganhos === marcas.length;
        return <article key={g.categoria} style={{background,color,borderColor:color+"55"}} className={`relative min-w-0 overflow-hidden p-4 sm:p-5 ${estilo.moldura} ${completo ? "ring-2 ring-inset ring-[#b18a36] shadow-sm" : ""}`}>
          <div className="flex items-center justify-between gap-2 border-b border-current/20 pb-2 text-[9px] font-semibold uppercase tracking-[.22em]"><span>The Bookside · {estilo.detalhe}</span><span>{estilo.ornamento} {String(i+1).padStart(2,"0")}</span></div>
          <div className={`mt-3 flex items-center gap-3 ${estilo.cabeca}`}><div className="min-w-0 flex-1"><h3 className={`${estilo.fonte} text-[clamp(23px,4vw,32px)] font-semibold leading-[1.05] tracking-tight`}>{g.categoria}</h3><p className="mt-2 text-[10px] uppercase tracking-widest opacity-80">{g.titulo}</p></div>
          {ARTES_CARTOES[g.categoria] && <div className={`flex h-[112px] shrink-0 items-center justify-center sm:h-[128px] ${estilo.cabeca.includes("col")?"w-[60%]":"w-[36%]"}`}><img src={`/conquistas/${ARTES_CARTOES[g.categoria]}.png`} alt="" width={220} height={140} className="h-full w-full object-contain" loading="lazy" /></div>}</div>
          {verso ? <div className="mt-4 rounded-xl bg-white/25 p-3">
            <h4 className={`${estilo.fonte} text-center text-lg font-semibold`}>Catálogo de selos</h4>
            <p className="mb-3 mt-1 text-center text-[10px] uppercase tracking-widest">Sua coleção literária</p>
            <ul className="divide-y divide-current/15">{marcas.map(({c,n}) => <li key={n.id}>
              <button type="button" onClick={()=>abrir(c.id)} className="flex w-full items-start gap-3 py-3 text-left">
                <span className="grid size-12 shrink-0 place-items-center" style={{opacity:n.ganho?1:.55}}>
                  {c.segredo&&!n.ganho ? <span aria-hidden="true">?</span> : <SeloConquista id={c.desenho} nivel={c.niveis.findIndex(v=>v.id===n.id)+1} tamanho={46}/>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold leading-tight">{c.segredo&&!n.ganho?"Selo secreto":n.nome}</span>
                  <span className="mt-1 block text-[11px] leading-snug">{c.segredo&&!n.ganho?"Requisito secreto":n.como}</span>
                  {n.ganho ? <span className="mt-1 block text-[10px] font-medium">✓ Conquistado{n.registradoEm && !Number.isNaN(new Date(n.registradoEm).getTime()) ? " · "+new Date(n.registradoEm).toLocaleDateString("pt-BR") : ""}</span> : !c.segredo ? <span className="mt-2 block">
                    <span className="block text-[10px]">{n.contagem || n.falta || "A conquistar"}</span>
                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-current" style={{width:Math.max(0,Math.min(100,n.alvo>0?n.valor/n.alvo*100:0))+"%"}}/></span>
                  </span> : <span className="mt-1 block text-[10px]">A descobrir</span>}
                </span>
                <span aria-hidden="true" className="pt-1 text-xs opacity-60">›</span>
              </button>
            </li>)}</ul>
          </div> :
          <div className={`mt-3 grid grid-cols-[repeat(auto-fit,minmax(44px,1fr))] justify-items-center gap-y-1 p-2 ${estilo.selos}`}>{marcas.map(({c,n}) => <button key={n.id} type="button" aria-label={n.nome + (n.ganho ? " — conquistado" : " — pendente")} title={n.nome} onClick={()=>abrir(c.id)} className="grid size-11 place-items-center rounded-full focus-visible:outline focus-visible:outline-2"><span className={`grid size-9 place-items-center ${n.ganho ? "border-transparent" : "border border-dashed border-current/40"} ${n.ganho && novos.includes(n.id) ? "motion-safe:animate-[selo-chega_.6s_cubic-bezier(.2,1.4,.4,1)]" : ""}`} style={{borderRadius:estilo.forma,background:"transparent",color}}>{n.ganho ? <SeloConquista id={c.desenho} nivel={c.niveis.findIndex(v => v.id === n.id)+1} tamanho={36} /> : null}</span></button>)}</div>}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-current/20 pt-1 text-[11px]"><span>{ganhos} de {marcas.length} carimbos {completo?"· completo!":""}</span><button type="button" className="min-h-9 rounded-full border border-current/30 px-3" onClick={()=>setVirados(v=>verso?v.filter(x=>x!==g.categoria):[...v,g.categoria])}>{verso?"ver frente":"ver verso"}</button></div>
        <div aria-hidden="true" className="pointer-events-none absolute h-0 w-0 overflow-hidden">{marcas.map(({c,n}) => n.ganho ? <span key={n.id} data-selo-exportacao={n.id}><SeloConquista id={c.desenho} nivel={c.niveis.findIndex(v=>v.id===n.id)+1} tamanho={76}/></span> : null)}</div>
          <button type="button" className="min-h-9 text-[11px] opacity-80 underline underline-offset-4" onClick={e=>{const artigo=e.currentTarget.closest("article"); const desenhos=Array.from(artigo?.querySelectorAll<HTMLElement>("[data-selo-exportacao]") ?? []); void compartilhar(g.categoria,background,color,marcas.map(m=>({ganho:m.n.ganho,svg:desenhos.find(d=>d.dataset.seloExportacao===m.n.id)?.querySelector("svg") ?? undefined})),i);}}>compartilhar cartão</button>
        </article>;
      })}
    </div>
  {aviso && <p role="status" className="text-xs text-bordo">{aviso}</p>}
  </section>;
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
        <div className="flex items-center justify-center gap-1 py-2">
          <MascoteCelebracao momento={seloAtual.momento} variante={seloAtual.nivel - 1} compacto />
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
