"use client";

import { avisar, confirmar } from "@/components/ui/Confirmacao";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ToqueReact } from "react";
import { createPortal, flushSync } from "react-dom";
import { montarPdf, type PaginaPdf } from "@/lib/pdf-simples";
import { aguardarImagensDaCaptura, OPCOES_CAPTURA } from "@/lib/fotografar";
import { CapaLivro } from "@/components/CapaLivro";
import { ADESIVOS, AdesivoJournal, WASHIS, CORES_WASHI, washiFundo } from "@/components/caderno/Adesivos";
import { FolhaCaderno, ItemColado, JournalMiniatura, FONTE_MAO, type Contexto } from "@/components/caderno/Folha";
import { Voltar } from "@/components/Voltar";
import { subirImagem } from "@/lib/armazenamento";
import { cadernoPublico, ESTILOS_ABERTURA, MODELOS_VIVOS, CAPAS, CORES_DE_PAPEL, CORES_POSTIT, TIPOS_DE_PAPEL, papelDe, MESES, MOLDURAS, BINGO_JOURNAL, MODELOS_JOURNAL, type MolduraFoto, type ModeloJournal, type PaginaJournal, anosDoCaderno, capaDe, dataAMao, leiturasDoAno, leiturasDoMes, montarFolhas, ordenarFolhas, proximasDoCaderno, capaDoAno, guardarCapaAnterior, paginasParaOAnoNovo, paginasDosLivros, type Colado, type Folha, type Leitura, type PreferenciasCaderno } from "@/lib/caderno";
import { corDoLivro } from "@/lib/cores";
import { reduzirImagem } from "@/lib/imagem";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import css from "./caderno.module.css";
import { pano, panoCapa, ItensCapa, estiloEtiqueta, textoEtiqueta, ETIQUETA_COR, ETIQUETA_LETRA } from "./CapaCaderno";
import { tituloLimpo } from "@/lib/titulo-limpo";

/*
 * O caderno de leitura como um journal de papel: abre sozinho, as folhas dobram
 * seguindo o dedo (uma no celular, duas no computador), e a pessoa escreve,
 * pinta as estrelas e cola por cima do que a estante já montou.
 */

const SEGMENTOS = 12;

/** o nome de uma página que o caderno monta sozinho, a partir do id dela */
function nomeDaFolha(id: string) {
  const [tipo, n, parte] = id.split(":");
  if (tipo === "livro") {
    const l = usePerfil.getState().livros.find((x) => x.id === n);
    return `${l ? tituloLimpo(l.titulo) : "Página do livro"}${parte ? ` (parte ${parte})` : ""}`;
  }
  if (tipo === "rosto") return n ? "Segunda página de abertura" : "Folha de rosto";
  if (tipo === "mes") return MESES[Number(n) - 1] ?? "Mês";
  if (tipo === "lidos") return Number(n) > 1 ? `Livros lidos (parte ${n})` : "Livros lidos";
  if (tipo === "proximas") return Number(n) > 1 ? `Quero ler (parte ${n})` : "Quero ler";
  return "Página";
}
const semMovimento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const KIT: { tipo: Colado["tipo"]; cor: string; nome: string }[] = [
  { tipo: "estrela", cor: "#FBDB91", nome: "estrela manteiga" },
  { tipo: "estrela", cor: "#F5A5C6", nome: "estrela rosa" },
  { tipo: "estrela", cor: "#99BFE4", nome: "estrela azul" },
  { tipo: "estrela", cor: "#c9973a", nome: "estrela dourada" },
  { tipo: "estrela", cor: "#75132c", nome: "estrela vinho" },
  { tipo: "fita", cor: "#d8a8b6", nome: "fita rosa" },
  { tipo: "fita", cor: "#b4bfdc", nome: "fita azul" },
];
const MAX_COLADOS = 30;
const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

type Painel = null | { tipo: "personalizar" | "papel" | "proximas" | "indice" | "aparencia" | "compartilhar" | "paginas" | "modelos" | "abertura" } | { tipo: "favorito"; mes: number } | { tipo: "livro"; id: string } | { tipo: "pagina-editar"; id: string };
type Virada = { dir: 1 | -1; p: number; folha: HTMLDivElement; segs: [HTMLElement, HTMLElement, HTMLElement][] };

