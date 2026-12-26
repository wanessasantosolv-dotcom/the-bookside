"use client";

import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { CapaLivro } from "@/components/CapaLivro";
import { TrocarCapa } from "@/components/TrocarCapa";
import { buscaDoApp, procurarCapaAFundo, type LivroBusca } from "@/lib/catalogo";
import { Titulo } from "@/components/ui/Titulo";
import { corDoLivro } from "@/lib/cores";
import { reduzirImagem } from "@/lib/imagem";
import { buscarItem } from "@/lib/importacao";
import { normalizar, type EstanteImport, type ItemImport } from "@/lib/importar";
import { usePerfil } from "@/lib/perfil-store";
import { arrumarCaixa } from "@/lib/caixa";
import { supabase } from "@/lib/supabase";

type Achado = {
  chave: string;
  titulo: string;
  autor: string;
  marcado: boolean;
  estante: EstanteImport;
  /** undefined = ainda procurando; "" = sem capa */
  capa?: string;
  /** o livro que a pessoa escolheu em "trocar livro" */
  escolhido?: LivroBusca;
  /** a capa que a pessoa escolheu ou enviou */
  capaMinha?: string;
};

/** a lista lida fica guardada enquanto a pessoa vai e volta entre as telas */
const useFoto = create<{ achados: Achado[]; fotos: string[] }>(() => ({ achados: [], fotos: [] }));
export function limparFoto() {
  useFoto.getState().fotos.forEach((f) => URL.revokeObjectURL(f));
  useFoto.setState({ achados: [], fotos: [] });
}
const mudar = (chave: string, dados: Partial<Achado>) =>
  useFoto.setState((s) => ({ achados: s.achados.map((a) => (a.chave === chave ? { ...a, ...dados } : a)) }));

const cartao = "rounded-[16px] bg-creme-quente shadow-[0_0_0_1px_var(--color-linha)]";
const botao = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme hover:bg-bordo-suave disabled:opacity-40";
const botaoLinha = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-bordo px-6 text-[14px] font-semibold text-bordo disabled:opacity-40";

const MENSAGEM: Record<string, string> = {
  conta: "Entre na sua conta para usar a foto.",
  vazio: "Não deu para ler nenhum título. Chegue mais perto, com boa luz e as lombadas de frente.",
  cota: "Você já enviou 20 fotos na última hora. Tente de novo daqui a pouco.",
  cotaIA: "A leitura por foto está muito usada agora. Tente de novo em alguns minutos.",
  cotaDia: "A leitura por foto chegou ao limite de hoje. Tente de novo amanhã, ou cole a lista em “Planilha ou lista”.",
  semIA: "A leitura por foto ainda não está ligada neste app.",
  falha: "Não conseguimos ler a foto agora. Tente de novo.",
};

async function ler(arquivo: File, sinal: AbortSignal) {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  if (!token) throw new Error("conta");
  // grande o bastante para as letras da lombada continuarem legíveis
  const imagem = await reduzirImagem(arquivo, 2000, 0.8);
  const r = await fetch("/api/ia/estante", { method: "POST", signal: sinal, headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ imagem }) });
  if (!r.ok) throw new Error(r.status === 429 ? ({ ia: "cotaIA", "ia-dia": "cotaDia" }[r.headers.get("x-motivo") ?? ""] ?? "cota") : r.status === 503 ? "semIA" : "falha");
  return ((await r.json()) as { livros: { titulo: string; autor: string }[] }).livros;
}

/** procura as capas dos livros lidos, dois de cada vez (a importação reaproveita essas buscas) */
let procurando = false;
const jaTentados = new Set<string>();
async function procurarCapas() {
  if (procurando) return;
  procurando = true;
  const um = async () => {
    for (;;) {
      const a = useFoto.getState().achados.find((x) => x.capa === undefined && !jaTentados.has(x.chave));
      if (!a) return;
      jaTentados.add(a.chave);
      const r = await buscarItem({ titulo: a.titulo, autor: a.autor || undefined }).catch(() => undefined);
      // o livro achado pode vir sem capa: usa a de outra edição igual ou procura em todas as fontes
      const igual = (t: string) => normalizar(t) === normalizar(a.titulo);
      const capa = r?.certo?.capa ?? r?.opcoes.find((o) => o.capa && igual(o.titulo))?.capa ?? (await procurarCapaAFundo([{ titulo: a.titulo, autor: a.autor || undefined }]).catch(() => undefined))?.capa;
      // enquanto procurava, a pessoa pode ter trocado o livro
      const agora = useFoto.getState().achados.find((x) => x.chave === a.chave);
      if (agora && agora.titulo === a.titulo && !agora.escolhido) mudar(a.chave, { capa: capa ?? "" });
    }
  };
  await Promise.all([um(), um()]);
  procurando = false;
}

