"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { CapaLivro } from "@/components/CapaLivro";
import cartao from "@/components/comunidade/Comunidade.module.css";
import { usePintura } from "@/components/comunidade/cores";
import { CampoComMencoes } from "@/components/comunidade/Mencoes";
import { EtiquetaDe } from "@/components/comunidade/Selo";
import { acompanharTeclado } from "@/components/PainelContextual";
import { Avatar } from "@/components/social/Pessoas";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { useBuscaLivros } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { usePerfil } from "@/lib/perfil-store";
import { enquetesProntas, LIMITE_DO_TRECHO, publicarAtividade, type LivroAtividade } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";
import css from "./Compor.module.css";

type Tipo = "papo" | "livro" | "trecho" | "enquete" | "indicacao";
const TIPOS: { id: Tipo; nome: string; convite: string; desenho: ReactNode }[] = [
  { id: "papo", nome: "papo", convite: "o que está acontecendo?", desenho: <path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z" /> },
  { id: "livro", nome: "livro", convite: "o que você está achando?", desenho: <path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2zM12 6.5v13" /> },
  { id: "trecho", nome: "trecho", convite: "copie aqui a frase que ficou com você", desenho: <path d="M9 7H5v5h4zm0 5c0 3-1 4-3 5M19 7h-4v5h4zm0 5c0 3-1 4-3 5" /> },
  { id: "enquete", nome: "enquete", convite: "qual é a pergunta?", desenho: <path d="M5 20V12M12 20V5M19 20v-6" /> },
  { id: "indicacao", nome: "indicação", convite: "que tipo de livro você procura?", desenho: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z" /> },
];

type Rascunho = { tipo: Tipo; texto: string; opcoes: string[]; livro: LivroAtividade | null };
const CHAVE = "bookside-rascunho";
const lerRascunho = (): Rascunho | null => {
  try { return JSON.parse(sessionStorage.getItem(CHAVE) ?? "null") as Rascunho | null; } catch { return null; }
};

/** a janela de publicar: escreve-se já vendo como a publicação vai aparecer na comunidade */
export function Compor({ aoFechar, onPublicado }: { aoFechar: () => void; onPublicado: () => void }) {
  const foto = usePerfil((s) => s.foto);
  const nome = usePerfil((s) => s.nome);
  const livros = usePerfil((s) => s.livros);
  const [guardado] = useState(lerRascunho);
  const [tipo, setTipo] = useState<Tipo>(guardado?.tipo ?? "papo");
  const [texto, setTexto] = useState(guardado?.texto ?? "");
  const [opcoes, setOpcoes] = useState(guardado?.opcoes ?? ["", ""]);
  // começa com a leitura em andamento, que é o mais provável
  const [livro, setLivro] = useState<LivroAtividade | null>(() => {
    const lendo = livros.find((l) => l.status === "lendo");
    return guardado?.livro ?? (lendo ? { id: lendo.id, titulo: lendo.titulo, autor: lendo.autor, capa: lendo.capa } : null);
  });
  const [trocando, setTrocando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const folha = useRef<HTMLDialogElement>(null);
  const publicado = useRef(false);

  const atual = TIPOS.find((t) => t.id === tipo)!;
  const comLivro = tipo === "livro" || tipo === "trecho";
  const preenchidas = opcoes.map((o) => o.trim()).filter(Boolean);
  const limite = tipo === "trecho" ? LIMITE_DO_TRECHO : 600;
  const passou = texto.length - limite;
  const pode = !!texto.trim() && passou <= 0 && !enviando && !trocando && (!comLivro || !!livro) && (tipo !== "enquete" || preenchidas.length >= 2);

  // fechar sem publicar não perde o que já foi escrito
  const rascunho = useRef<Rascunho>({ tipo, texto, opcoes, livro });
  useEffect(() => { rascunho.current = { tipo, texto, opcoes, livro }; });
  useEffect(() => {
    const d = folha.current;
    d?.showModal();
    const soltar = acompanharTeclado(d);
    d?.querySelector("textarea")?.focus({ preventScroll: true });
    return () => {
      soltar();
      d?.close();
      const r = rascunho.current;
      try {
        if (!publicado.current && (r.texto.trim() || r.opcoes.some((o) => o.trim()))) sessionStorage.setItem(CHAVE, JSON.stringify(r));
        else sessionStorage.removeItem(CHAVE);
      } catch { /* sem armazenamento */ }
    };
  }, []);
  // vindo do card "pergunte à comunidade" (?postar=enquete|indicacao): já abre no tipo pedido
  useEffect(() => {
    const pedido = new URLSearchParams(location.search).get("postar");
    if (pedido === "enquete" || pedido === "indicacao") void escolher(pedido);
  }, []);

  async function escolher(t: Tipo) {
    setTipo(t);
    setTrocando(false);
    setAviso("");
    if (t === "enquete" && !(await enquetesProntas().catch(() => false))) {
      setAviso("a enquete aparece depois que o banco for atualizado.");
      setTipo("papo");
    }
  }

  function sair() {
    const d = folha.current;
    if (!d || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return aoFechar();
    d.dataset.saindo = "";
    setTimeout(aoFechar, 170);
  }

  async function publicar() {
    if (!pode) return;
    setEnviando(true);
    setAviso("");
    try {
      const r = await publicarAtividade(comLivro
        ? { tipo: tipo === "trecho" ? "trecho" : "post", livro: livro!, texto, explicito: true }
        : {
            tipo: "post",
            livro: { id: `solto-${crypto.randomUUID()}`, titulo: "", autor: "", ...(tipo === "papo" ? {} : { pedido: tipo as "enquete" | "indicacao" }), ...(tipo === "enquete" ? { opcoes: preenchidas } : {}) },
            texto,
            explicito: true,
          });
      if (r === null) throw new Error("sem conta");
      publicado.current = true;
      onPublicado();
    } catch (x) {
      setAviso((x as { code?: string })?.code === "23514" ? "o banco do app precisa ser atualizado para isso." : "não deu para publicar agora. tente de novo.");
      setEnviando(false);
    }
  }

  // o texto aparece com a mesma cara que terá na lista
  const letra = tipo === "trecho" ? "font-accent text-[17px] leading-[1.6] italic" : tipo === "livro" ? "text-[16px] leading-normal" : "text-[17px] leading-snug font-semibold";
  const pintura = usePintura(livro ?? { id: "sem-livro", titulo: "", autor: "" });

  return (
    <dialog ref={folha} aria-label="novo post" className={css.folha} onCancel={(e) => { e.preventDefault(); sair(); }} onClick={(e) => { if (e.target === e.currentTarget) sair(); }}>
      <header className="grid flex-none grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pt-4 pb-3">
        <button type="button" onClick={sair} aria-label="fechar" className="grid size-11 flex-none place-items-center rounded-full bg-papel text-ameixa [[data-modo=escuro]_&]:bg-white/10">
          <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <h2 className="text-center !text-[17px] font-semibold">novo post</h2>
        <button type="button" disabled={!pode} onClick={() => void publicar()} className="min-h-11 justify-self-end rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme disabled:opacity-40">{enviando ? "publicando…" : "publicar"}</button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
        {trocando ? <EscolherLivro aoEscolher={(l) => { setLivro(l); setTrocando(false); }} aoVoltar={() => setTrocando(false)} /> : (
          <div className="flex min-h-full gap-3">
            <div className="flex flex-none flex-col items-center">
              <Avatar pessoa={{ id: "", usuario: "", nome, foto: foto ?? null }} tamanho={36} />
              <span aria-hidden className="mt-2 w-px flex-1 bg-linha" />
            </div>
            <div className="min-w-0 flex-1 pb-2">
              <p className="flex min-h-7 items-center gap-2">
                <b className="text-[13px] font-semibold">você</b><span className="text-[11px] text-cinza">agora</span>
                <span className="ml-auto"><EtiquetaDe tipo={tipo === "papo" || tipo === "livro" ? "post" : tipo} nome={tipo === "papo" ? "papo" : undefined} /></span>
              </p>
              <div className={`mt-1 ${css.campo} ${letra}`} style={tipo === "trecho" ? pintura : undefined}>
                <p aria-hidden className={`${css.copia} min-h-12`}><span className={tipo === "trecho" && texto ? cartao.grifo : ""}>{texto || atual.convite}</span>{" "}</p>
                {tipo === "trecho"
                  // sem cortar calado: quem cola uma frase longa vê quanto falta tirar
                  ? <textarea value={texto} onChange={(e) => setTexto(e.target.value)} aria-label={atual.convite} aria-describedby="limite-texto" placeholder={atual.convite} className="placeholder:text-cinza" />
                  : <div><CampoComMencoes value={texto} onChange={setTexto} maxLength={Math.max(600, texto.length)} placeholder={atual.convite} className="placeholder:text-cinza" /></div>}
              </div>

              {tipo === "enquete" ? (
                <div className="mt-3 space-y-2">
                  {opcoes.map((o, i) => (
                    <input key={i} value={o} maxLength={60} onChange={(e) => setOpcoes(opcoes.map((x, j) => (j === i ? e.target.value : x)))} aria-label={`opção ${i + 1}`} placeholder={`opção ${i + 1}`} className="h-11 w-full rounded-2xl border border-linha bg-transparent px-4 text-[16px] outline-none placeholder:text-cinza focus:border-bordo" />
                  ))}
                  {opcoes.length < 4 ? <button type="button" onClick={() => setOpcoes([...opcoes, ""])} className="min-h-11 text-[13px] font-semibold text-bordo">+ opção</button> : null}
                </div>
              ) : null}

              {comLivro ? livro ? (
                <div style={pintura} className={`${cartao.vivo} mt-3 flex items-center gap-3 rounded-2xl p-2 pr-3`}>
                  <CapaAuto livro={livro} className="w-9 flex-none [&>span:last-child]:hidden" />
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 text-[13px] leading-tight font-semibold">{tituloLimpo(livro.titulo)}</span><span className="mt-1 block truncate text-[11px] opacity-75">{livro.autor}</span></span>
                  <button type="button" onClick={() => setTrocando(true)} className="min-h-10 flex-none rounded-full bg-white/50 px-4 text-[12px] font-semibold [[data-modo=escuro]_&]:bg-white/20">trocar</button>
                </div>
              ) : (
                <button type="button" onClick={() => setTrocando(true)} className="mt-3 min-h-14 w-full rounded-2xl border border-dashed border-campo px-4 text-left text-[13px] font-semibold text-bordo">+ escolher o livro</button>
              ) : null}

              <p id="limite-texto" className={`mt-2 text-right text-[12px] ${passou > 0 ? "font-semibold text-erro" : "text-cinza"}`}>
                {passou > 0 ? `passou ${passou} ${passou === 1 ? "letra" : "letras"} do limite · ` : ""}{texto.length}/{limite}
              </p>
              {aviso ? <p role="alert" className="mt-2 text-[13px] text-erro">{aviso}</p> : null}
            </div>
          </div>
        )}
      </div>

      <div role="radiogroup" aria-label="tipo de post" className="flex flex-none justify-between border-t border-linha px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {TIPOS.map((t) => {
          const on = t.id === tipo;
          return (
            <button key={t.id} type="button" role="radio" aria-checked={on} onClick={() => void escolher(t.id)} className={`flex min-w-14 flex-col items-center gap-1 text-[11px] font-semibold ${on ? "text-bordo" : "text-cinza"}`}>
              <span className={`grid size-11 place-items-center rounded-full transition-colors ${on ? "bg-rosa-fundo [[data-modo=escuro]_&]:bg-bordo [[data-modo=escuro]_&]:text-creme" : "bg-papel [[data-modo=escuro]_&]:bg-white/10"}`}><svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{t.desenho}</svg></span>
              {t.nome}
            </button>
          );
        })}
      </div>
    </dialog>
  );
}

/** a escolha do livro, na mesma janela: primeiro os da estante, depois a busca em qualquer lugar */
function EscolherLivro({ aoEscolher, aoVoltar }: { aoEscolher: (l: LivroAtividade) => void; aoVoltar: () => void }) {
  const livros = usePerfil((s) => s.livros);
  const [termo, setTermo] = useState("");
  const busca = useBuscaLivros(termo, { sugerir: false });
  const t = termo.trim().toLowerCase();
  const meus = [...livros].sort((a, b) => (a.status === "lendo" ? 0 : 1) - (b.status === "lendo" ? 0 : 1) || (b.lidoEm ?? b.adicionadoEm ?? "").localeCompare(a.lidoEm ?? a.adicionadoEm ?? ""));
  const daEstante = meus.filter((l) => !t || `${tituloLimpo(l.titulo)} ${l.autor}`.toLowerCase().includes(t)).slice(0, t ? 6 : 12);
  const deFora = t.length >= 2 && busca.estado === "pronto" ? busca.resultados.filter((r) => !meus.some((m) => m.id === r.id)).slice(0, 6) : [];
  return (
    <div>
      <div className="flex items-center gap-2 p-1">
        <button type="button" onClick={aoVoltar} aria-label="voltar ao texto" className="grid size-11 flex-none place-items-center text-bordo"><svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></button>
        <input type="search" autoFocus value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="título ou autoria" aria-label="procurar livro" className="h-12 min-w-0 flex-1 rounded-full bg-papel px-5 text-[16px] [[data-modo=escuro]_&]:bg-white/10 outline-none placeholder:text-cinza focus:outline-2 focus:outline-bordo" />
      </div>
      <ul className="mt-3">
        {[...daEstante, ...deFora].map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => aoEscolher({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa })} className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-papel">
              <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-8 flex-none [&>span:last-child]:hidden" />
              <span className="min-w-0"><span className="block truncate text-[15px] font-semibold">{tituloLimpo(l.titulo)}</span><span className="block truncate text-[12px] text-cinza">{l.autor}</span></span>
            </button>
          </li>
        ))}
      </ul>
      {t.length >= 2 && busca.estado === "carregando" ? <Carregamento texto="buscando livros…" /> : null}
      {!daEstante.length && !deFora.length && busca.estado !== "carregando" ? <p className="px-2 py-3 text-[13px] text-cinza">{t.length >= 2 ? "não achei esse livro. tente pelo nome de quem escreveu." : "digite o título ou a autoria."}</p> : null}
    </div>
  );
}