export function Caderno({ visita }: { visita?: { livros: LivroSalvo[]; prefs: PreferenciasCaderno; nome: string; usuario: string; meta?: number } } = {}) {
  const livrosProprios = usePerfil((s) => s.livros);
  const nomeProprio = usePerfil((s) => s.nome || s.usuario || "");
  const prefsProprias = usePerfil((s) => s.caderno);
  const livros = visita?.livros ?? livrosProprios;
  const nome = visita?.nome ?? nomeProprio;
  // quem visita não recebe a carta: nem o texto, nem a página dela
  const prefsDaVisita = useMemo(() => {
    if (!visita) return undefined;
    const { abertura, ...resto } = visita.prefs;
    delete resto.cartas;
    return { ...resto, abertura: abertura && { primeira: abertura.primeira === "carta" ? undefined : abertura.primeira, segunda: abertura.segunda === "carta" ? undefined : abertura.segunda } };
  }, [visita]);
  const prefsBrutas = visita ? prefsDaVisita : prefsProprias;
  const atualizar = usePerfil((s) => s.atualizar);
  const prefs: PreferenciasCaderno = useMemo(() => prefsBrutas ?? {}, [prefsBrutas]);
  const historico = useRef<{antes:PreferenciasCaderno[];depois:PreferenciasCaderno[]}>({antes:[],depois:[]});
  const [revisao,setRevisao]=useState(0);
  const grupo=useRef<string|null>(null);
  const salvar = useCallback((p: Partial<PreferenciasCaderno>, agrupar?: string) => {
    if (visita) return;
    const atual=usePerfil.getState().caderno??{};
    /* várias letras seguidas no mesmo texto contam como uma só edição no desfazer */
    if(!agrupar||grupo.current!==agrupar){
      historico.current.antes=[...historico.current.antes.slice(-39),atual];
      historico.current.depois=[];
    }
    grupo.current=agrupar??null;
    atualizar({caderno:{...atual,...p,capas:guardarCapaAnterior(atual,p,new Date().getFullYear())}});
    setRevisao(v=>v+1);
  },[atualizar, visita]);
  const voltarEdicao=(refazer=false)=>{
    if (visita) return;
    const h=historico.current, origem=refazer?h.depois:h.antes, destino=refazer?h.antes:h.depois;
    const anterior=origem.pop();if(!anterior)return;
    const atual=usePerfil.getState().caderno??{};
    destino.push(atual);
    atualizar({caderno:{...anterior,publico:atual.publico}});setRevisao(v=>v+1);
  };

  const anos = useMemo(() => [...new Set([...anosDoCaderno(livros), ...Object.entries((visita ? visita.prefs : prefsProprias)?.paginas ?? {}).filter(([, p]) => p.length).map(([a]) => a)])].sort().reverse(), [livros, visita, prefsProprias]);
  const [ano, setAno] = useState(() => {
    const pedido = typeof window === "undefined" ? null : new URL(window.location.href).searchParams.get("ano");
    const hoje = String(new Date().getFullYear());
    return pedido && anos.includes(pedido) ? pedido : visita && anos.length && !anos.includes(hoje) ? anos[0] : hoje;
  });
  const leituras = useMemo(() => leiturasDoAno(livros, ano), [livros, ano]);
  const proximas = useMemo(() => proximasDoCaderno(livros, prefs.prioridades), [livros, prefs.prioridades]);
  const todasFolhas = useMemo(() => {
    const base: Folha[] = [...montarFolhas({ livros, leituras, proximas: proximas.livros, proximasAuto: proximas.auto, ano, paginas: visita ? [] : paginasDosLivros({ livros, leituras, prefs, ano }) }), ...(prefs.paginas?.[ano] ?? []).map((pagina): Folha => ({id:pagina.id,tipo:"journal",pagina}))];
    const ordem = prefs.ordem?.[ano] ?? [];
    const ordenadas = ordenarFolhas(base, ordem);
    // a abertura: a folha de rosto no estilo escolhido e, se a pessoa quiser, uma segunda logo depois
    const segunda = prefs.abertura?.segunda;
    return ordenadas.flatMap((f): Folha[] => f.tipo !== "rosto" ? [f] : [
      { ...f, estilo: prefs.abertura?.primeira ?? "polaroides" },
      ...(segunda && segunda !== "nenhuma" ? [{ ...f, id: "rosto:2", estilo: segunda }] : []),
    ]);
  }, [livros, leituras, proximas, ano, prefs, visita]);
  const folhas = todasFolhas.filter(f => f.id === "rosto" || !prefs.ocultas?.[ano]?.includes(f.id));
  const total = folhas.length;

  const [duplo, setDuplo] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const medir = () => setDuplo(el.clientWidth >= 860);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const passo = duplo ? 2 : 1;
  const [pagina, setPag] = useState(0);
  const limite = Math.max(0, total - 1);
  const pag = duplo ? Math.min(pagina, limite) - (Math.min(pagina, limite) % 2) : Math.min(pagina, limite);
  /** o que fica por baixo enquanto a folha vira */
  const [cena, setCena] = useState<{ e: number; d: number } | null>(null);
  const e = cena ? cena.e : duplo ? pag : -1;
  const d = cena ? cena.d : duplo ? pag + 1 : pag;

  const [abrindo, setAbrindo] = useState(false);
  const [verCapa,setVerCapa]=useState(true);
  const [aba,setAba]=useState<"adesivos"|"papelaria"|"texto"|"fotos">("adesivos");
  const [saltar,setSaltar]=useState<string|null>(null);
  useEffect(()=>{if(!saltar)return;const i=folhas.findIndex(f=>f.id===saltar);if(i>=0){setPag(i);setLadoEdicao(i%2===0?"e":"d");setSaltar(null);}},[saltar,folhas]);
  const [bandeja] = useState(true);
  const abrirCaderno=()=>{setAbrindo(false);setVerCapa(false);};
  const [colando, setColando] = useState(false);
  const [novo, setNovo] = useState<string>();
  const [ladoEdicao,setLadoEdicao]=useState<"e"|"d">("d");
  const [painel, setPainel] = useState<Painel>(null);
  const [imprimir, setImprimir] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const palcoPdf = useRef<HTMLDivElement>(null);
  const gerarPdf = async () => {
    if (gerandoPdf) return;
    flushSync(() => { setGerandoPdf(true); setImprimir(true); });
    try {
      await document.fonts.ready;
      const { toCanvas } = await import("html-to-image");
      /* se uma imagem não carregar, entra um pixel transparente em vez de derrubar o PDF todo */
      const base = { backgroundColor: "#f8f2e6", ...OPCOES_CAPTURA } as const;
      const paginas: PaginaPdf[] = [];
      const folhasPdf = Array.from(palcoPdf.current?.children ?? []) as HTMLElement[];
      if (!palcoPdf.current || !folhasPdf.length) throw new Error("Nenhuma página disponível");
      await aguardarImagensDaCaptura(palcoPdf.current);
      /* o Safari do iPhone costuma errar a primeira captura (fontes e imagens ainda não prontas): a primeira rodada só aquece */
      try { await toCanvas(folhasPdf[0], { ...base, pixelRatio: 1 }); } catch { /* aquecimento */ }
      for (const el of folhasPdf) {
        let canvas: HTMLCanvasElement;
        try { canvas = await toCanvas(el, { ...base, pixelRatio: 2 }); }
        catch { canvas = await toCanvas(el, { ...base, pixelRatio: 1.5, skipFonts: true }); }
        const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.88));
        if (!blob) throw new Error("imagem vazia");
        paginas.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), largura: canvas.width, altura: canvas.height });
        /* solta a memória da folha antes da próxima: o iPhone tem pouco espaço para canvas */
        canvas.width = canvas.height = 0;
      }
      const pdf = montarPdf(paginas);
      const arquivo = new File([pdf], `caderno-${ano}.pdf`, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [arquivo] })) {
        try { await navigator.share({ files: [arquivo], title: "Meu caderno Bookside" }); return; } catch (err) { if (err instanceof Error && err.name === "AbortError") return; }
      }
      const url = URL.createObjectURL(pdf);
      const a = document.createElement("a"); a.href = url; a.download = arquivo.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) { console.error(err); void avisar("não foi possível gerar o PDF. tente de novo."); }
    finally { setImprimir(false); setGerandoPdf(false); }
  };

  /* ───────── a folha que vira ───────── */
  const palco = useRef<HTMLDivElement>(null);
  const sombra = useRef<HTMLDivElement>(null);
  const virada = useRef<Virada | null>(null);
  const ocupado = useRef(false);
  const lugares = useRef(new Map<number, HTMLDivElement>());
  const fotoJournalRef=useRef<HTMLInputElement>(null);
  const [enviandoFoto,setEnviandoFoto]=useState(false);
  const [exportando,setExportando]=useState(false);
  const exportarPagina=async(i:number)=>{
    const el=lugares.current.get(i)?.firstElementChild as HTMLElement|undefined;
    if(!el||exportando)return;
    setExportando(true);
    try{
      await document.fonts.ready;
      const {toBlob}=await import("html-to-image");
      await aguardarImagensDaCaptura(el);
      const opcoes = { pixelRatio: 3, backgroundColor: "#f8f2e6", ...OPCOES_CAPTURA };
      await toBlob(el, { ...opcoes, pixelRatio: 1 }).catch(() => undefined);
      const blob=await toBlob(el,opcoes);
      if(!blob)throw new Error("Imagem indisponível");
      const file=new File([blob],"bookside-journal-"+(i+1)+".png",{type:"image/png"});
      if(navigator.canShare?.({files:[file]})){
        try{await navigator.share({files:[file],title:"Meu journal Bookside"});return;}catch(err){if(err instanceof Error&&err.name==="AbortError")return;}
      }
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");link.href=url;link.download=file.name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch{void avisar("não foi possível gerar a imagem desta página. tente de novo ou use a opção PDF.");}finally{setExportando(false);}
  };
  useEffect(() => () => virada.current?.folha.remove(), []);

  const dobrar = useCallback((valor: number) => {
    const v = virada.current;
    if (!v) return;
    const p = Math.max(0, Math.min(1, valor));
    v.p = p;
    const c = Math.sin(Math.PI * p);
    let soma = 0;
    v.segs.forEach(([s, frente, verso], k) => {
      const a = k ? c * (p < 0.5 ? 1 : 0.75) * -11 * Math.sin(Math.PI * ((k / (SEGMENTOS - 1)) * 0.9 + 0.1)) : -p * 179.5 + c * 52;
      soma += a;
      s.style.transform = `rotateY(${a}deg)`;
      const luz = Math.abs(Math.sin((soma * Math.PI) / 180));
      frente.style.opacity = String(luz * 0.3);
      verso.style.opacity = String(luz * 0.24);
    });
    if (sombra.current) sombra.current.style.opacity = String(1 - p);
  }, []);

  const comecar = useCallback((dir: 1 | -1): boolean => {
    const alvo = pag + dir * passo;
    if (alvo < 0 || alvo > limite || !palco.current || virada.current) return false;
    const copia = (i: number) => lugares.current.get(i)?.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
    const iFrente = duplo ? (dir > 0 ? pag + 1 : pag - 1) : dir > 0 ? pag : pag - 1;
    const iVerso = duplo ? (dir > 0 ? pag + 2 : pag) : -1;
    const div = (classe: string) => Object.assign(document.createElement("div"), { className: classe });
    const folha = div(css.virando);
    folha.setAttribute("aria-hidden", "true");
    folha.inert = true;
    const largura = palco.current.clientWidth / passo;
    const w = largura / SEGMENTOS;
    const segs: Virada["segs"] = [];
    let pai: HTMLElement = folha;
    for (let k = 0; k < SEGMENTOS; k++) {
      const s = div(css.seg), frente = div(css.frente), verso = div(css.verso), sf = div(css.som), sv = div(css.som);
      s.style.cssText = `width:${w}px;left:${k ? w : 0}px`;
      const a = copia(iFrente), b = iVerso >= 0 ? copia(iVerso) : undefined;
      if (a) { a.style.left = `${-k * w}px`; frente.append(a); }
      if (b) { b.style.left = `${-(largura - (k + 1) * w) + 2.5}px`; verso.append(b); }
      frente.append(sf);
      verso.append(sv);
      s.append(frente, verso);
      pai.append(s);
      pai = s;
      segs.push([s, sf, sv]);
    }
    virada.current = { dir, p: dir > 0 ? 0 : 1, folha, segs };
    dobrar(dir > 0 ? 0 : 1);
    palco.current.append(folha);
    flushSync(() => setCena(duplo ? (dir > 0 ? { e: pag, d: pag + 3 } : { e: pag - 2, d: pag + 1 }) : { e: -1, d: dir > 0 ? pag + 1 : pag }));
    return true;
  }, [pag, passo, limite, duplo, dobrar]);

  const soltar = useCallback((alvo: 0 | 1, ms: number) => {
    const v = virada.current;
    if (!v) return;
    ocupado.current = true;
    const de = v.p, t0 = performance.now();
    const quadro = (t: number) => {
      const x = Math.max(0, Math.min(1, (t - t0) / ms));
      dobrar(de + (alvo - de) * (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2));
      if (x < 1) return void requestAnimationFrame(quadro);
      const virou = v.dir > 0 ? alvo === 1 : alvo === 0;
      flushSync(() => {
        if (virou) setPag(pag + v.dir * passo);
        setCena(null);
      });
      v.folha.remove();
      virada.current = null;
      if (sombra.current) sombra.current.style.opacity = "0";
      ocupado.current = false;
    };
    requestAnimationFrame(quadro);
  }, [dobrar, pag, passo]);

  const ir = useCallback((i: number) => {
    if (ocupado.current || virada.current || i < 0) return;
    const alvo = Math.min(i, limite) - (duplo ? Math.min(i, limite) % 2 : 0);
    if (alvo === pag) return;
    // vizinha: vira a folha; longe: vai direto
    if (semMovimento() || Math.abs(alvo - pag) > passo) return setPag(alvo);
    const dir = alvo > pag ? 1 : -1;
    if (comecar(dir)) soltar(dir > 0 ? 1 : 0, 620);
  }, [comecar, duplo, limite, pag, passo, soltar]);

  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => {
      if (painel || (ev.target as HTMLElement).matches?.("input,textarea,select")) return;
      if (ev.key === "ArrowRight") ir(pag + passo);
      if (ev.key === "ArrowLeft") ir(pag - passo);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ir, pag, passo, painel]);

  /* ───────── colar ───────── */
  const colar = (c: Omit<Colado, "id" | "x" | "y" | "r">) => {
    const alvo = folhas[duplo && ladoEdicao==="d" && pag + 1 < total ? pag + 1 : pag];
    const chave = `${ano}:${alvo.id}`;
    const antes = prefs.colados?.[chave] ?? [];
    if (antes.length >= MAX_COLADOS) return;
    const id = novoId();
    setNovo(id);
    if (c.tipo === "texto" || c.tipo === "bilhete" || c.tipo === "foto") setSelecionado(id);
    salvar({ colados: { ...prefs.colados, [chave]: [...antes, { ...c, id, x: 40 + Math.random() * 24, y: 52 + Math.random() * 16, r: Math.round((Math.random() * 2 - 1) * (c.tipo === "bilhete" ? 5 : 16)) }] } });
  };
  const editarColado = (id:string, alteracao:Partial<Colado> | "excluir" | "frente" | "fundo", agrupar?:string) => {
    const todos={...(usePerfil.getState().caderno?.colados??{})};
    const chave=Object.keys(todos).find(k=>todos[k].some(c=>c.id===id));
    if(!chave)return;
    const lista=todos[chave], item=lista.find(c=>c.id===id)!;
    todos[chave]=alteracao==="excluir"?lista.filter(c=>c.id!==id):alteracao==="frente"?[...lista.filter(c=>c.id!==id),item]:alteracao==="fundo"?[item,...lista.filter(c=>c.id!==id)]:lista.map(c=>c.id===id?{...c,...alteracao}:c);
    salvar({colados:todos},agrupar);
  };
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const elemento = selecionado ? Object.values(prefs.colados ?? {}).flat().find((c) => c.id === selecionado) : undefined;
  useEffect(() => { setSelecionado(null); }, [pag, colando]);
  const fotoAlvo = useRef<string | null>(null);
  const pedirFoto = (id: string | null) => { fotoAlvo.current = id; fotoJournalRef.current?.click(); };
  /** largou: grava a posição na folha onde caiu; fora do caderno, sai */
  const largar = (id: string, x: number, y: number) => {
    const todos = { ...(usePerfil.getState().caderno?.colados ?? {}) };
    const chave = Object.keys(todos).find((k) => todos[k].some((c) => c.id === id));
    if (!chave) return;
    const item = todos[chave].find((c) => c.id === id)!;
    todos[chave] = todos[chave].filter((c) => c.id !== id);
    for (const i of [e, d]) {
      const r = lugares.current.get(i)?.getBoundingClientRect();
      if (!r || !folhas[i] || x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const k = `${ano}:${folhas[i].id}`;
      todos[k] = [...(todos[k] ?? []), { ...item, x: Math.round(((x - r.left) / r.width) * 1000) / 10, y: Math.round(((y - r.top) / r.height) * 1000) / 10 }];
      break;
    }
    for (const k of Object.keys(todos)) if (!todos[k].length) delete todos[k];
    salvar({ colados: todos });
  };

  /* ───────── dedo ───────── */
  const gesto = useRef<null | { x: number; y: number; dx: number; virando: boolean; item?: HTMLElement }>(null);
  const moveu = useRef(false);
  const jaEra = useRef(false);
  const toques = useRef(new Map<number, { x: number; y: number }>());
  /** esticar, girar ou apertar com dois dedos o item escolhido */
  const alca = useRef<null | { modo: "canto" | "girar" | "pinca"; id: string; el: HTMLElement; pgW: number; t0: number; r0: number; cx: number; cy: number; d0: number; a0: number; t?: number; r?: number }>(null);
  const achar = (id: string) => Object.values(usePerfil.getState().caderno?.colados ?? {}).flat().find((c) => c.id === id);
  const comecarAlca = (modo: "canto" | "girar" | "pinca", ev: ToqueReact) => {
    const id = selecionado;
    const el = id ? palco.current?.querySelector<HTMLElement>(`[data-colado="${id}"]`) : null;
    if (!id || !el) return false;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const pts = [...toques.current.values()];
    const pgW = el.parentElement?.clientWidth || 1;
    alca.current = {
      modo, id, el, pgW, cx, cy,
      t0: (el.offsetWidth / pgW) * 100,
      r0: Number(el.dataset.r) || 0,
      d0: modo === "pinca" ? Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1 : Math.hypot(ev.clientX - cx, ev.clientY - cy) || 1,
      a0: modo === "pinca" ? Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) : Math.atan2(ev.clientY - cy, ev.clientX - cx),
    };
    gesto.current = null;
    moveu.current = true;
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { /* o toque já acabou */ }
    return true;
  };
  const aplicarAlca = (a: NonNullable<typeof alca.current>, ev: ToqueReact) => {
    let t = a.t0, r = a.r0;
    if (a.modo === "pinca") {
      const pts = [...toques.current.values()];
      if (pts.length < 2) return;
      t = (a.t0 * Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)) / a.d0;
      r = a.r0 + ((Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) - a.a0) * 180) / Math.PI;
    } else if (a.modo === "canto") {
      t = (a.t0 * Math.hypot(ev.clientX - a.cx, ev.clientY - a.cy)) / a.d0;
    } else {
      r = a.r0 + ((Math.atan2(ev.clientY - a.cy, ev.clientX - a.cx) - a.a0) * 180) / Math.PI;
      const perto = Math.round(r / 45) * 45;
      if (Math.abs(r - perto) < 4) r = perto;
    }
    t = Math.max(6, Math.min(95, t));
    r = ((((r + 180) % 360) + 360) % 360) - 180;
    if (a.modo !== "girar") { a.el.style.width = `${t}cqw`; a.t = t; }
    if (a.modo !== "canto") { a.el.style.rotate = `${r}deg`; a.r = r; }
  };
  const descer = (ev: ToqueReact) => {
    toques.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    moveu.current = false;
    if (colando && selecionado && !alca.current && toques.current.size === 2) { comecarAlca("pinca", ev); return; }
    if (alca.current) return;
    if (ocupado.current || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    const alvo = ev.target as HTMLElement;
    const pega = colando ? alvo.closest<HTMLElement>("[data-alca]") : null;
    if (pega && selecionado) { comecarAlca(pega.dataset.alca === "girar" ? "girar" : "canto", ev); return; }
    const item = colando ? alvo.closest<HTMLElement>("[data-colado]") : null;
    if (item) { jaEra.current = item.dataset.colado === selecionado; setSelecionado(item.dataset.colado ?? null); }
    gesto.current = { x: ev.clientX, y: ev.clientY, dx: 0, virando: false, item: item ?? undefined };
  };
  const mover = (ev: ToqueReact) => {
    if (toques.current.has(ev.pointerId)) toques.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (alca.current) { aplicarAlca(alca.current, ev); return; }
    const g = gesto.current;
    if (!g || ocupado.current) return;
    g.dx = ev.clientX - g.x;
    const dy = ev.clientY - g.y;
    if (g.item) {
      if (!moveu.current) ev.currentTarget.setPointerCapture(ev.pointerId);
      moveu.current = true;
      g.item.style.marginLeft = `${g.dx}px`;
      g.item.style.marginTop = `${dy}px`;
      return;
    }
    if (!g.virando) {
      if (Math.abs(g.dx) < 9 || Math.abs(g.dx) < Math.abs(dy)) return;
      if (semMovimento() || !comecar(g.dx < 0 ? 1 : -1)) { if (!semMovimento()) gesto.current = null; return; }
      ev.currentTarget.setPointerCapture(ev.pointerId);
      g.virando = moveu.current = true;
    }
    const w = (palco.current?.clientWidth ?? 600) * 1.05;
    dobrar(virada.current!.dir > 0 ? -g.dx / w : 1 - g.dx / w);
  };
  const subir = (ev: ToqueReact) => {
    toques.current.delete(ev.pointerId);
    const a = alca.current;
    if (a) {
      if (a.modo === "pinca" && toques.current.size >= 2) return;
      alca.current = null;
      gesto.current = null;
      if (ev.type !== "pointercancel" && (a.t !== undefined || a.r !== undefined)) editarColado(a.id, { ...(a.t !== undefined ? { tamanho: Math.round(a.t * 10) / 10 } : {}), ...(a.r !== undefined ? { r: Math.round(a.r) } : {}) });
      return;
    }
    const g = gesto.current;
    gesto.current = null;
    if (!g) return;
    if (g.item) {
      if (!moveu.current) return;
      const r = g.item.getBoundingClientRect();
      const id = g.item.dataset.colado!;
      g.item.style.marginLeft = g.item.style.marginTop = "";
      setNovo(undefined);
      if (ev.type !== "pointercancel") largar(id, r.left + r.width / 2, r.top + r.height / 2);
      return;
    }
    const v = virada.current;
    if (g.virando && v) return soltar(v.dir > 0 ? (v.p > 0.2 && ev.type !== "pointercancel" ? 1 : 0) : v.p < 0.8 && ev.type !== "pointercancel" ? 0 : 1, 420);
    if (semMovimento() && Math.abs(g.dx) > 50) ir(pag + (g.dx < 0 ? passo : -passo));
  };

  const acoes = useRef<NonNullable<Contexto["acoes"]>>(null!);
  acoes.current = {
    livro: (l) => setPainel({ tipo: "livro", id: l.id }),
    favorito: (mes) => setPainel({ tipo: "favorito", mes }),
    proximas: () => setPainel({ tipo: "proximas" }),
    editar: (id) => setPainel({ tipo: "pagina-editar", id }),
  };
  const metaPropria = usePerfil((st) => st.meta);
  const meta = visita ? visita.meta : metaPropria;
  // no sumário, os meses viram uma linha só, e as partes dos lidos e dos quero ler também
  const sumario = useMemo(() => {
    const grupo: Record<string, string> = { livro: "páginas dos livros", mes: "os meses", lidos: "livros lidos", proximas: "quero ler" };
    const vistos = new Set<string>();
    return folhas.flatMap((f, i) => {
      if (f.id.startsWith("rosto")) return [];
      if (f.tipo !== "journal" && grupo[f.tipo]) {
        if (vistos.has(f.tipo)) return [];
        vistos.add(f.tipo);
        return [{ id: f.id, nome: grupo[f.tipo], pagina: i + 1 }];
      }
      return [{ id: f.id, nome: f.tipo === "journal" ? f.pagina.titulo : nomeDaFolha(f.id), pagina: i + 1 }];
    });
  }, [folhas]);
  const ctx = useMemo<Contexto>(() => ({
    ano, nome, livros, leituras, prefs, meta, sumario,
    selecionado: colando ? selecionado ?? undefined : undefined,
    acoes: visita ? undefined : {
      livro: (l) => acoes.current.livro(l),
      favorito: (m) => acoes.current.favorito(m),
      proximas: () => acoes.current.proximas(),
      editar: (id) => acoes.current.editar(id),
      ir: (id) => setSaltar(id),
    },
  }), [ano, nome, livros, leituras, prefs, colando, selecionado, meta, sumario, visita]);

  const prefsCapa = capaDoAno(prefs, ano);
  const capa = capaDe(prefsCapa.capa);
  // virada do ano: oferece as páginas que a pessoa criou no ano anterior
  const anoAtual = String(new Date().getFullYear());
  const paginasAnteriores = prefs.paginas?.[String(Number(anoAtual) - 1)] ?? [];
  const oferecerPaginas = !visita && ano === anoAtual && prefs.paginas?.[anoAtual] === undefined && paginasAnteriores.length > 0;
  const responderOferta = (trazer: boolean) => salvar({ paginas: { ...prefs.paginas, [anoAtual]: trazer ? paginasParaOAnoNovo(paginasAnteriores, novoId) : [] } });
  const doPainel = painel?.tipo === "livro" ? livros.find((l) => l.id === painel.id) : undefined;
  const mesChave = painel?.tipo === "favorito" ? `${ano}-${String(painel.mes + 1).padStart(2, "0")}` : "";

  return (
    <div id="caderno-raiz" data-interface="caderno" data-editando={colando ? "sim" : "nao"} data-selecao={colando && elemento ? (elemento.tipo === "texto" || elemento.tipo === "bilhete" ? "alto" : "baixo") : "nao"} ref={raiz} className={`${css.raiz} ${FONTE_MAO} ${colando ? css.colando : ""}`}>
      <h1 className="sr-only">Caderno de leitura de {ano}</h1>
      <header className={css.topo}>
        <Voltar padrao={visita ? `/u/${visita.usuario}` : "/perfil"} rotulo="Perfil" className="inline-flex items-center" />
        <div className={css.tituloCaderno}><span>{visita ? `caderninho de ${nome.split(" ")[0]}` : "meu caderninho"}</span><small>{ano}</small></div>
        <span className={css.espacoTopo} aria-hidden />
      </header>

      <div className={css.meio}>
        {verCapa ? <div className="flex flex-col items-center gap-5 py-4"><button type="button" aria-label="Abrir o caderno" onClick={abrirCaderno} className="relative w-[min(66vw,320px)] aspect-[.68] overflow-hidden rounded-[6px_14px_14px_6px] shadow-[0_18px_30px_#0004,inset_6px_0_0_#0003]" style={{...panoCapa(prefsCapa,capa),containerType:"inline-size",width:"min(66vw, 320px, calc((100dvh - 190px) * .68))"}}><span aria-hidden className="absolute inset-y-0 right-[9%] w-[3.2%] bg-[#2b1a2b] shadow-[0_0_0_1px_#0003]"/><span className="absolute left-[14%] right-[20%] -rotate-1 px-4 py-5 text-center text-xl leading-tight shadow-[0_2px_4px_#0003]" style={estiloEtiqueta(prefsCapa)}>{textoEtiqueta(prefsCapa, ano).nome}{textoEtiqueta(prefsCapa, ano).sub ? <small className="mt-2 block text-base font-light">{textoEtiqueta(prefsCapa, ano).sub}</small> : null}</span><ItensCapa itens={prefsCapa.capaItens} /></button></div>:null}

        <div
          ref={palco}
          className={css.livro}
          hidden={verCapa}
          data-duplo={duplo ? "sim" : "nao"}
          style={{ "--n": passo } as CSSProperties}
          onPointerDown={descer}
          onPointerMove={mover}
          onPointerUp={subir}
          onPointerCancel={subir}
          onDragStart={(ev) => ev.preventDefault()}
          onClickCapture={(ev) => {
            const alvo = ev.target as HTMLElement;
            if (moveu.current) { ev.preventDefault(); ev.stopPropagation(); moveu.current = false; return; }
            if (!colando) return;
            const item = alvo.closest<HTMLElement>("[data-colado]");
            if (alvo.closest("[data-alca]")) { ev.preventDefault(); ev.stopPropagation(); return; }
            if (item) {
              ev.preventDefault(); ev.stopPropagation();
              const c = achar(item.dataset.colado ?? "");
              if (c && c.tipo === "foto" && !c.imagem && jaEra.current) pedirFoto(c.id);
              return;
            }
            if (selecionado) { ev.preventDefault(); ev.stopPropagation(); setSelecionado(null); }
          }}
        >
          <div aria-hidden className={css.capaDura} style={pano(capa, prefsCapa.estampa)} />
          <div aria-hidden className={css.bloco} />
          {folhas.map((f, i) => {
            const perto = i === e || i === d || (i >= pag - passo && i <= pag + 2 * passo - 1);
            if (!perto) return null;
            const lado = i === d ? "d" : i === e ? "e" : undefined;
            return (
              <div key={f.id} ref={(el) => { if (el) lugares.current.set(i, el); else lugares.current.delete(i); }} className={css.lugar} data-lado={lado} inert={!lado} onDoubleClick={()=>{if(!visita&&f.tipo==="journal"){setPainel({tipo:"pagina-editar",id:f.id});setLadoEdicao(lado==="e"?"e":"d");}}}>
                <FolhaCaderno f={f} ctx={ctx} novo={novo} />
              </div>
            );
          })}
          <div ref={sombra} aria-hidden className={css.sombra} />
          <div aria-hidden className={css.aro} />
          {abrindo ? (
            <div aria-hidden className={css.fechado} style={{ ...panoCapa(prefsCapa, capa), containerType: "inline-size" }} onAnimationEnd={() => setAbrindo(false)}>
              <span className={css.etiqueta} style={estiloEtiqueta(prefsCapa)}>{textoEtiqueta(prefsCapa, ano).nome}{textoEtiqueta(prefsCapa, ano).sub ? <b>{textoEtiqueta(prefsCapa, ano).sub}</b> : null}</span>
              <ItensCapa itens={prefsCapa.capaItens} />
            </div>
          ) : null}
        </div>
      </div>

      <input ref={fotoJournalRef} type="file" accept="image/*" hidden onChange={async e=>{const file=e.target.files?.[0];e.target.value="";if(!file||enviandoFoto)return;const alvo=fotoAlvo.current;fotoAlvo.current=null;setEnviandoFoto(true);try{const url=await reduzirImagem(file,900).then(subirImagem);if(!url)throw new Error("upload");if(alvo)editarColado(alvo,{imagem:url});else colar({tipo:"foto",cor:"#fffaf0",imagem:url,moldura:"polaroid"});}catch{void avisar("não foi possível adicionar a foto.");}finally{setEnviandoFoto(false);}}}/>
      {oferecerPaginas && !colando ? (
        <div className="mx-3.5 flex max-w-[416px] flex-wrap items-center justify-center gap-2 rounded-2xl bg-[#f1dfa0] px-4 py-2.5 text-center text-[13px] font-semibold text-[#4d2031]">
          <span>ano novo, caderno novo. trazer suas páginas de {Number(anoAtual) - 1}?</span>
          <button type="button" className="min-h-9 rounded-full bg-[#75132c] px-4 text-[#fff4e5]" onClick={() => responderOferta(true)}>trazer</button>
          <button type="button" className="min-h-9 px-3 underline" onClick={() => responderOferta(false)}>começar do zero</button>
        </div>
      ) : null}
      <div data-rodape-acao className={colando ? css.barra : css.painelFerramentas}>
        {colando ? (
          <>
            <button type="button" className={css.p} onClick={() => setColando(false)}>pronto</button>
            <div className="flex gap-2" data-revisao={revisao}><button type="button" aria-label="Desfazer" title="Desfazer" disabled={!historico.current.antes.length} className="disabled:opacity-30" onClick={()=>voltarEdicao()}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10"/></svg></button><button type="button" aria-label="Refazer" title="Refazer" disabled={!historico.current.depois.length} className="disabled:opacity-30" onClick={()=>voltarEdicao(true)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10"/></svg></button></div>
            {folhas[duplo && ladoEdicao === "d" && pag + 1 < total ? pag + 1 : pag]?.tipo === "journal" ? <button type="button" onClick={() => {const f=folhas[duplo && ladoEdicao === "d" && pag + 1 < total ? pag + 1 : pag];if(f)setPainel({tipo:"pagina-editar",id:f.id});}} className="rounded-full border border-bordo/30 px-3 text-xs font-semibold">Conteúdo</button> : null}
            {duplo && pag+1<total && <select aria-label="Página para decorar" value={ladoEdicao} onChange={e=>setLadoEdicao(e.target.value as "e"|"d")} className="text-xs bg-transparent"><option value="e">Esquerda</option><option value="d">Direita</option></select>}
            {elemento ? <BarraDoItem c={elemento} editar={(alt, agrupar) => editarColado(elemento.id, alt, agrupar)} pedirFoto={() => pedirFoto(elemento.id)} enviando={enviandoFoto} fechar={() => setSelecionado(null)} excluir={() => { editarColado(elemento.id, "excluir"); setSelecionado(null); }} /> : null}
            <div hidden={!bandeja || !!elemento} className="w-full min-w-0 basis-full order-last rounded-t-2xl bg-creme-quente px-3 pb-3 pt-2 shadow-[0_-6px_16px_#0002]">
              <div className="mb-2 flex gap-1.5 overflow-x-auto lg:mx-auto lg:max-w-[640px]" role="tablist" aria-label="Papelaria">
                {([["adesivos","Adesivos"],["papelaria","Papelaria"],["texto","Texto"],["fotos","Fotos"]] as const).map(([id,t])=><button key={id} type="button" role="tab" aria-selected={aba===id} onClick={()=>setAba(id)} className={`h-8 flex-none rounded-full px-3 text-xs font-semibold ${aba===id?"bg-bordo text-creme":"bg-black/5 text-bordo"}`}>{t}</button>)}
              </div>
              <div key={aba} className="flex h-[22dvh] min-h-[130px] items-start gap-3 overflow-y-auto pt-1 lg:mx-auto lg:max-w-[640px]">
                {aba==="adesivos"?<div className="grid w-full grid-cols-5 gap-3">{KIT.filter(k=>k.tipo==="estrela").map(k=><button key={k.nome} type="button" aria-label={`Colar ${k.nome}`} onClick={()=>colar({tipo:"estrela",cor:k.cor})} className="block"><AdesivoJournal id="estrela" cor={k.cor}/></button>)}{ADESIVOS.map(a=><button key={a.id} type="button" aria-label={`Colar ${a.nome}`} onClick={()=>colar({tipo:"adesivo",cor:a.cor,texto:a.id})} className="block"><AdesivoJournal id={a.id}/></button>)}</div>:null}
                {aba==="papelaria"?<div className="w-full space-y-4"><div className="w-full"><p className="mb-2 text-[12px] text-cinza">escolha a cor do post-it</p><div className="flex flex-wrap gap-3">{CORES_POSTIT.map(p=><button key={p.cor} type="button" aria-label={`Colar post-it ${p.nome}`} onClick={()=>colar({tipo:"bilhete",cor:p.cor,texto:"escreva aqui"})} className="size-14 rounded-[3px] shadow-[0_2px_5px_#3a2a1840]" style={{background:p.cor,rotate:"-3deg"}}/>)}</div></div><p className="text-[12px] text-cinza">fitas</p><div className="grid w-full grid-cols-3 gap-x-3 gap-y-3">{WASHIS.flatMap(w=>CORES_WASHI.slice(0,w.id==="liso"?6:3).map(c=><button key={w.id+c} type="button" aria-label={`Colar fita ${w.nome}`} onClick={()=>colar({tipo:"fita",cor:c,texto:w.id==="liso"?undefined:w.id})} className="h-6 opacity-90" style={{...washiFundo(w.id,c),clipPath:"polygon(0 0,4% 25%,0 50%,4% 75%,0 100%,100% 100%,96% 75%,100% 50%,96% 25%,100% 0)"}}/>))}</div></div>:null}


                {aba==="texto"?<button type="button" className="rounded-lg bg-black/5 px-4 py-3 text-sm font-semibold text-bordo" onClick={()=>colar({tipo:"texto",cor:"#75132c",texto:"Seu texto aqui"})}>+ texto à mão</button>:null}
                {aba==="fotos"?<div className="w-full"><p className="mb-2 text-[12px] text-cinza">escolha o formato e depois coloque a foto dentro</p><div className="grid grid-cols-4 gap-3">{MOLDURAS.map(m=><button key={m.id} type="button" aria-label={`Colar moldura ${m.nome}`} onClick={()=>colar({tipo:"foto",cor:"#fffaf0",moldura:m.id})} className="flex flex-col items-center gap-1.5 text-[11px] text-bordo"><span className="block w-[52px]" style={{containerType:"inline-size"}}><ItemColado c={{id:"previa",tipo:"foto",cor:"#fffaf0",x:0,y:0,r:0,moldura:m.id}}/></span>{m.nome}</button>)}</div></div>:null}
              </div>
              <p className="mt-1.5 text-[11px] text-cinza lg:mx-auto lg:max-w-[640px]">toque para colar · arraste para mover · dois dedos giram e esticam</p>
            </div>
          </>
        ) : (
          <>
            <nav aria-label="Ferramentas do caderno" className={css.ferramentas}>
              <div className={css.folhear}>
                <button type="button" aria-label={pag === 0 ? "Voltar à capa" : "Folha anterior"} disabled={verCapa} onClick={() => { if (pag === 0) setVerCapa(true); else ir(pag - passo); }}><IconeCaderno nome="esquerda"/></button>
                <span aria-live="polite">{verCapa ? "Capa" : duplo && pag+1<total ? `${pag+1}–${pag+2} de ${total}` : `${pag+1} de ${total}`}</span>
                <button type="button" aria-label={verCapa ? "Abrir o caderno" : "Próxima folha"} disabled={!verCapa && pag + passo > limite} onClick={() => verCapa ? abrirCaderno() : ir(pag + passo)}><IconeCaderno nome="direita"/></button>
              </div>
              {visita ? <div className="flex items-center justify-center gap-3 py-2">
                <label className="text-sm font-semibold text-bordo">ano <select className="ml-2 rounded-full border border-linha bg-creme px-3 py-1" value={ano} onChange={ev => { setAno(ev.target.value); setPag(0); setVerCapa(true); }}>{anos.map(a => <option key={a} value={a}>{a}</option>)}</select></label>
              </div> : <div className={css.acoesCaderno}>
                <button type="button" onClick={() => setPainel({tipo:"indice"})}><IconeCaderno nome="paginas"/><span>Páginas</span></button>
                <button type="button" className={css.acaoPrincipal} onClick={() => verCapa ? abrirCaderno() : setColando(true)}><IconeCaderno nome={verCapa?"livro":"decorar"}/><span>{verCapa?"Abrir":"Decorar"}</span></button>
                <button type="button" onClick={() => setPainel({tipo:"aparencia"})}><IconeCaderno nome="aparencia"/><span>Aparência</span></button>
                <button type="button" onClick={() => setPainel({tipo:"compartilhar"})}><IconeCaderno nome="compartilhar"/><span>Compartilhar</span></button>
              </div>}
            </nav>
          </>
        )}
      </div>
      

      {painel?.tipo === "paginas" || painel?.tipo === "pagina-editar" ? <GerenciarJournal abaInicial="paginas" key={painel.tipo==="pagina-editar"?painel.id:painel.tipo} inicial={painel.tipo==="pagina-editar"?painel.id:undefined} ano={ano} folhas={todasFolhas} prefs={prefs} livros={livros} salvar={salvar} fechar={()=>setPainel(null)} abrir={id=>{const i=folhas.findIndex(f=>f.id===id);if(i>=0){setPag(i);setLadoEdicao(i%2===0?"e":"d");}setVerCapa(false);setPainel(null);}} /> : null}
      {painel?.tipo === "abertura" ? <EscolherAbertura ano={ano} prefs={prefs} salvar={salvar} fechar={() => setPainel(null)} ver={(id) => { setVerCapa(false); setSaltar(id); }} /> : null}
      {painel?.tipo === "modelos" ? <ModelosPagina ano={ano} folhas={folhas} atual={folhas[duplo&&ladoEdicao==="d"&&pag+1<total?pag+1:pag]} prefs={prefs} livros={livros} salvar={salvar} fechar={()=>setPainel(null)} saltar={id=>{setVerCapa(false);setSaltar(id);}} editar={id=>setPainel({tipo:"pagina-editar",id})} /> : null}
      {painel?.tipo === "indice" ? <IndiceCaderno ano={ano} anos={anos} mudarAno={a => { setAno(a); setPag(0); }} folhas={folhas} leituras={leituras} livros={livros} abrirLivro={visita ? undefined : id => setPainel({tipo:"livro",id})} prefs={prefs} pag={pag} duplo={duplo} abrir={i => { setVerCapa(false); setPag(i); setLadoEdicao(i % 2 === 0 && duplo ? "e" : "d"); setPainel(null); }} acao={tipo => setPainel({tipo})} fechar={() => setPainel(null)} /> : null}
      {painel?.tipo === "aparencia" ? <Gaveta titulo="Aparência" fechar={() => setPainel(null)}>
        <div className="grid grid-cols-2 gap-3">
          <AzulejoCaderno titulo="Capa" descricao="Cor, estampa e nome" cor="#e8d5dc" icone="livro" aoClicar={() => { if (ano !== anoAtual) { setAno(anoAtual); setPag(0); setVerCapa(true); } setPainel({tipo:"personalizar"}); }}/>
          <AzulejoCaderno titulo="Papel" descricao="Textura das folhas" cor="#dbe1f0" icone="papel" aoClicar={() => setPainel({tipo:"papel"})}/>
          <AzulejoCaderno titulo="Abertura" descricao="Primeiras páginas" cor="#f1dfa0" icone="paginas" aoClicar={() => setPainel({tipo:"abertura"})}/>
          <AzulejoCaderno titulo="Ver capa" descricao="Fechar o caderno" cor="#dce4ce" icone="livro" aoClicar={() => { setVerCapa(true); setColando(false); setPainel(null); }}/>
        </div>
      </Gaveta> : null}
      {painel?.tipo === "compartilhar" ? <Gaveta titulo="Compartilhar" fechar={() => setPainel(null)}>
        {!verCapa ? <><p className="mb-3 text-sm font-semibold text-ameixa">Salvar ou compartilhar uma página</p><div className="grid grid-cols-2 gap-3">
          <AzulejoCaderno titulo={duplo&&pag+1<total?"Esquerda":"Página atual"} descricao={`Página ${pag+1}`} cor="#e8d5dc" icone="papel" desativado={exportando} aoClicar={() => void exportarPagina(pag)}/>
          {duplo&&pag+1<total ? <AzulejoCaderno titulo="Direita" descricao={`Página ${pag+2}`} cor="#dbe1f0" icone="papel" desativado={exportando} aoClicar={() => void exportarPagina(pag+1)}/> : null}
        </div>{exportando ? <p role="status" className="mt-2 text-sm text-cinza">Gerando imagem…</p> : null}</> : null}
        <button type="button" onClick={() => void gerarPdf()} disabled={gerandoPdf} className="mt-4 flex min-h-12 w-full items-center gap-3 rounded-2xl border border-linha p-3 text-left text-bordo disabled:opacity-50"><IconeCaderno nome="pdf"/><span className="font-semibold">{gerandoPdf?"Gerando PDF…":"Salvar caderno em PDF"}</span></button>
        <div className="mt-6 rounded-2xl bg-[#e8d5dc] p-4 text-[#75132c]">
          <label className="flex items-center justify-between gap-3 text-sm font-semibold"><span>Mostrar no meu perfil</span><input type="checkbox" role="switch" checked={cadernoPublico(prefs)} onChange={e => atualizar({caderno:{...(usePerfil.getState().caderno??{}),publico:e.target.checked}})} className="size-5 accent-[#75132c]"/></label>
          <p className="mt-2 text-xs leading-relaxed">{cadernoPublico(prefs)?"Quem visita seu perfil pode ver o caderninho.":"Seu caderninho está visível só para você."} As anotações e a sua carta para você continuam só suas.</p>
        </div>
      </Gaveta> : null}
      {painel?.tipo === "papel" ? <EscolhaDePapel prefs={prefs} salvar={salvar} fechar={() => setPainel(null)} /> : null}
      {painel?.tipo === "personalizar" ? <Personalizar prefs={prefs} salvar={salvar} fechar={() => setPainel(null)} /> : null}
      {painel?.tipo === "proximas" ? <Prioridades prefs={prefs} salvar={salvar} fechar={() => setPainel(null)} /> : null}
      {doPainel ? <DoLivro key={doPainel.id} l={doPainel} prefs={prefs} salvar={salvar} fechar={() => setPainel(null)} verPagina={folhas.some(f => f.id === `livro:${doPainel.id}`) ? () => { setPainel(null); setVerCapa(false); setSaltar(`livro:${doPainel.id}`); } : undefined} /> : null}
      {painel?.tipo === "favorito" ? (
        <EscolherFavorito
          mes={painel.mes}
          ano={ano}
          opcoes={leiturasDoMes(leituras, painel.mes).map((l) => l.livro)}
          atual={prefs.favoritos?.[mesChave]}
          salvar={(id) => {
            const f = { ...(prefs.favoritos ?? {}) };
            if (id) f[mesChave] = id;
            else delete f[mesChave];
            salvar({ favoritos: f });
            setPainel(null);
          }}
          fechar={() => setPainel(null)}
        />
      ) : null}

      {/* PDF: as folhas ficam fora da tela só enquanto o arquivo é montado */}
      {imprimir ? createPortal(
        <div ref={palcoPdf} aria-hidden className={FONTE_MAO} style={{ position: "fixed", left: -10000, top: 0, pointerEvents: "none" }}>
          {folhas.map((f) => <div key={f.id} style={{ width: 488, height: 790, background: "#f8f2e6", position: "relative", overflow: "hidden" }}><div style={{ position: "absolute", inset: 0 }}><FolhaCaderno f={f} ctx={{ ...ctx, acoes: undefined }} /></div></div>)}
        </div>,
        document.body,
      ) : null}
    </div>
  );
}