function Ic({ d, tamanho = 20 }: { d: string; tamanho?: number }) {
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const CAMERA = "M4 8h3l1.5-2h7L17 8h3v11H4zM12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z";

/** os quatro cantos do visor */
function Cantos() {
  const base = "absolute size-7 border-rosa-claro";
  return (
    <span aria-hidden className="pointer-events-none absolute inset-3">
      <span className={`${base} top-0 left-0 rounded-tl-[12px] border-t-[3px] border-l-[3px]`} />
      <span className={`${base} top-0 right-0 rounded-tr-[12px] border-t-[3px] border-r-[3px]`} />
      <span className={`${base} bottom-0 left-0 rounded-bl-[12px] border-b-[3px] border-l-[3px]`} />
      <span className={`${base} right-0 bottom-0 rounded-br-[12px] border-r-[3px] border-b-[3px]`} />
    </span>
  );
}

/** desenho de uma prateleira dentro do visor, para mostrar como fotografar */
function Prateleira() {
  const lombadas = [[22, 108, "bg-azul"], [30, 124, "bg-rosa-claro"], [18, 96, "bg-manteiga"], [26, 116, "bg-citrico"], [20, 104, "bg-rosa-antigo"], [32, 128, "bg-creme"], [22, 100, "bg-azul"], [18, 112, "bg-manteiga"]] as const;
  return (
    <span aria-hidden className="flex items-end justify-center gap-1 border-b-4 border-creme/70 px-2">
      {lombadas.map(([l, a, cor], i) => (
        <span key={i} className={`rounded-t-[3px] ${cor}`} style={{ width: l, height: a }} />
      ))}
    </span>
  );
}

const FRASES = ["Olhando as lombadas…", "Lendo os títulos…", "Conferindo os autores…", "Quase lá, prateleira cheia demora um pouco…"];

function Lendo({ foto, cancelar }: { foto: string; cancelar: () => void }) {
  const [frase, setFrase] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setFrase((f) => Math.min(f + 1, FRASES.length - 1)), 3500);
    return () => clearInterval(t);
  }, []);
  return (
    <div>
      <style>{`@keyframes varredura{0%{top:4%}50%{top:94%}100%{top:4%}}@media (prefers-reduced-motion:reduce){.varredura{animation:none!important;top:50%}}`}</style>
      <div className="relative overflow-hidden rounded-[22px] bg-bordo-escuro">
        {/* eslint-disable-next-line @next/next/no-img-element -- foto local, não sai do aparelho como arquivo */}
        <img src={foto} alt="Sua foto da estante" className="max-h-[55vh] min-h-[260px] w-full object-cover opacity-80" />
        <span aria-hidden className="varredura absolute right-5 left-5 h-[3px] rounded-full bg-rosa-claro shadow-[0_0_18px_6px_rgba(245,165,198,.7)]" style={{ animation: "varredura 2.6s ease-in-out infinite" }} />
        <Cantos />
      </div>
      <p aria-live="polite" className="mt-4 text-center text-[15px] font-semibold text-ameixa">{FRASES[frase]}</p>
      <button type="button" onClick={cancelar} className="mx-auto mt-1 flex min-h-11 items-center px-4 text-[13px] font-semibold text-cinza">cancelar</button>
    </div>
  );
}

const ESTANTE: [EstanteImport, string][] = [["quero", "quero ler"], ["lido", "lido"], ["lendo", "lendo"], ["tenho", "só tenho"]];

