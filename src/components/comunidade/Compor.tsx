"use client";

import { CampoComMencoes } from "./Mencoes";
import { useState, useEffect, useRef } from "react";
import { Janela } from "@/components/feed/Publicar";
import { Avatar } from "@/components/social/Pessoas";
import { usePerfil } from "@/lib/perfil-store";
import { enquetesProntas, publicarAtividade } from "@/lib/social";

type Formato = "texto" | "enquete" | "indicacao";

const CONVITE: Record<Formato, string> = {
  texto: "o que está acontecendo?",
  enquete: "qual é a pergunta?",
  indicacao: "que tipo de livro você procura?",
};

/** o campo do topo do feed: escrever sem precisar de um livro, fazer enquete ou pedir indicação */
export function Compor({ onPublicado }: { onPublicado: () => void }) {
  const foto = usePerfil((s) => s.foto);
  const nome = usePerfil((s) => s.nome);
  const [formato, setFormato] = useState<Formato>("texto");
  const [texto, setTexto] = useState("");
  const [opcoes, setOpcoes] = useState(["", ""]);
  const [livro, setLivro] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const preenchidas = opcoes.map((o) => o.trim()).filter(Boolean);
  const pode = !!texto.trim() && (formato !== "enquete" || preenchidas.length >= 2) && !enviando;
  const caixa = useRef<HTMLDivElement>(null);
  // vindo do card "pergunte à comunidade" (?postar=enquete|indicacao): já abre no formato e rola até aqui
  useEffect(() => {
    const pedido = new URLSearchParams(location.search).get("postar");
    if (pedido === null) return;
    if (pedido === "enquete" || pedido === "indicacao") void escolher(pedido);
    caixa.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    caixa.current?.querySelector("textarea")?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function escolher(f: Formato) {
    const novo = formato === f ? "texto" : f;
    setFormato(novo);
    setAviso("");
    if (novo === "enquete" && !(await enquetesProntas().catch(() => false))) {
      setAviso("a enquete aparece depois que o banco for atualizado.");
      setFormato("texto");
    }
  }

  async function publicar() {
    if (!pode) return;
    setEnviando(true);
    setAviso("");
    try {
      const r = await publicarAtividade({
        tipo: "post",
        livro: { id: `solto-${crypto.randomUUID()}`, titulo: "", autor: "", ...(formato === "texto" ? {} : { pedido: formato }), ...(formato === "enquete" ? { opcoes: preenchidas } : {}) },
        texto,
        explicito: true,
      });
      if (r === null) throw new Error("sem conta");
      setTexto("");
      setOpcoes(["", ""]);
      setFormato("texto");
      onPublicado();
    } catch {
      setAviso("não deu para publicar agora. tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  const icone = (ativa: boolean) => `grid size-9 place-items-center rounded-full border ${ativa ? "border-bordo bg-bordo text-creme" : "border-linha text-cinza hover:text-ameixa"}`;
  const ficha = (ativa: boolean) => `flex min-h-9 items-center rounded-full border px-3 text-[12px] font-bold ${ativa ? "border-bordo bg-bordo text-creme" : "border-linha text-cinza"}`;

  return (
    <div ref={caixa} className="rounded-[18px] bg-creme-quente p-3">
      <div className="flex gap-2.5">
        <span className="flex-none"><Avatar pessoa={{ id: "", usuario: "", nome, foto: foto ?? null }} tamanho={30} /></span>
        <CampoComMencoes value={texto} onChange={setTexto} maxLength={600} rows={texto.length > 40 ? 3 : 1} placeholder={CONVITE[formato]} className="min-w-0 flex-1 resize-none bg-transparent pt-1 text-[16px] leading-[22px] outline-none placeholder:text-cinza" />
      </div>
      {formato === "enquete" ? (
        <div className="mt-2 space-y-1.5 pl-10">
          {opcoes.map((o, i) => (
            <input key={i} value={o} maxLength={60} onChange={(e) => setOpcoes(opcoes.map((x, j) => (j === i ? e.target.value : x)))} aria-label={`opção ${i + 1}`} placeholder={`opção ${i + 1}`} className="h-10 w-full rounded-[12px] border border-linha bg-transparent px-3 text-[16px] outline-none focus:border-bordo" />
          ))}
          {opcoes.length < 4 ? <button type="button" onClick={() => setOpcoes([...opcoes, ""])} className="min-h-9 text-[12px] font-bold text-bordo">+ opção</button> : null}
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {/* ícones no lugar dos nomes: o nome aparece ao passar o dedo/mouse e fica para leitores de tela */}
        <button type="button" title="enquete" aria-label="enquete" aria-pressed={formato === "enquete"} onClick={() => void escolher("enquete")} className={icone(formato === "enquete")}>
          <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 20V12M12 20V5M19 20v-6" /></svg>
        </button>
        <button type="button" title="indicação" aria-label="indicação" aria-pressed={formato === "indicacao"} onClick={() => void escolher("indicacao")} className={icone(formato === "indicacao")}>
          <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 3.5l2.4 5.3 5.6.5-4.2 3.8 1.2 5.6L12 16l-5 2.7 1.2-5.6-4.2-3.8 5.6-.5z" /></svg>
        </button>
        <button type="button" title="livro" aria-label="livro" onClick={() => setLivro(true)} className={icone(false)}>
          <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2zM12 6.5v13" /></svg>
        </button>
        <button type="button" disabled={!pode} onClick={() => void publicar()} className="ml-auto flex min-h-9 items-center rounded-full bg-bordo px-4 text-[12px] font-bold text-creme disabled:opacity-40">{enviando ? "publicando…" : "publicar"}</button>
      </div>
      {aviso ? <p role="status" className="mt-1.5 text-[12px] text-erro">{aviso}</p> : null}
      {livro ? <Janela onFechar={() => setLivro(false)} onPublicado={() => { setLivro(false); onPublicado(); }} /> : null}
    </div>
  );
}