const Mini = ({ l, w }: { l: LivroSalvo; w: string }) => <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className={w} carregarLogo />;


const TINTAS = ["#75132c", "#d898a9", "#c9973a", "#59634f", "#5f73ad", "#f1dfa0", "#38252c"];
const ROTULO_ITEM: Record<Colado["tipo"], string> = { estrela: "estrela", fita: "fita", adesivo: "adesivo", bilhete: "post-it", simbolo: "símbolo", foto: "foto", texto: "texto" };
/** a barra pequena de edição: fica embaixo e deixa a página à vista */
function BarraDoItem({ c, editar, pedirFoto, enviando, fechar, excluir }: { c: Colado; editar: (alt: Partial<Colado> | "frente" | "fundo", agrupar?: string) => void; pedirFoto: () => void; enviando: boolean; fechar: () => void; excluir: () => void }) {
  const mini = "h-8 rounded-full border border-bordo/30 px-3 text-[12px] font-semibold text-bordo";
  const bolinha = (cor: string, nome: string) => <button key={cor} type="button" aria-label={nome} aria-pressed={c.cor === cor} onClick={() => editar({ cor })} className="size-8 flex-none rounded-full border border-linha" style={{ background: cor, outline: c.cor === cor ? "2px solid #75132c" : undefined, outlineOffset: 2 }} />;
  return (
    <div className="order-last w-full min-w-0 basis-full rounded-t-2xl bg-creme-quente px-3 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-6px_16px_#0002]">
      <div className="mb-2 flex items-center gap-1.5">
        <span className="mr-auto text-[12px] font-semibold tracking-wide text-bordo uppercase">{ROTULO_ITEM[c.tipo]}</span>
        <button type="button" className={mini} onClick={() => editar("frente")}>à frente</button>
        <button type="button" className={mini} onClick={() => editar("fundo")}>atrás</button>
        <button type="button" aria-label="Excluir" onClick={excluir} className="grid size-8 place-items-center rounded-full border border-bordo/30 text-bordo"><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg></button>
        <button type="button" onClick={fechar} className="h-8 rounded-full bg-bordo px-3.5 text-[12px] font-semibold text-creme">ok</button>
      </div>
      {c.tipo === "texto" || c.tipo === "bilhete" ? <textarea aria-label="Texto" rows={2} maxLength={c.tipo === "bilhete" ? 120 : 300} value={c.texto ?? ""} onChange={(ev) => editar({ texto: ev.target.value }, `texto:${c.id}`)} className={`${CAMPO} mb-2 resize-none py-2 text-[15px]`} /> : null}
      {c.tipo === "foto" && !c.imagem?.startsWith("/celebracoes/") ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" disabled={enviando} onClick={pedirFoto} className="h-9 rounded-full bg-bordo px-4 text-[13px] font-semibold text-creme disabled:opacity-40">{enviando ? "Enviando…" : c.imagem ? "trocar foto" : "adicionar foto"}</button>
          <span className="ml-auto flex items-center gap-1.5" role="group" aria-label="Formato da foto">
            {MOLDURAS.map((m) => <button key={m.id} type="button" aria-label={`Formato ${m.nome}`} aria-pressed={(c.moldura ?? "quadrada") === m.id} onClick={() => editar({ moldura: m.id as MolduraFoto })} className="grid size-10 place-items-center rounded-full border border-bordo/30 aria-pressed:border-bordo aria-pressed:bg-bordo/10 aria-pressed:ring-2 aria-pressed:ring-bordo"><span className="block w-[22px]" style={{ containerType: "inline-size" }}><ItemColado c={{ id: "previa", tipo: "foto", cor: "#fffaf0", x: 0, y: 0, r: 0, moldura: m.id }} /></span></button>)}
          </span>
        </div>
      ) : null}
      {c.tipo === "bilhete" ? <div className="flex items-center gap-2.5" role="group" aria-label="Cor do post-it">{CORES_POSTIT.map((p) => <button key={p.cor} type="button" aria-label={`Post-it ${p.nome}`} aria-pressed={c.cor === p.cor} onClick={() => editar({ cor: p.cor })} className="size-8 flex-none rounded-[4px] border border-linha" style={{ background: p.cor, outline: c.cor === p.cor ? "2px solid #75132c" : undefined, outlineOffset: 2 }} />)}</div> : null}
      {c.tipo !== "foto" && c.tipo !== "bilhete" ? <div className="flex items-center gap-2.5 overflow-x-auto" role="group" aria-label="Cor">{TINTAS.map((t) => bolinha(t, `Cor ${t}`))}</div> : null}
    </div>
  );
}