function Cartao({ a, repetido }: { a: Achado; repetido: boolean }) {
  const [trocando, setTrocando] = useState(false);
  const [naCapa, setNaCapa] = useState(false);
  const [titulo, setTitulo] = useState(a.titulo);
  const [autor, setAutor] = useState(a.autor);
  const [opcoes, setOpcoes] = useState<LivroBusca[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const capa = a.capaMinha ?? a.capa;

  async function buscar() {
    const termo = `${titulo} ${autor}`.trim();
    if (termo.length < 2) return;
    setBuscando(true);
    const achados = await buscaDoApp(termo).catch(() => null);
    // título e autor juntos às vezes não acham nada: tenta só o título
    const lista = achados?.length ? achados : await buscaDoApp(titulo.trim() || termo).catch(() => []);
    setOpcoes(lista.slice(0, 10));
    setBuscando(false);
  }
  function abrirTroca() {
    setTrocando(!trocando);
    setTitulo(a.titulo);
    setAutor(a.autor);
    if (!trocando && !opcoes) void buscar();
  }
  function escolher(l: LivroBusca) {
    jaTentados.add(a.chave);
    mudar(a.chave, { titulo: l.titulo, autor: l.autor, capa: l.capa ?? "", escolhido: l, capaMinha: undefined, marcado: true });
    setTrocando(false);
    setOpcoes(null);
  }
  function usarDigitado() {
    if (!titulo.trim()) return;
    jaTentados.delete(a.chave);
    mudar(a.chave, { titulo: titulo.trim(), autor: autor.trim(), capa: undefined, escolhido: undefined });
    setTrocando(false);
    setOpcoes(null);
    void procurarCapas();
  }
  const campo = "w-full rounded-[10px] border border-bege bg-creme px-3 py-2 text-[14px] text-ameixa outline-none focus:border-bordo";
  const acao = "inline-flex min-h-10 flex-1 items-center justify-center rounded-full border border-bege px-3 text-[13px] font-semibold text-bordo hover:border-bordo";
  return (
    <li className={`p-3 ${cartao} ${a.marcado ? "" : "opacity-55"}`}>
      <div className="flex gap-3">
        <button type="button" onClick={() => setNaCapa(true)} aria-label={`ajeitar a capa de ${a.titulo}`} className="w-[64px] flex-none self-start">
          {capa === undefined ? (
            <span className="block aspect-[2/3] w-full animate-pulse rounded-[2px_5px_5px_2px] bg-papel" />
          ) : (
            <CapaLivro key={capa} titulo={a.titulo} capa={capa || undefined} cor={corDoLivro(normalizar(a.titulo))} className="w-full" />
          )}
        </button>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] leading-tight font-semibold text-ameixa">{a.titulo}</span>
          <span className="mt-0.5 block text-[13px] text-cinza">{a.autor || "autor não lido"}</span>
          {repetido ? <span className="mt-1 inline-block rounded-full bg-citacao-suave px-2 py-0.5 text-[11px] font-semibold text-citacao-tinta">já está na sua estante</span> : null}
        </span>
        <input type="checkbox" aria-label={`incluir ${a.titulo}`} checked={a.marcado} onChange={(e) => mudar(a.chave, { marcado: e.target.checked })} className="mt-1 size-6 flex-none accent-[var(--color-bordo)]" />
      </div>
      {a.marcado ? (
        <>
          <div className="mt-2 flex gap-2">
            <button type="button" aria-expanded={trocando} onClick={abrirTroca} className={acao}>{trocando ? "fechar" : "trocar livro"}</button>
            <button type="button" onClick={() => setNaCapa(true)} className={acao}>ajeitar capa</button>
          </div>
          {trocando ? (
            <div className="mt-2 rounded-[12px] bg-papel p-3">
              <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void buscar(); }}>
                <input aria-label="título" placeholder="título" value={titulo} onChange={(e) => setTitulo(e.target.value)} className={campo} />
                <input aria-label="autor" placeholder="autor" value={autor} onChange={(e) => setAutor(e.target.value)} className={campo} />
                <button type="submit" disabled={buscando} className="inline-flex h-11 w-full items-center justify-center rounded-full bg-bordo text-[14px] font-semibold text-creme disabled:opacity-40">{buscando ? "buscando…" : "buscar de novo"}</button>
              </form>
              {!buscando && opcoes?.length ? (
                <>
                  <p className="mt-3 text-[12px] font-semibold text-cinza">toque no livro certo:</p>
                  <ul className="mt-2 flex gap-3 overflow-x-auto pb-1">
                    {opcoes.map((o) => (
                      <li key={o.id} className="w-[84px] flex-none">
                        <button type="button" onClick={() => escolher(o)} className="block w-full text-left">
                          <CapaLivro titulo={o.titulo} capa={o.capa} cor={corDoLivro(o.id)} className="w-full [&>span:last-child]:hidden" />
                          <span className="mt-1 line-clamp-2 block text-[12px] leading-tight text-ameixa">{o.titulo}</span>
                          <span className="line-clamp-1 block text-[11px] text-cinza">{o.autor}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {!buscando && opcoes && !opcoes.length ? <p role="status" className="mt-3 text-[13px] text-cinza">Não achamos. Mude o nome e busque de novo, ou use só o que você digitou.</p> : null}
              <button type="button" onClick={usarDigitado} className="mt-1 min-h-10 text-[13px] font-semibold text-bordo">usar o nome que digitei</button>
            </div>
          ) : null}
          <div role="radiogroup" aria-label="estante" className="mt-2 grid grid-cols-4 gap-1 rounded-[12px] bg-papel p-1">
            {ESTANTE.map(([id, nome]) => (
              <button key={id} type="button" role="radio" aria-checked={a.estante === id} onClick={() => mudar(a.chave, { estante: id })} className={`min-h-10 rounded-[9px] text-[13px] ${a.estante === id ? "bg-bordo font-semibold text-creme" : "text-cinza"}`}>
                {nome}
              </button>
            ))}
          </div>
        </>
      ) : null}
      {naCapa ? <TrocarCapa titulo={a.titulo} autor={a.autor} atual={capa || undefined} onFechar={() => setNaCapa(false)} onEscolher={(nova) => mudar(a.chave, { capaMinha: nova })} /> : null}
    </li>
  );
}

/** foto da estante → leitura → revisão dos livros → entra pela importação, como os arquivos */
export function FotoDaEstante({ aoLer, voltar }: { aoLer: (itens: ItemImport[], arquivo: string, origem: string) => void; voltar: () => void }) {
  const camera = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const cancelo = useRef<AbortController | null>(null);
  const { achados, fotos } = useFoto();
  const [lendo, setLendo] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const meus = usePerfil((s) => s.livros);
  const titulos = new Set(meus.map((l) => normalizar(l.titulo)));

  useEffect(() => { void procurarCapas(); return () => cancelo.current?.abort(); }, []);

  async function fotografar(entrada: HTMLInputElement) {
    const arquivo = entrada.files?.[0];
    entrada.value = "";
    if (!arquivo) return;
    const foto = URL.createObjectURL(arquivo);
    const controle = new AbortController();
    cancelo.current = controle;
    setLendo(foto);
    setAviso(null);
    window.scrollTo(0, 0);
    try {
      const livros = await ler(arquivo, controle.signal);
      if (controle.signal.aborted) return;
      if (!livros.length) throw new Error("vazio");
      // outra foto soma à lista, sem repetir
      useFoto.setState((s) => {
        const tem = new Set(s.achados.map((a) => a.chave));
        const novos: Achado[] = [];
        for (const l of livros) {
          const chave = normalizar(l.titulo);
          if (tem.has(chave)) continue;
          tem.add(chave);
          jaTentados.delete(chave);
          novos.push({ chave, titulo: arrumarCaixa(l.titulo), autor: arrumarCaixa(l.autor), marcado: true, estante: "quero" });
        }
        return { achados: [...s.achados, ...novos], fotos: [...s.fotos, foto] };
      });
      void procurarCapas();
    } catch (e) {
      if (!controle.signal.aborted) setAviso(MENSAGEM[(e as Error).message] ?? MENSAGEM.falha);
    } finally {
      setLendo((atual) => (atual === foto ? null : atual));
    }
  }

  const marcados = achados.filter((a) => a.marcado);
  // o atalho passa por: lidos, só tenho, quero ler
  const todosEm = (e: EstanteImport) => marcados.length > 0 && marcados.every((a) => a.estante === e);
  const [seguinte, rotuloSeguinte]: [EstanteImport, string] = todosEm("lido") ? ["tenho", "marcar todos como só tenho"] : todosEm("tenho") ? ["quero", "marcar todos como quero ler"] : ["lido", "marcar todos como lidos"];
  const privacidade = <p className="mt-4 text-[12px] leading-snug text-cinza">A foto é enviada à IA do Google ou da Groq para ler os títulos, e o Google pode usá-la para melhorar os serviços dele. Enquadre só os livros. O Bookside não guarda a foto.</p>;
  const alerta = aviso ? <p role="alert" className="mt-3 rounded-[12px] bg-creme-quente p-3 text-[13px] font-semibold text-erro shadow-[0_0_0_1px_var(--color-linha)]">{aviso}</p> : null;

  return (
    <div>
      <input ref={camera} type="file" hidden accept="image/*" capture="environment" onChange={(e) => fotografar(e.target)} />
      <input ref={galeria} type="file" hidden accept="image/*" onChange={(e) => fotografar(e.target)} />
      <button type="button" onClick={voltar} className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo">‹ outras formas de importar</button>

      {lendo ? (
        <div className="mt-2">
          <Lendo foto={lendo} cancelar={() => { cancelo.current?.abort(); setLendo(null); }} />
        </div>
      ) : !achados.length ? (
        <>
          <Titulo nivel="tela">escanear estante</Titulo>
          <p className="mt-1 text-[14px] text-cinza">Uma foto, vários livros. Você confere tudo antes de salvar.</p>
          <button type="button" onClick={() => camera.current?.click()} aria-label="abrir a câmera" className="relative mt-4 flex h-[230px] w-full items-end justify-center rounded-[22px] bg-bordo pb-10">
            <Prateleira />
            <Cantos />
          </button>
          <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-[12px] leading-tight text-tinta-suave">
            {[["M4 6h16M4 18h16M8 6v12M13 6v12", "uma prateleira por vez"], ["M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1.5 1.5M16.500 16.500 18 18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "boa luz, sem reflexo"], ["M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5", "de perto e de frente"]].map(([d, texto]) => (
              <li key={texto} className={`flex flex-col items-center gap-1.5 px-2 py-3 text-bordo ${cartao}`}>
                <Ic d={d} />
                <span className="text-tinta-suave">{texto}</span>
              </li>
            ))}
          </ul>
          {alerta}
          <button type="button" onClick={() => camera.current?.click()} className={`mt-4 ${botao}`}>
            <Ic d={CAMERA} tamanho={18} />
            Tirar foto
          </button>
          <button type="button" onClick={() => galeria.current?.click()} className={`mt-2 ${botaoLinha}`}>Escolher da galeria</button>
          {privacidade}
        </>
      ) : (
        <div className="group/revisao">
          <div className="mt-2 flex items-center gap-2">
            {fotos.map((f, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={f} src={f} alt={`foto ${i + 1}`} className="size-12 rounded-[10px] object-cover" />
            ))}
          </div>
          <h1 className="mt-3 font-revista text-[32px] leading-none text-ameixa tabular-nums">{achados.length} {achados.length === 1 ? "livro" : "livros"}</h1>
          <p className="mt-1.5 text-[14px] text-cinza">Confira o que foi lido: desmarque o que veio errado, corrija o nome e escolha a estante.</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3">
            <button type="button" onClick={() => marcados.forEach((a) => mudar(a.chave, { estante: seguinte }))} className="min-h-11 text-[13px] font-semibold text-bordo">{rotuloSeguinte}</button>
            <button type="button" onClick={limparFoto} className="min-h-11 text-[13px] text-cinza">começar de novo</button>
          </div>
          <ul className="space-y-2">
            {achados.map((a) => (
              <Cartao key={a.chave} a={a} repetido={titulos.has(normalizar(a.titulo))} />
            ))}
          </ul>
          {alerta}
          <button type="button" onClick={() => camera.current?.click()} className={`mt-4 ${botaoLinha}`}>
            <Ic d={CAMERA} tamanho={18} />
            Fotografar outra prateleira
          </button>
          <button type="button" onClick={() => galeria.current?.click()} className="mx-auto flex min-h-11 items-center text-[13px] font-semibold text-bordo">escolher da galeria</button>
          {privacidade}
          <div className="sticky bottom-[calc(env(safe-area-inset-bottom,0px)+84px)] z-10 mt-3 group-has-[[aria-expanded=true]]/revisao:static lg:bottom-4">
            <button
              type="button"
              disabled={!marcados.length}
              onClick={() => aoLer(marcados.map((a) => ({ titulo: a.titulo, autor: a.autor || undefined, estante: a.estante, formato: "fisico", tenho: true, escolhido: a.escolhido, capaEscolhida: a.capaMinha })), "livros físicos", "Foto da estante")}
              className={`${botao} shadow-[0_10px_24px_-10px_rgba(43,20,32,.6)]`}
            >
              Continuar com {marcados.length} {marcados.length === 1 ? "livro" : "livros"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