/* ───────── painéis ───────── */

function Gaveta({ titulo, fechar, children }: { titulo: string; fechar: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const t = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, [fechar]);
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-end bg-[#38252C]/40 lg:items-stretch" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div role="dialog" aria-modal="true" aria-label={titulo} className="flex max-h-[86dvh] w-full flex-col rounded-t-[18px] bg-creme pb-[env(safe-area-inset-bottom)] lg:h-full lg:max-h-none lg:max-w-[400px] lg:rounded-none shadow-[-20px_0_40px_-30px_rgba(0,0,0,.5)]">
        <div className="flex items-center justify-between border-b border-linha px-5 py-4">
          <h2 className="text-[20px] font-medium tracking-[-.02em] text-ameixa">{titulo}</h2>
          <button type="button" onClick={fechar} className="h-10 px-2 text-[13px] font-semibold text-bordo">
            Fechar
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

const CAMPO = "w-full rounded-[10px] border border-linha bg-creme-quente px-3 text-[16px] text-ameixa outline-none focus:border-bordo";
const BOTAO = "min-h-11 rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-40";

/** escrever sobre o livro e trocar a foto */
function DoLivro({ l, prefs, salvar, fechar, verPagina }: { verPagina?: () => void; l: LivroSalvo; prefs: PreferenciasCaderno; salvar: (p: Partial<PreferenciasCaderno>) => void; fechar: () => void }) {
  const [texto, setTexto] = useState("");
  const [pagina, setPagina] = useState("");
  const [foto, setFoto] = useState<"" | "subindo" | "falhou">("");
  const minhas = prefs.anotacoes?.[l.id] ?? [];
  const atuais = () => usePerfil.getState().caderno ?? {};
  const gravar = (xs: typeof minhas) => {
    const resto = { ...atuais().anotacoes };
    delete resto[l.id];
    salvar({ anotacoes: xs.length ? { ...resto, [l.id]: xs } : resto });
  };
  async function trocar(arquivo?: File) {
    if (!arquivo) return;
    setFoto("subindo");
    const url = await reduzirImagem(arquivo, 900).then(subirImagem).catch(() => null);
    if (!url) return setFoto("falhou");
    salvar({ fotos: { ...atuais().fotos, [l.id]: url } });
    setFoto("");
  }
  return (
    <Gaveta titulo={tituloLimpo(l.titulo)} fechar={fechar}>
      <form onSubmit={(ev) => { ev.preventDefault(); const t = texto.trim(); if (!t) return; const p = Number(pagina); gravar([{ id: novoId(), texto: t, pagina: Number.isInteger(p) && p > 0 ? p : undefined, em: new Date().toISOString() }, ...minhas]); fechar(); }}>
        <textarea autoFocus value={texto} onChange={(ev) => setTexto(ev.target.value)} maxLength={1200} rows={4} aria-label="Anotação" placeholder="O que ficou dessa leitura?" className={`${CAMPO} resize-none py-3`} />
        <div className="mt-2 flex items-center justify-between gap-3">
          <input value={pagina} onChange={(ev) => setPagina(ev.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric" aria-label="Página" placeholder="página" className={`${CAMPO} h-11 max-w-[110px]`} />
          <button type="submit" disabled={!texto.trim()} className={BOTAO}>Escrever</button>
        </div>
      </form>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 border-t border-linha pt-3 text-[14px] font-semibold text-bordo">
        <label className="flex min-h-11 cursor-pointer items-center focus-within:underline">
          {foto === "subindo" ? "Colando a foto" : prefs.fotos?.[l.id] ? "Trocar a foto" : "Colar uma foto sua"}
          <input type="file" accept="image/*" disabled={foto === "subindo"} className="sr-only" onChange={(ev) => void trocar(ev.target.files?.[0])} />
        </label>
        {verPagina ? <button type="button" className="min-h-11" onClick={verPagina}>Ver a página deste livro</button> : null}
        {prefs.fotos?.[l.id] ? <button type="button" className="min-h-11" onClick={() => { const resto = { ...atuais().fotos }; delete resto[l.id]; salvar({ fotos: resto }); }}>Voltar para a capa</button> : null}
      </div>
      {foto === "falhou" ? <p role="alert" className="text-[13px] text-erro">Não consegui guardar a foto. Confira a conexão e tente de novo.</p> : null}
      {minhas.length ? (
        <ul className="mt-3 divide-y divide-linha border-t border-linha">
          {minhas.map((n) => (
            <li key={n.id} className="flex items-start gap-3 py-2.5 text-[14px] text-ameixa">
              <span className="min-w-0 flex-1 pt-2.5 break-words">{n.texto}{n.pagina ? <span className="text-cinza"> · p. {n.pagina}</span> : null}</span>
              <button type="button" onClick={() => gravar(minhas.filter((x) => x.id !== n.id))} className="min-h-11 text-[13px] text-cinza hover:text-bordo">apagar</button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-4 text-[12px] text-cinza">O que você escreve aqui aparece só no seu caderno.</p>
    </Gaveta>
  );
}

function Personalizar({ prefs, salvar, fechar }: { prefs: PreferenciasCaderno; salvar: (p: Partial<PreferenciasCaderno>) => void; fechar: () => void }) {
  const [nome, setNome] = useState(prefs.nome ?? "");
  const [sub, setSub] = useState(prefs.subtitulo ?? "");
  const atual = capaDe(prefs.capa).id;
  const [aba, setAba] = useState<"cor" | "foto" | "adesivos" | "etiqueta">("cor");
  const vivas: PreferenciasCaderno = { ...prefs, nome: nome.trim() || undefined, subtitulo: sub.trim() || undefined };
  const ano = String(new Date().getFullYear());
  /* ───── foto da galeria e coisas coladas na capa ───── */
  const [sel, setSel] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const alvoFoto = useRef<string | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const toques = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef<null | { x: number; y: number; item: HTMLElement; moveu: boolean }>(null);
  const alca = useRef<null | { modo: "canto" | "girar" | "pinca"; id: string; el: HTMLElement; pgW: number; t0: number; r0: number; cx: number; cy: number; d0: number; a0: number; t?: number; r?: number }>(null);
  const lista = () => usePerfil.getState().caderno?.capaItens ?? [];
  const gravar = (xs: Colado[]) => salvar({ capaItens: xs.length ? xs : undefined });
  const elemento = sel ? (prefs.capaItens ?? []).find((c) => c.id === sel) : undefined;
  const colarNaCapa = (c: Omit<Colado, "id" | "x" | "y" | "r">) => {
    const xs = lista();
    if (xs.length >= 20) return;
    const id = novoId();
    if (c.tipo === "texto" || c.tipo === "bilhete" || c.tipo === "foto") setSel(id);
    gravar([...xs, { ...c, id, x: 38 + Math.random() * 24, y: 38 + Math.random() * 24, r: Math.round((Math.random() * 2 - 1) * 14) }]);
  };
  const editar = (id: string, alt: Partial<Colado> | "frente" | "fundo") => {
    const xs = lista(), it = xs.find((c) => c.id === id);
    if (!it) return;
    gravar(alt === "frente" ? [...xs.filter((c) => c.id !== id), it] : alt === "fundo" ? [it, ...xs.filter((c) => c.id !== id)] : xs.map((c) => (c.id === id ? { ...c, ...alt } : c)));
  };
  const pedir = (alvo: string | null) => { alvoFoto.current = alvo; arquivo.current?.click(); };
  async function receber(f?: File) {
    if (!f || enviando) return;
    const alvo = alvoFoto.current;
    alvoFoto.current = null;
    setEnviando(true);
    try {
      const url = await reduzirImagem(f, alvo === "capa" ? 1100 : 900).then(subirImagem);
      if (!url) throw new Error("upload");
      if (alvo === "capa") salvar({ capaImagem: url });
      else if (alvo) editar(alvo, { imagem: url });
    } catch { void avisar("não foi possível adicionar a foto."); }
    finally { setEnviando(false); }
  }
  const comecar = (modo: "canto" | "girar" | "pinca", ev: ToqueReact) => {
    const el = sel ? caixa.current?.querySelector<HTMLElement>(`[data-colado="${sel}"]`) : null;
    if (!sel || !el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const pts = [...toques.current.values()];
    const pgW = caixa.current?.clientWidth || 1;
    alca.current = {
      modo, id: sel, el, pgW, cx, cy,
      t0: (el.offsetWidth / pgW) * 100, r0: Number(el.dataset.r) || 0,
      d0: modo === "pinca" ? Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1 : Math.hypot(ev.clientX - cx, ev.clientY - cy) || 1,
      a0: modo === "pinca" ? Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) : Math.atan2(ev.clientY - cy, ev.clientX - cx),
    };
    gesto.current = null;
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { /* o toque já acabou */ }
  };
  const aplicar = (a: NonNullable<typeof alca.current>, ev: ToqueReact) => {
    let t = a.t0, r = a.r0;
    if (a.modo === "pinca") {
      const pts = [...toques.current.values()];
      if (pts.length < 2) return;
      t = (a.t0 * Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)) / a.d0;
      r = a.r0 + ((Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) - a.a0) * 180) / Math.PI;
    } else if (a.modo === "canto") t = (a.t0 * Math.hypot(ev.clientX - a.cx, ev.clientY - a.cy)) / a.d0;
    else {
      r = a.r0 + ((Math.atan2(ev.clientY - a.cy, ev.clientX - a.cx) - a.a0) * 180) / Math.PI;
      const perto = Math.round(r / 45) * 45;
      if (Math.abs(r - perto) < 4) r = perto;
    }
    t = Math.max(6, Math.min(120, t));
    r = ((((r + 180) % 360) + 360) % 360) - 180;
    if (a.modo !== "girar") { a.el.style.width = `${t}cqw`; a.t = t; }
    if (a.modo !== "canto") { a.el.style.rotate = `${r}deg`; a.r = r; }
  };
  const descer = (ev: ToqueReact) => {
    toques.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (sel && !alca.current && toques.current.size === 2) { comecar("pinca", ev); return; }
    if (alca.current) return;
    const alvo = ev.target as HTMLElement;
    const pega = alvo.closest<HTMLElement>("[data-alca]");
    if (pega && sel) { comecar(pega.dataset.alca === "girar" ? "girar" : "canto", ev); return; }
    const item = alvo.closest<HTMLElement>("[data-colado]");
    if (!item) { setSel(null); gesto.current = null; return; }
    setSel(item.dataset.colado ?? null);
    gesto.current = { x: ev.clientX, y: ev.clientY, item, moveu: false };
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { /* o toque já acabou */ }
  };
  const mexer = (ev: ToqueReact) => {
    if (toques.current.has(ev.pointerId)) toques.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (alca.current) { aplicar(alca.current, ev); return; }
    const g = gesto.current;
    if (!g) return;
    g.moveu = true;
    g.item.style.marginLeft = `${ev.clientX - g.x}px`;
    g.item.style.marginTop = `${ev.clientY - g.y}px`;
  };
  const soltar = (ev: ToqueReact) => {
    toques.current.delete(ev.pointerId);
    const a = alca.current;
    if (a) {
      if (a.modo === "pinca" && toques.current.size >= 2) return;
      alca.current = null;
      gesto.current = null;
      if (ev.type !== "pointercancel" && (a.t !== undefined || a.r !== undefined)) editar(a.id, { ...(a.t !== undefined ? { tamanho: Math.round(a.t * 10) / 10 } : {}), ...(a.r !== undefined ? { r: Math.round(a.r) } : {}) });
      return;
    }
    const g = gesto.current;
    gesto.current = null;
    if (!g) return;
    g.item.style.marginLeft = g.item.style.marginTop = "";
    const caixaR = caixa.current?.getBoundingClientRect();
    const it = lista().find((c) => c.id === g.item.dataset.colado);
    if (!g.moveu || !caixaR || !it || ev.type === "pointercancel") return;
    const nx = Math.max(0, Math.min(100, it.x + ((ev.clientX - g.x) / caixaR.width) * 100));
    const ny = Math.max(0, Math.min(100, it.y + ((ev.clientY - g.y) / caixaR.height) * 100));
    editar(it.id, { x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 });
  };
  const guardar = () => { (document.activeElement as HTMLElement | null)?.blur(); salvar({ nome: nome.trim() || undefined, subtitulo: sub.trim() || undefined }); fechar(); };
  return (
    <div role="dialog" aria-modal="true" aria-label="Editar capa" className="fixed inset-0 z-[80] flex flex-col bg-creme">
      <div className="flex flex-none items-center justify-between px-5 pt-[max(12px,env(safe-area-inset-top))] pb-2">
        <h2 className="text-[18px] font-medium tracking-[-.02em] text-ameixa">Editar capa</h2>
        <button type="button" onClick={guardar} className="min-h-11 rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme">Pronto</button>
      </div>
      <div className="flex h-[40dvh] flex-none items-center justify-center bg-[#e5e1d8]">
        <div ref={caixa} role="img" aria-label="Prévia da capa" onPointerDown={descer} onPointerMove={mexer} onPointerUp={soltar} onPointerCancel={soltar} className="relative aspect-[.68] h-[82%] overflow-hidden rounded-[6px_14px_14px_6px] shadow-[0_14px_24px_#0004,inset_6px_0_0_#0003] touch-none" style={{ ...panoCapa(prefs), containerType: "inline-size" }}>
          <span className="absolute inset-y-0 right-[9%] w-[3.2%] bg-[#2b1a2b] shadow-[0_0_0_1px_#0003]" />
          <span className="pointer-events-none absolute left-[14%] right-[20%] -rotate-1 px-2 py-3 text-center text-[15px] leading-tight shadow-[0_2px_4px_#0003]" style={estiloEtiqueta(vivas)}>{textoEtiqueta(vivas, ano).nome}{textoEtiqueta(vivas, ano).sub ? <small className="mt-1 block text-[12px] font-light">{textoEtiqueta(vivas, ano).sub}</small> : null}</span>
          <ItensCapa itens={prefs.capaItens} sel={sel} />
        </div>
      </div>
      <div role="tablist" className="flex flex-none gap-1.5 overflow-x-auto border-b border-linha px-5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {([["cor", "Capa"], ["foto", "Foto"], ["adesivos", "Adesivos"], ["etiqueta", "Etiqueta"]] as const).map(([id, t]) => <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)} className={`h-9 flex-none rounded-full px-4 text-[14px] font-semibold ${aba === id ? "bg-bordo text-creme" : "bg-black/5 text-bordo"}`}>{t}</button>)}
      </div>
      <div key={aba} className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-[max(24px,env(safe-area-inset-bottom))]">
        <input ref={arquivo} type="file" accept="image/*" hidden onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ""; void receber(f); }} />
        {elemento ? (
          <BarraDoItem c={elemento} editar={(alt) => editar(elemento.id, alt)} pedirFoto={() => pedir(elemento.id)} enviando={enviando} fechar={() => setSel(null)} excluir={() => { gravar(lista().filter((c) => c.id !== elemento.id)); setSel(null); }} />
        ) : null}
        {!elemento && aba === "foto" ? (<>
      <button type="button" disabled={enviando} onClick={() => pedir("capa")} className={`${BOTAO} w-full`}>{enviando ? "Colando a foto…" : prefs.capaImagem ? "Trocar a foto da capa" : "Usar uma foto minha como fundo da capa"}</button>
      {prefs.capaImagem ? <button type="button" onClick={() => salvar({ capaImagem: undefined })} className="mt-2 min-h-11 w-full rounded-full border-[1.5px] border-bordo text-[14px] font-semibold text-bordo">Tirar a foto e voltar à cor e estampa</button> : null}
      <p className="mt-5 mb-2 text-[13px] font-semibold text-ameixa">Ou cole uma foto com moldura em cima da capa</p>
      <div className="grid grid-cols-4 gap-3">{MOLDURAS.map((m) => <button key={m.id} type="button" aria-label={`Colar moldura ${m.nome}`} onClick={() => colarNaCapa({ tipo: "foto", cor: "#fffaf0", moldura: m.id })} className="flex flex-col items-center gap-1.5 text-[11px] text-bordo"><span className="block w-[52px]" style={{ containerType: "inline-size" }}><ItemColado c={{ id: "previa", tipo: "foto", cor: "#fffaf0", x: 0, y: 0, r: 0, moldura: m.id }} /></span>{m.nome}</button>)}</div>
        </>) : null}
        {!elemento && aba === "adesivos" ? (<>
      <p className="mb-2 text-[13px] font-semibold text-ameixa">Toque para colar na capa · depois arraste, estique e gire</p>
      <div className="grid grid-cols-5 gap-x-3 gap-y-3">{KIT.filter((k) => k.tipo === "estrela").map((k) => <button key={k.nome} type="button" aria-label={`Colar ${k.nome}`} onClick={() => colarNaCapa({ tipo: "estrela", cor: k.cor })} className="block"><AdesivoJournal id="estrela" cor={k.cor} /></button>)}{ADESIVOS.map((a) => <button key={a.id} type="button" aria-label={`Colar ${a.nome}`} onClick={() => colarNaCapa({ tipo: "adesivo", cor: a.cor, texto: a.id })} className="block"><AdesivoJournal id={a.id} /></button>)}</div>
      <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-3">{WASHIS.flatMap((w) => CORES_WASHI.slice(0, w.id === "liso" ? 6 : 3).map((c) => <button key={w.id + c} type="button" aria-label={`Colar fita ${w.nome}`} onClick={() => colarNaCapa({ tipo: "fita", cor: c, texto: w.id === "liso" ? undefined : w.id })} className="h-6 opacity-90" style={{ ...washiFundo(w.id, c), clipPath: "polygon(0 0,4% 25%,0 50%,4% 75%,0 100%,100% 100%,96% 75%,100% 50%,96% 25%,100% 0)" }} />))}</div>
      <button type="button" className="mt-4 rounded-lg bg-black/5 px-4 py-3 text-sm font-semibold text-bordo" onClick={() => colarNaCapa({ tipo: "texto", cor: "#fbe9b0", texto: "Seu texto aqui" })}>+ texto à mão</button>
        </>) : null}
        {aba === "etiqueta" ? (<>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold text-ameixa">Nome na capa</span>
        <input value={nome} maxLength={40} onChange={(ev) => setNome(ev.target.value)} onBlur={() => salvar({ nome: nome.trim() || undefined })} placeholder="caderno de leitura" className={`${CAMPO} h-11`} />
      </label>
      <label className="mt-4 block">
        <span className="mb-1.5 block text-[13px] font-semibold text-ameixa">Frase embaixo do nome</span>
        <input value={sub} maxLength={36} disabled={!!prefs.semSubtitulo} onChange={(ev) => setSub(ev.target.value)} onBlur={() => salvar({ subtitulo: sub.trim() || undefined })} placeholder="deixe vazio para mostrar o ano" className={`${CAMPO} h-11 disabled:opacity-40`} />
      </label>
      <label className="mt-2 flex min-h-11 items-center gap-2 text-[14px] text-ameixa"><input type="checkbox" checked={!!prefs.semSubtitulo} onChange={(ev) => salvar({ semSubtitulo: ev.target.checked || undefined })} className="size-4" />Só o nome, sem a linha de baixo</label>
        </>) : null}
        {aba === "etiqueta" ? (<>
      <div className="flex flex-wrap gap-2.5" role="group" aria-label="Cor da etiqueta">{(Object.keys(ETIQUETA_COR) as (keyof typeof ETIQUETA_COR)[]).map(c => <button key={c} type="button" aria-label={`Etiqueta ${c}`} aria-pressed={(prefs.etiqueta?.cor ?? "creme") === c} onClick={() => salvar({ etiqueta: { ...prefs.etiqueta, cor: c } })} className={`grid size-11 place-items-center rounded-lg border text-[15px] font-semibold ${(prefs.etiqueta?.cor ?? "creme") === c ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`} style={{ background: ETIQUETA_COR[c][0], color: ETIQUETA_COR[c][1] }}>Aa</button>)}</div>
      <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Letra da etiqueta">{(["serifa", "manuscrita", "moderna"] as const).map(l => <button key={l} type="button" aria-pressed={(prefs.etiqueta?.letra ?? "serifa") === l} onClick={() => salvar({ etiqueta: { ...prefs.etiqueta, letra: l } })} className="min-h-11 rounded-full border border-bordo/30 text-[14px] text-bordo aria-pressed:bg-bordo aria-pressed:text-creme" style={{ fontFamily: ETIQUETA_LETRA[l] }}>{l}</button>)}</div>
      <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Posição da etiqueta">{(["cima", "meio", "baixo"] as const).map(l => <button key={l} type="button" aria-pressed={(prefs.etiqueta?.lugar ?? "meio") === l} onClick={() => salvar({ etiqueta: { ...prefs.etiqueta, lugar: l } })} className="min-h-11 rounded-full border border-bordo/30 text-[14px] text-bordo aria-pressed:bg-bordo aria-pressed:text-creme">{l}</button>)}</div>
        </>) : null}
        {aba === "cor" ? (<>
      <button type="button" disabled={enviando} onClick={() => pedir("capa")} className="mb-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-bordo text-[14px] font-semibold text-bordo disabled:opacity-40">{enviando ? "Colando a foto…" : prefs.capaImagem ? "Trocar a foto de fundo" : "Usar uma foto minha como fundo"}</button>
      {prefs.capaImagem ? <button type="button" onClick={() => salvar({ capaImagem: undefined })} className="mb-4 -mt-2 min-h-11 w-full text-[13px] font-semibold text-bordo underline">Tirar a foto de fundo</button> : null}
      <p className="mb-2 text-[13px] font-semibold text-ameixa">Cor da capa</p>
      <div className="grid grid-cols-5 gap-3">
        {CAPAS.map((c) => (
          <button key={c.id} type="button" aria-pressed={atual === c.id} onClick={() => salvar({ capa: c.id })} className="flex flex-col items-center gap-1.5 text-[12px] text-tinta-suave">
            <span className={`block h-[66px] w-[46px] rounded-[2px_5px_5px_2px] ${atual === c.id ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`} style={pano(c, "lisa")} />
            {c.nome}
          </button>
        ))}
      </div>
        </>) : null}
        {aba === "cor" ? (<>
      <p className="mt-5 mb-2 text-[13px] font-semibold text-ameixa">Estampa da capa</p><div className="grid grid-cols-4 gap-2">{(["lisa","estrelas","quadriculada","flores","bolinhas","listras","noite","aquarela"] as const).map(e=><button key={e} aria-pressed={(prefs.estampa??"lisa")===e} onClick={()=>salvar({estampa:e})} className="text-xs"><span className={`block h-20 rounded border border-linha mb-1 ${(prefs.estampa??"lisa")===e?"ring-2 ring-bordo ring-offset-2":""}`} style={pano(capaDe(prefs.capa),e)}/>{e}</button>)}</div>
        </>) : null}
      </div>
    </div>
  );
}

/** a folha continua à vista: só uma faixa embaixo para escolher o papel */
function EscolhaDePapel({ prefs, salvar, fechar }: { prefs: PreferenciasCaderno; salvar: (p: Partial<PreferenciasCaderno>) => void; fechar: () => void }) {
  const tipo = prefs.papel?.tipo ?? "lisa", cor = prefs.papel?.cor ?? "";
  const mudar = (alt: Partial<NonNullable<PreferenciasCaderno["papel"]>>) => {
    const novo = { ...prefs.papel, ...alt };
    salvar({ papel: (!novo.tipo || novo.tipo === "lisa") && !novo.cor ? undefined : novo });
  };
  return (
    <div role="dialog" aria-label="Papel das páginas" className="fixed inset-x-0 bottom-0 z-[80] rounded-t-2xl bg-creme-quente px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_#0003]">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[13px] font-semibold tracking-wide text-bordo uppercase">Papel das páginas</span>
        <button type="button" onClick={fechar} className="h-8 rounded-full bg-bordo px-4 text-[13px] font-semibold text-creme">ok</button>
      </div>
      <div className="flex gap-2.5 overflow-x-auto pb-1" role="group" aria-label="Tipo de papel">
        {TIPOS_DE_PAPEL.map((t) => (
          <button key={t.id} type="button" aria-pressed={tipo === t.id} onClick={() => mudar({ tipo: t.id })} className="flex flex-none flex-col items-center gap-1 text-[12px] text-bordo">
            <span className={`block h-[68px] w-[50px] rounded-[2px_4px_4px_2px] border border-linha ${tipo === t.id ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme-quente" : ""}`} style={{ backgroundColor: "#f6f0e5", ...papelDe({ tipo: t.id, cor: cor || undefined }) }} />
            {t.nome}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2.5 overflow-x-auto" role="group" aria-label="Cor do papel">
        {CORES_DE_PAPEL.map((c) => (
          <button key={c.nome} type="button" aria-label={`Papel ${c.nome}`} aria-pressed={cor === c.cor} onClick={() => mudar({ cor: c.cor || undefined })} className={`size-9 flex-none rounded-full border border-linha ${cor === c.cor ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme-quente" : ""}`} style={{ background: c.cor || "#f1e8d6" }} />
        ))}
      </div>
    </div>
  );
}

function Prioridades({ prefs, salvar, fechar }: { prefs: PreferenciasCaderno; salvar: (p: Partial<PreferenciasCaderno>) => void; fechar: () => void }) {
  const livros = usePerfil((s) => s.livros);
  const escolhidos = (prefs.prioridades ?? []).filter((id) => livros.some((l) => l.id === id));
  const quero = livros.filter((l) => l.status === "quero" && !escolhidos.includes(l.id));
  const porId = new Map(livros.map((l) => [l.id, l]));
  const mover = (i: number, d: number) => {
    const n = [...escolhidos];
    const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]];
    salvar({ prioridades: n });
  };
  return (
    <Gaveta titulo="Quero ler" fechar={fechar}>
      <p className="text-[12px] text-cinza">Escolha e ordene as prioridades. Tirar daqui não tira o livro da estante.</p>
      <ol className="mt-3 divide-y divide-linha border-y border-linha">
        {escolhidos.map((id, i) => {
          const l = porId.get(id)!;
          return (
            <li key={id} className="flex items-center gap-3 py-2">
              <span className="w-5 text-center text-[12px] text-cinza tabular-nums">{i + 1}</span>
              <Mini l={l} w="w-7" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-ameixa">{tituloLimpo(l.titulo)}</span>
                <span className="block truncate text-[11px] text-cinza">{l.autor}{l.status === "lido" ? " · lido" : ""}</span>
              </span>
              <button type="button" aria-label="Subir" onClick={() => mover(i, -1)} className="grid size-10 place-items-center text-ameixa disabled:opacity-30" disabled={i === 0}>↑</button>
              <button type="button" aria-label="Descer" onClick={() => mover(i, 1)} className="grid size-10 place-items-center text-ameixa disabled:opacity-30" disabled={i === escolhidos.length - 1}>↓</button>
              <button type="button" aria-label="Tirar da lista" onClick={() => salvar({ prioridades: escolhidos.filter((x) => x !== id) })} className="grid size-10 place-items-center text-cinza hover:text-bordo">×</button>
            </li>
          );
        })}
        {!escolhidos.length ? <li className="py-3 text-[13px] text-cinza">Nenhum livro escolhido ainda.</li> : null}
      </ol>
      <p className="mt-6 mb-2 text-[13px] font-semibold text-ameixa">Da estante Quero ler</p>
      <ul className="divide-y divide-linha">
        {quero.map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => salvar({ prioridades: [...escolhidos, l.id] })} className="flex w-full items-center gap-3 py-2 text-left hover:text-bordo">
              <Mini l={l} w="w-6" />
              <span className="min-w-0 flex-1 truncate text-[13px] text-ameixa">{tituloLimpo(l.titulo)}</span>
              <span className="text-[12px] font-semibold text-bordo">+ adicionar</span>
            </button>
          </li>
        ))}
        {!quero.length ? <li className="py-3 text-[13px] text-cinza">Sua estante Quero ler está vazia.</li> : null}
      </ul>
    </Gaveta>
  );
}

function EscolherFavorito({ mes, ano, opcoes, atual, salvar, fechar }: { mes: number; ano: string; opcoes: ReturnType<typeof usePerfil.getState>["livros"]; atual?: string; salvar: (id: string | null) => void; fechar: () => void }) {
  return (
    <Gaveta titulo={`Favorito de ${MESES[mes].toLowerCase()} de ${ano}`} fechar={fechar}>
      <ul className="divide-y divide-linha">
        {opcoes.map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => salvar(l.id)} aria-pressed={atual === l.id} className={`flex w-full items-center gap-3 py-2.5 text-left ${atual === l.id ? "text-bordo" : "text-ameixa"}`}>
              <Mini l={l} w="w-8" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{tituloLimpo(l.titulo)}</span>
                <span className="block truncate text-[12px] text-cinza">{l.autor}</span>
              </span>
              {atual === l.id ? <span className="text-[12px] font-semibold">escolhido</span> : null}
            </button>
          </li>
        ))}
      </ul>
      {atual ? (
        <button type="button" onClick={() => salvar(null)} className="mt-4 min-h-10 text-[13px] text-cinza hover:text-bordo">
          Deixar o mês sem favorito
        </button>
      ) : null}
    </Gaveta>
  );
}

type ResultadoBusca = { livro: LivroSalvo; sub: string; trecho?: string; indice?: number };

/** livros das folhas deste ano e, pelas anotações, qualquer livro da estante */
function buscar(q: string, leituras: Leitura[], folhas: Folha[], prefs: PreferenciasCaderno, livros: LivroSalvo[]): ResultadoBusca[] {
  const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const termo = semAcento(q.trim());
  if (!termo) return [];
  const indicePorLivro = new Map<string, number>();
  folhas.forEach((f, i) => {
    if (f.tipo === "livro" && f.parte === 1) indicePorLivro.set(f.livro.id, i);
    if (f.tipo === "lidos") for (const l of f.leituras) if (!indicePorLivro.has(l.livro.id)) indicePorLivro.set(l.livro.id, i);
    if (f.tipo === "proximas") for (const l of f.livros) if (!indicePorLivro.has(l.id)) indicePorLivro.set(l.id, i);
  });
  const resultados: ResultadoBusca[] = [];
  for (const livro of livros) {
    const indice = indicePorLivro.get(livro.id);
    const trecho = prefs.anotacoes?.[livro.id]?.find((a) => semAcento(a.texto).includes(termo))?.texto;
    const bateTitulo = indice !== undefined && semAcento(`${livro.titulo} ${livro.autor}`).includes(termo);
    if (!bateTitulo && !trecho) continue;
    const l = leituras.find((x) => x.livro.id === livro.id);
    resultados.push({ livro, sub: l ? dataAMao(l.lidoEm, l.soAno, l.soMes) : "", trecho, indice });
  }
  return resultados.slice(0, 20);
}

type IconeNome = "esquerda"|"direita"|"paginas"|"decorar"|"aparencia"|"compartilhar"|"livro"|"papel"|"pdf"|"mais"|"organizar";
const ICONES_CADERNO: Record<IconeNome,string> = {
 esquerda:"m15 18-6-6 6-6", direita:"m9 18 6-6-6-6",
 paginas:"M5 4h10v14H5z M9 2h10v14 M8 8h4 M8 11h4", decorar:"m4 20 4-1 12-12-3-3L5 16z M15 6l3 3 M3 3v4 M1 5h4",
 aparencia:"M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-4h0a2 2 0 0 1 2-3h2a3 3 0 0 0 3-3 9 9 0 0 0-9-8z M7 10h.01 M10 6h.01 M15 7h.01 M6 15h.01",
 compartilhar:"M12 15V3 M8 7l4-4 4 4 M5 12H3v9h18v-9h-2",
 livro:"M4 4h6a2 2 0 0 1 2 2v14a5 5 0 0 0-4-2H4z M12 20a5 5 0 0 1 4-2h4V4h-6a2 2 0 0 0-2 2",
 papel:"M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h6",
 pdf:"M5 3h9l5 5v13H5z M14 3v5h5 M12 11v6 m-3-3 3 3 3-3",
 mais:"M12 5v14M5 12h14", organizar:"M4 6h16 M4 12h16 M4 18h16 M7 3v6 M16 9v6 M10 15v6",
};
function IconeCaderno({nome}:{nome:IconeNome}) {
  return <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={ICONES_CADERNO[nome]}/></svg>;
}
function AzulejoCaderno({titulo,descricao,cor,icone,aoClicar,desativado=false}:{titulo:string;descricao:string;cor:string;icone:IconeNome;aoClicar:()=>void;desativado?:boolean}) {
  return <button type="button" disabled={desativado} onClick={aoClicar} className="flex min-h-[114px] flex-col items-start justify-between gap-2 rounded-2xl p-3.5 text-left text-[#4d2031] disabled:opacity-50" style={{background:cor}}>
    <IconeCaderno nome={icone}/><span><span className="block text-[15px] font-semibold">{titulo}</span><span className="mt-0.5 block text-[12px] leading-snug opacity-80">{descricao}</span></span>
  </button>;
}
function IndiceCaderno({ano,anos,mudarAno,folhas,leituras,livros,abrirLivro,prefs,pag,duplo,abrir,acao,fechar}:{livros:LivroSalvo[];abrirLivro?:(id:string)=>void;ano:string;anos:string[];mudarAno:(ano:string)=>void;folhas:Folha[];leituras:Leitura[];prefs:PreferenciasCaderno;pag:number;duplo:boolean;abrir:(i:number)=>void;acao:(tipo:"modelos"|"paginas")=>void;fechar:()=>void}) {
  const [q,setQ]=useState("");
  const termo=q.trim().toLocaleLowerCase();
  const resultados=useMemo(()=>buscar(q,leituras,folhas,prefs,livros),[q,leituras,folhas,prefs,livros]);
  const lista=folhas.map((f,i)=>({f,i,nome:f.tipo==="journal"?f.pagina.titulo:nomeDaFolha(f.id)})).filter(x=>!termo||x.nome.toLocaleLowerCase().includes(termo));
  return <Gaveta titulo="Páginas" fechar={fechar}>
    <div className="grid grid-cols-2 gap-3">
      <AzulejoCaderno titulo="Nova página" descricao="Modelos prontos" cor="#e8d5dc" icone="mais" aoClicar={()=>acao("modelos")}/>
      <AzulejoCaderno titulo="Organizar" descricao="Editar e ordenar" cor="#dbe1f0" icone="organizar" aoClicar={()=>acao("paginas")}/>
    </div>
    <div className="mt-5 flex items-center justify-between gap-3"><h3 className="font-semibold text-ameixa">Sumário</h3><select aria-label="Ano do caderno" value={ano} onChange={e=>{mudarAno(e.target.value);setQ("");}} className="min-h-11 rounded-xl border border-linha bg-creme-quente px-3 text-sm text-bordo">{[...new Set([ano,...anos])].map(a=><option key={a} value={a}>{a}</option>)}</select></div>
    <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar página, livro ou trecho" aria-label="Buscar no caderno" className={CAMPO+" mt-2 h-11"}/>
    <div className="mt-3 space-y-1">
      {lista.map(({f,i,nome})=><button type="button" key={f.id} aria-current={i===pag||duplo&&i===pag+1?"page":undefined} onClick={()=>abrir(i)} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-ameixa aria-[current=page]:bg-bordo/10">
        <span className="grid h-10 w-8 flex-none place-items-center rounded-md bg-[#f1e6cf] text-[#75132c] shadow-sm"><IconeCaderno nome="papel"/></span><span className="min-w-0 flex-1 text-[14px] font-medium">{nome}</span><span className="text-xs text-cinza">{i+1}</span><IconeCaderno nome="direita"/>
      </button>)}
      {resultados.map(r=><button type="button" key={r.livro.id} onClick={()=>r.trecho&&abrirLivro&&!folhas.some(f=>f.tipo==="livro"&&f.livro.id===r.livro.id)?abrirLivro(r.livro.id):r.indice!==undefined&&abrir(r.indice)} className="flex w-full items-center gap-3 rounded-xl border-b border-linha px-2 py-2.5 text-left"><Mini l={r.livro} w="w-8"/><span className="min-w-0 flex-1 text-sm font-semibold text-ameixa">{tituloLimpo(r.livro.titulo)}<small className="block font-normal text-cinza">{r.livro.autor}</small>{r.trecho?<small className="mt-0.5 line-clamp-2 font-normal text-bordo">“{r.trecho}”</small>:null}</span><span className="text-xs text-cinza">{r.indice!==undefined?r.indice+1:""}</span></button>)}
      {termo&&!lista.length&&!resultados.length?<p className="py-4 text-sm text-cinza">Nada encontrado neste ano.</p>:null}
    </div>
  </Gaveta>;
}

const DESCRICAO_MODELO: Record<ModeloJournal, string> = {
  livre: "uma folha em branco para escrever e colar",
  prioridades: "já vem com os livros que você mais quer ler",
  favoritos: "já vem com os seus 5 estrelas",
  frases: "importa frases dos livros da sua estante",
  mes: "mostra sozinha as capas que você leu no mês",
  meta: "acompanha a meta de leituras do ano ou do mês",
  sagas: "organize uma saga ou série em ordem",
  bingo: "nove desafios para ir marcando",
};
const TOM_MODELO: Record<ModeloJournal, [string, string]> = {
  livre: ["#E9E1D2", "#8A7B64"], prioridades: ["#F3D5DA", "#A13A55"], favoritos: ["#FBE6A8", "#B8861B"], frases: ["#DDE5F5", "#3B4D8A"],
  mes: ["#D8E8D2", "#46763C"], meta: ["#F8DCC8", "#B35A22"], sagas: ["#E8D8EE", "#7B3E8C"], bingo: ["#D6E6F2", "#2F6A94"],
};
const Linha = ({ w, c }: { w: string; c: string }) => <i className="mb-1.5 block h-[3px] rounded-full" style={{ width: w, background: c, opacity: .55 }} />;
const MINI_MODELO: Record<ModeloJournal, (c: string) => React.ReactNode> = {
  livre: (c) => <><Linha w="80%" c={c} /><Linha w="60%" c={c} /><Linha w="70%" c={c} /></>,
  prioridades: (c) => <span className="flex gap-1">{[c, "#D9839A", "#E9B84A"].map((x) => <i key={x} className="h-[44px] flex-1 rounded-[2px]" style={{ background: x }} />)}</span>,
  favoritos: (c) => <span className="flex justify-center gap-1 pt-1.5 text-[15px]" style={{ color: c }}>★★★</span>,
  frases: (c) => <span className="font-serif text-[22px] leading-none" style={{ color: c }}>“<i className="mt-1 block"><Linha w="90%" c={c} /><Linha w="55%" c={c} /></i></span>,
  mes: (c) => <span className="grid grid-cols-3 gap-1">{[0, 1, 2, 3, 4, 5].map((k) => <i key={k} className="h-[17px] rounded-[2px]" style={{ background: c, opacity: .25 + k * .1 }} />)}</span>,
  meta: (c) => <><span className="mb-1.5 block text-[10px] font-bold" style={{ color: c }}>3 de 12</span><i className="block h-1.5 rounded-full bg-black/10"><i className="block h-1.5 w-1/4 rounded-full" style={{ background: c }} /></i></>,
  sagas: (c) => <span className="flex items-end gap-1">{[26, 34, 42].map((h) => <i key={h} className="flex-1 rounded-t-[2px]" style={{ height: h, background: c }} />)}</span>,
  bingo: (c) => <span className="grid grid-cols-3 gap-1">{[0, 1, 2, 3, 4, 5].map((k) => <i key={k} className="h-[17px] rounded-[3px] border" style={{ borderColor: c, background: k === 1 || k === 4 ? c : "transparent", opacity: .8 }} />)}</span>,
};

function EscolherAbertura({ ano, prefs, salvar, fechar, ver }: { ano: string; prefs: PreferenciasCaderno; salvar: (p: Partial<PreferenciasCaderno>) => void; fechar: () => void; ver: (id: string) => void }) {
  const primeira = prefs.abertura?.primeira ?? "polaroides";
  const segunda = prefs.abertura?.segunda ?? "nenhuma";
  const mudar = (p: Partial<NonNullable<PreferenciasCaderno["abertura"]>>) => salvar({ abertura: { ...prefs.abertura, ...p } });
  const opcao = (ativa: boolean, onClick: () => void, nome: string, descricao?: string) => (
    <button key={nome} type="button" aria-pressed={ativa} onClick={onClick} className={`rounded-2xl border px-3 py-2.5 text-left ${ativa ? "border-bordo bg-bordo/8" : "border-linha"}`}>
      <b className="block text-[14px] text-bordo">{nome}</b>{descricao ? <span className="mt-0.5 block text-[11.5px] leading-snug text-cinza">{descricao}</span> : null}
    </button>
  );
  const usaCarta = primeira === "carta" || segunda === "carta";
  return (
    <Gaveta titulo="Páginas de abertura" fechar={fechar}>
      <p className="mb-2 text-[15px] font-semibold text-ameixa">primeira página</p>
      <div className="grid grid-cols-2 gap-2">{ESTILOS_ABERTURA.map((e) => opcao(primeira === e.id, () => { mudar({ primeira: e.id }); ver("rosto"); }, e.nome, e.descricao))}</div>
      <p className="mt-5 mb-2 text-[15px] font-semibold text-ameixa">segunda página</p>
      <div className="grid grid-cols-2 gap-2">
        {opcao(segunda === "nenhuma", () => mudar({ segunda: "nenhuma" }), "nenhuma", "o caderno segue direto para os meses")}
        {ESTILOS_ABERTURA.filter((e) => e.id !== primeira).map((e) => opcao(segunda === e.id, () => { mudar({ segunda: e.id }); ver("rosto:2"); }, e.nome, e.descricao))}
      </div>
      {usaCarta ? (
        <label className="mt-5 block text-[14px] font-semibold text-ameixa">sua carta
          <textarea className={CAMPO + " mt-1 py-3"} rows={6} maxLength={420} placeholder="querido eu de dezembro, neste ano eu quero…" value={prefs.cartas?.[ano] ?? ""} onChange={(e) => salvar({ cartas: { ...prefs.cartas, [ano]: e.target.value } })} />
        </label>
      ) : null}
    </Gaveta>
  );
}

function ModelosPagina({ ano, folhas, atual, prefs, salvar, fechar, saltar, editar }: { ano: string; folhas: Folha[]; atual?: Folha; prefs: PreferenciasCaderno; livros: LivroSalvo[]; salvar: (p: Partial<PreferenciasCaderno>) => void; fechar: () => void; saltar: (id: string) => void; editar: (id: string) => void }) {
  const [papel, setPapel] = useState<NonNullable<PaginaJournal["papel"]>>("liso");
  const paginas = prefs.paginas?.[ano] ?? [];
  const ocultas = prefs.ocultas?.[ano] ?? [];
  const nomeDe = (f: Folha) => f.tipo === "journal" ? f.pagina.titulo : nomeDaFolha(f.id);
  const ids = folhas.map((f) => f.id);
  const [pedindoMes, setPedindoMes] = useState(false);
  const criar = (modelo: ModeloJournal, duplicarDe?: PaginaJournal, mes = new Date().getMonth()) => {
    if (modelo === "mes" && !duplicarDe && !pedindoMes) { setPedindoMes(true); return; }
    const id = "journal:" + novoId();
    // favoritos e quero ler nascem automáticos: a página acompanha a estante sozinha
    const nova: PaginaJournal = duplicarDe ? { ...duplicarDe, id } : { id, modelo, titulo: modelo === "mes" ? `${MESES[mes]} em livros` : MODELOS_JOURNAL[modelo], texto: "", mes, livros: [], auto: modelo === "favoritos" || modelo === "prioridades" ? true : undefined, papel: modelo === "frases" ? "pautado" : papel };
    const pos = atual ? ids.indexOf(atual.id) + 1 : ids.length;
    const nova_ordem = [...ids.slice(0, pos), id, ...ids.slice(pos)];
    salvar({ paginas: { ...prefs.paginas, [ano]: [...paginas, nova] }, ordem: { ...prefs.ordem, [ano]: nova_ordem } });
    saltar(id);
    fechar();
  };
  const devolver = (id: string) => salvar({ ocultas: { ...prefs.ocultas, [ano]: ocultas.filter((x) => x !== id) } });
  const tirar = async () => {
    if (!atual) return;
    if (atual.tipo === "journal") {
      if (!(await confirmar(`excluir "${atual.pagina.titulo}"? o que foi colado nela some junto.`, { sim: "excluir", perigo: true }))) return;
      salvar({ paginas: { ...prefs.paginas, [ano]: paginas.filter((x) => x.id !== atual.id) } });
    } else {
      if (!(await confirmar(`tirar "${nomeDe(atual)}" do caderno? dá para pôr de volta aqui, em "nova página".`, { sim: "tirar" }))) return;
      salvar({ ocultas: { ...prefs.ocultas, [ano]: [...ocultas, atual.id] } });
    }
    fechar();
  };
  return (
    <Gaveta titulo="Páginas e modelos" fechar={fechar}>
      <p className="mb-1 text-[15px] font-semibold text-ameixa">Que página você quer adicionar?</p>
      <p className="mb-3 text-[12px] text-cinza">ela entra logo depois da página que está aberta.</p>
      <div className="mb-4 flex items-center gap-2">
        <span className="text-[12px] text-cinza">papel</span>
        {(["liso", "pautado", "pontilhado"] as const).map((x) => <button key={x} type="button" aria-pressed={papel === x} onClick={() => setPapel(x)} className={`min-h-9 rounded-full px-3.5 text-[13px] font-semibold ${papel === x ? "bg-bordo text-creme" : "border border-linha text-bordo"}`}>{x}</button>)}
      </div>
      {ocultas.length ? (
        <div className="mb-5 rounded-2xl border border-dashed border-bordo/40 p-3">
          <p className="mb-2 text-[13px] font-semibold text-ameixa">páginas que você tirou</p>
          <ul className="flex flex-wrap gap-2">
            {ocultas.map((id) => <li key={id}><button type="button" onClick={() => devolver(id)} className="min-h-9 rounded-full bg-bordo/8 px-3.5 text-[13px] font-semibold text-bordo">+ {nomeDaFolha(id)}</button></li>)}
          </ul>
        </div>
      ) : null}
      {pedindoMes ? (
        <div className="mb-5 rounded-2xl border border-bordo/30 bg-bordo/5 p-3">
          <div className="mb-2 flex items-center justify-between"><p className="text-[14px] font-semibold text-ameixa">qual mês vai nessa página?</p><button type="button" onClick={() => setPedindoMes(false)} className="min-h-9 px-2 text-[13px] text-cinza">cancelar</button></div>
          <div className="grid grid-cols-4 gap-1.5">{MESES.map((m, i) => <button key={m} type="button" onClick={() => criar("mes", undefined, i)} className={`min-h-10 rounded-full text-[13px] font-semibold ${i === new Date().getMonth() ? "bg-bordo text-creme" : "border border-linha text-bordo"}`}>{m.slice(0, 3).toLowerCase()}</button>)}</div>
          <p className="mt-2 text-[11.5px] text-cinza">os livros que você terminar nesse mês entram sozinhos.</p>
        </div>
      ) : null}
      <ul className="grid grid-cols-2 gap-3">
        {(Object.entries(MODELOS_JOURNAL) as [ModeloJournal, string][]).map(([id, t]) => {
          const [fundo, tinta] = TOM_MODELO[id];
          return (
            <li key={id}>
              <button type="button" onClick={() => criar(id)} className="flex h-full w-full flex-col overflow-hidden rounded-[18px] border border-linha bg-white/60 text-left active:scale-[.98]">
                <span aria-hidden className="relative block h-[92px] w-full overflow-hidden" style={{ background: fundo }}><span className="absolute inset-x-5 top-4 bottom-0 rounded-t-[8px] bg-[#fffaf0] p-2 shadow-[0_-2px_8px_rgba(60,20,30,.15)]">{MINI_MODELO[id](tinta)}</span></span>
                <span className="block px-3 pt-2 pb-3">{MODELOS_VIVOS.includes(id) ? <span className="mb-1 inline-block rounded-full bg-[#dfe7cf] px-2 py-0.5 text-[10px] font-bold text-[#3f4d2c]">atualiza sozinha</span> : null}<b className="block text-[14px] leading-tight text-bordo">{t}</b><span className="mt-0.5 block text-[11px] leading-snug text-cinza">{DESCRICAO_MODELO[id]}</span></span>
              </button>
            </li>
          );
        })}
      </ul>
      {atual ? <div className="mt-6 rounded-2xl border border-linha p-4">
        <p className="text-[11px] text-cinza">esta página · {nomeDe(atual)}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {atual.tipo === "journal" ? <button type="button" className="rounded-full bg-bordo px-4 py-2 text-[13px] font-semibold text-creme" onClick={() => editar(atual.id)}>editar conteúdo</button> : null}
          {atual.tipo === "journal" ? <button type="button" className="rounded-full border border-bordo px-4 py-2 text-[13px] font-semibold text-bordo" onClick={() => criar(atual.pagina.modelo, atual.pagina)}>duplicar</button> : null}
          <button type="button" className="rounded-full border border-bordo/40 px-4 py-2 text-[13px] font-semibold text-bordo" onClick={tirar}>{atual.tipo === "journal" ? "excluir página" : "tirar do caderno"}</button>
        </div>
      </div> : null}
    </Gaveta>
  );
}

function GerenciarJournal({abaInicial,ano,folhas,prefs,livros,salvar,fechar,abrir,inicial}:{abaInicial?:"paginas"|"modelos";inicial?:string;ano:string;folhas:Folha[];prefs:PreferenciasCaderno;livros:LivroSalvo[];salvar:(p:Partial<PreferenciasCaderno>)=>void;fechar:()=>void;abrir:(id:string)=>void}) {
 const [edit,setEdit]=useState<string|null>(inicial??null);
 const [q,setQ]=useState("");
 const [filtro,setFiltro]=useState("todos");
 const [aba,setAba]=useState<"paginas"|"modelos">(abaInicial??"paginas");
 const metaDoPerfil=usePerfil(s=>s.meta);
 const paginas=prefs.paginas?.[ano]??[];
 const ocultas=prefs.ocultas?.[ano]??[];
 const gravar=(ps:PaginaJournal[])=>salvar({paginas:{...prefs.paginas,[ano]:ps}});
 const alterar=(id:string,p:Partial<PaginaJournal>)=>gravar(paginas.map(x=>x.id===id?{...x,...p}:x));
 const adicionar=(modelo:ModeloJournal)=>{
   const id="journal:"+novoId();
   setFiltro(modelo==="favoritos"?"5 estrelas":modelo==="prioridades"?"quero":"todos");
   gravar([...paginas,{id,modelo,titulo:MODELOS_JOURNAL[modelo],texto:"",mes:new Date().getMonth(),livros:[],auto:modelo==="favoritos"||modelo==="prioridades"?true:undefined,papel:modelo==="frases"?"pautado":"liso"}]);setEdit(id);
 };
 const p=paginas.find(x=>x.id===edit);
 const nome=(f:Folha)=>f.tipo==="journal"?f.pagina.titulo:nomeDaFolha(f.id);
 return <Gaveta titulo={p?"Editar página":"Organizar páginas"} fechar={fechar}>
 {p?<div className="space-y-4">
 <button className="text-bordo text-sm" onClick={()=>{setEdit(null);setAba("paginas");setQ("");}}>‹ Todas as páginas</button>
 <label className="block text-sm">Título<input className={CAMPO+" h-11 mt-1"} value={p.titulo} maxLength={60} onChange={e=>alterar(p.id,{titulo:e.target.value})}/></label>
 {p.modelo==="frases"&&<div className="rounded-xl border border-linha p-3 space-y-3"><h3 className="font-semibold text-sm">Importar da sua estante</h3><input className={CAMPO+" h-10"} placeholder="Buscar livro ou autor" value={q} onChange={e=>setQ(e.target.value)}/><div className="max-h-64 overflow-y-auto space-y-3">{livros.filter(l=>(l.titulo+" "+l.autor).toLowerCase().includes(q.toLowerCase())).flatMap(l=>[...new Set([l.citacao,...(l.trechos??[]).filter(t=>!t.spoiler).map(t=>t.texto)].filter((t):t is string=>!!t?.trim()))].map((t,i)=><button key={l.id+":"+i} className="block w-full text-left rounded-lg bg-[#f9f6ee] p-3 text-sm" onClick={()=>{const novo=[p.texto,t.replace(/\s+/g," ").trim()+" — "+l.titulo].filter(Boolean).join("\n");if(novo.length>500){void avisar("esta página está cheia. crie outra página de frases.");return;}alterar(p.id,{texto:novo})}}><span className="flex gap-2 items-center mb-2"><Mini l={l} w="w-7"/><span className="font-semibold text-xs">{tituloLimpo(l.titulo)}</span></span><span className="block italic">{t}</span><span className="block text-bordo text-xs mt-2">+ Colar frase</span></button>))}</div><p className="text-xs text-cinza">Você também pode escrever suas próprias frases abaixo, uma por linha.</p></div>}
 <label className="block text-sm">{p.modelo==="frases"?"Frases da página":"Seu texto"}<textarea className={CAMPO+" py-3 mt-1"} rows={5} maxLength={500} value={p.texto} onChange={e=>alterar(p.id,{texto:e.target.value})}/></label>
 <label className="block text-sm">Papel<select className={CAMPO+" h-11 mt-1"} value={p.papel??"liso"} onChange={e=>alterar(p.id,{papel:e.target.value as PaginaJournal["papel"]})}><option value="liso">Liso</option><option value="pautado">Pautado</option><option value="pontilhado">Pontilhado</option></select></label>
 {p.modelo==="meta"&&<div className="space-y-2"><label className="block text-sm">Período<select className={CAMPO+" h-10"} value={p.periodoMeta??"ano"} onChange={e=>alterar(p.id,{periodoMeta:e.target.value as "ano"|"mes",mes:p.mes??new Date().getMonth()})}><option value="ano">Anual</option><option value="mes">Mensal</option></select></label>{p.periodoMeta==="mes"&&<select aria-label="Mês da meta" className={CAMPO+" h-10"} value={p.mes??0} onChange={e=>alterar(p.id,{mes:Number(e.target.value)})}>{MESES.map((m,i)=><option key={m} value={i}>{m}</option>)}</select>}</div>}
 {p.modelo==="meta"&&<label className="block text-sm">Quantidade de livros<input type="number" min={1} max={100} className={CAMPO+" h-11"} value={p.meta??metaDoPerfil??30} onChange={e=>alterar(p.id,{meta:Math.max(1,Math.min(100,Number(e.target.value)||1))})}/></label>}
 {p.modelo==="mes"&&<label className="block text-sm">Mês<select className={CAMPO+" h-11"} value={p.mes??0} onChange={e=>alterar(p.id,{mes:Number(e.target.value)})}>{MESES.map((m,i)=><option key={m} value={i}>{m}</option>)}</select></label>}
 {p.modelo==="bingo"&&<div className="space-y-2"><p className="text-sm font-semibold">Seus desafios</p>{(p.desafios??BINGO_JOURNAL).map((t,i)=><div key={i} className="flex items-center gap-2"><input type="checkbox" aria-label={"Concluir desafio "+(i+1)} checked={p.marcados?.includes(i)??false} onChange={()=>alterar(p.id,{marcados:p.marcados?.includes(i)?p.marcados.filter(n=>n!==i):[...(p.marcados??[]),i]})}/><input aria-label={"Desafio "+(i+1)} className={CAMPO+" h-10"} maxLength={45} value={t} onChange={e=>alterar(p.id,{desafios:(p.desafios??BINGO_JOURNAL).map((v,j)=>j===i?e.target.value:v)})}/></div>)}<button className="text-xs text-bordo" onClick={()=>alterar(p.id,{desafios:undefined,marcados:[]})}>Restaurar desafios originais</button></div>}
 {(p.modelo==="sagas"||((p.modelo==="favoritos"||p.modelo==="prioridades")&&p.auto===false))&&<div className="grid grid-cols-2 gap-3"><label className="text-sm">Espaços para livros<select className={CAMPO+" h-10"} value={p.quantidade??6} onChange={e=>alterar(p.id,{quantidade:Number(e.target.value)})}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n}</option>)}</select></label><label className="text-sm">Colunas<select className={CAMPO+" h-10"} value={p.colunas??3} onChange={e=>alterar(p.id,{colunas:Number(e.target.value) as 2|3})}><option value={2}>2</option><option value={3}>3</option></select></label></div>}
 {(p.modelo==="favoritos"||p.modelo==="prioridades")&&<div className="rounded-xl border border-linha p-3"><p className="text-sm font-semibold">Quais livros entram</p><div className="mt-2 grid grid-cols-2 gap-2">{([[true,"sozinhos",p.modelo==="favoritos"?"todos os 5 estrelas do ano, sempre atualizados":"o seu quero ler, na ordem das prioridades"],[false,"eu escolho","você escolhe até 6 livros e eles ficam fixos"]] as const).map(([v,t,d])=><button key={t} type="button" aria-pressed={(p.auto!==false)===v} onClick={()=>alterar(p.id,v?{auto:true}:{auto:false,livros:p.livros.length?p.livros:[]})} className={`rounded-xl border px-3 py-2 text-left ${(p.auto!==false)===v?"border-bordo bg-bordo/8":"border-linha"}`}><b className="block text-[13px] text-bordo">{t}</b><span className="block text-[11px] leading-snug text-cinza">{d}</span></button>)}</div></div>}
{p.modelo==="mes"&&<p className="rounded-xl bg-[#dfe7cf] px-3 py-2 text-[12px] text-[#3f4d2c]">Os livros que você terminar nesse mês entram sozinhos na página.</p>}
{!["meta","bingo","mes","frases"].includes(p.modelo)&&!((p.modelo==="favoritos"||p.modelo==="prioridades")&&p.auto!==false)&&<><p className="text-sm font-semibold">Livros da sua estante ({p.livros.length}/6)</p>
 {p.livros.length>0&&<div className="space-y-2"><p className="text-xs text-cinza">Ordem dos livros na página</p>{p.livros.map((id,i)=>{const l=livros.find(x=>x.id===id);return l?<div key={id} className="flex items-center gap-2 text-xs"><span>{i+1}</span><Mini l={l} w="w-7"/><span className="flex-1">{tituloLimpo(l.titulo)}</span>{[-1,1].map(d=><button key={d} type="button" aria-label={d<0?"Mover para cima":"Mover para baixo"} disabled={i+d<0||i+d>=p.livros.length} className="p-2 disabled:opacity-30" onClick={()=>{const ids=[...p.livros];[ids[i],ids[i+d]]=[ids[i+d],ids[i]];alterar(p.id,{livros:ids})}}>{d<0?"↑":"↓"}</button>)}</div>:null})}</div>}
 <input className={CAMPO+" h-11"} placeholder="Buscar livro" value={q} onChange={e=>setQ(e.target.value)}/>
 <div className="flex flex-wrap gap-2">{[["todos","Todos"],["quero","Quero ler"],["lendo","Lendo"],["lido","Lidos"],["5 estrelas","5 estrelas"],["selecionados","Selecionados"]].map(([id,t])=><button key={id} aria-pressed={filtro===id} className={`rounded-full px-3 py-2 text-xs border ${filtro===id?"bg-bordo text-white":"border-linha"}`} onClick={()=>setFiltro(id)}>{t}</button>)}</div><div className="max-h-72 overflow-y-auto grid grid-cols-3 gap-3">{livros.filter(l=>(filtro==="todos"||filtro==="selecionados"&&p.livros.includes(l.id)||filtro==="5 estrelas"&&l.nota===5||l.status===filtro)&&(l.titulo+" "+l.autor).toLowerCase().includes(q.toLowerCase())).map(l=><label key={l.id} className={`relative flex flex-col items-center gap-2 p-2 rounded-lg border text-xs text-center ${p.livros.includes(l.id)?"border-bordo bg-[#ecaabb33]":"border-linha"}`}><input className="absolute top-2 right-2 accent-bordo" type="checkbox" checked={p.livros.includes(l.id)} disabled={!p.livros.includes(l.id)&&p.livros.length>=6} onChange={()=>alterar(p.id,{livros:p.livros.includes(l.id)?p.livros.filter(id=>id!==l.id):[...p.livros,l.id]})}/><Mini l={l} w="w-14"/>{tituloLimpo(l.titulo)}</label>)}</div></>}
 <button className={BOTAO} onClick={()=>abrir(p.id)}>Ver página e decorar</button>
 </div>:<>
 <p className="text-sm text-cinza">Use as setas para mudar a ordem. Toque no título para abrir ou editar uma página.</p>
 {aba==="paginas"&&<><h3 className="mt-5 mb-2 font-semibold">Suas páginas</h3>
 {folhas.map((f,i)=><div key={f.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-linha bg-creme-quente p-3 mb-2 text-sm"><button className="min-w-0 basis-full text-left font-medium" onClick={()=>f.tipo==="journal"?(setEdit(f.id),setQ(""),setFiltro(f.pagina.modelo==="favoritos"?"5 estrelas":f.pagina.modelo==="prioridades"?"quero":"todos")):abrir(f.id)}>{nome(f)}</button><><button aria-label="Subir página" disabled={i===0} onClick={()=>{const ids=folhas.map(x=>x.id);[ids[i-1],ids[i]]=[ids[i],ids[i-1]];salvar({ordem:{...prefs.ordem,[ano]:ids}})}}>↑</button><button aria-label="Descer página" disabled={i===folhas.length-1} onClick={()=>{const ids=folhas.map(x=>x.id);[ids[i+1],ids[i]]=[ids[i],ids[i+1]];salvar({ordem:{...prefs.ordem,[ano]:ids}})}}>↓</button><button className="text-bordo" onClick={()=>salvar({ocultas:{...prefs.ocultas,[ano]:ocultas.includes(f.id)?ocultas.filter(id=>id!==f.id):[...ocultas,f.id]}})}>{ocultas.includes(f.id)?"Pôr de volta":"Tirar"}</button></>{f.tipo==="journal"&&<><button onClick={()=>gravar([...paginas,{...f.pagina,id:"journal:"+novoId()}])}>Duplicar</button><button className="text-bordo" onClick={async()=>{if(await confirmar("excluir esta página?", { sim: "excluir", perigo: true }))gravar(paginas.filter(x=>x.id!==f.id))}}>Excluir</button></>}</div>)}
 </>}
 {aba==="modelos"&&<><h3 className="mt-6 mb-3 font-semibold">Escolha um modelo</h3>
 <div className="grid grid-cols-2 gap-3">{(Object.entries(MODELOS_JOURNAL) as [ModeloJournal,string][]).map(([id,t],i)=><button key={id} onClick={()=>adicionar(id)} className="rounded-lg border border-linha p-3 text-left text-sm" style={{background:["#f1dfa0","#e8d5dc","#dce4ce","#dbe1f0"][i%4],color:"#38252c"}}><JournalMiniatura modelo={id}/>{t}<span className="block mt-2 text-xs">+ adicionar</span></button>)}</div></>}
 </>}
 </Gaveta>;
}
