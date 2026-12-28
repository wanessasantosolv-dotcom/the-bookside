"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { useEffect, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { useBuscaLivros } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { usePerfil } from "@/lib/perfil-store";
import { LIMITE_DO_TRECHO, publicarAtividade, type LivroAtividade } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

type Tipo = "post" | "trecho";

/** "publicar": um comentário ou um trecho sobre um livro, direto no feed. */
export function Publicar({ onPublicado, discreto = false }: { onPublicado: () => void; discreto?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const foto = usePerfil((s) => s.foto);
  return (
    <>
      {discreto ? <button type="button" onClick={() => setAberto(true)} className="min-h-11 text-[15px] font-semibold text-bordo">publicar</button> : <button type="button" onClick={() => setAberto(true)}
        className="flex w-full items-center gap-3 rounded-xl border border-linha bg-creme-quente p-3 text-left transition-colors hover:border-bordo sm:gap-3">
        {foto ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={foto} alt="" className="size-8 flex-none rounded-full object-cover"/>
        ) : (
          <span aria-hidden className="grid size-8 flex-none place-items-center rounded-full bg-papel text-cinza">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
          </span>
        )}
        <span className="min-w-0 flex-1 font-texto text-[12px] font-normal leading-snug text-cinza sm:text-[13px]">Compartilhe sua leitura...</span>
        <span className="flex min-h-8 flex-none items-center gap-2 rounded-md bg-bordo px-3 text-[11px] font-semibold text-creme sm:text-xs">
          Publicar <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </span>
      </button>}
      {aberto ? <Janela onFechar={() => setAberto(false)} onPublicado={() => { setAberto(false); onPublicado(); }}/> : null}
    </>
  );
}

export function Janela({
  onFechar,
  onPublicado,
}: {
  onFechar: () => void;
  onPublicado: () => void;
}) {
  const livros = usePerfil((s) => s.livros);
  const meus = [...livros].sort(
    (a, b) =>
      (a.status === "lendo" ? 0 : 1) - (b.status === "lendo" ? 0 : 1) ||
      (b.lidoEm ?? b.adicionadoEm ?? "").localeCompare(
        a.lidoEm ?? a.adicionadoEm ?? "",
      ),
  );
  const [livro, setLivro] = useState<LivroAtividade | null>(
    meus[0]?.status === "lendo"
      ? {
          id: meus[0].id,
          titulo: meus[0].titulo,
          autor: meus[0].autor,
          capa: meus[0].capa,
        }
      : null,
  );
  const [trocando, setTrocando] = useState(!livro);
  const [termo, setTermo] = useState("");
  const [tipo, setTipo] = useState<Tipo>("post");
  const [texto, setTexto] = useState("");
  const limite = tipo === "trecho" ? LIMITE_DO_TRECHO : 600;
  const passou = texto.length - limite;
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const busca = useBuscaLivros(termo, { sugerir: false });

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onFechar]);

  const daEstante = meus
    .filter(
      (l) =>
        !termo.trim() ||
        `${tituloLimpo(l.titulo)} ${l.autor}`.toLowerCase().includes(termo.toLowerCase()),
    )
    .slice(0, 6);
  const deFora =
    termo.trim().length >= 2 && busca.estado === "pronto"
      ? busca.resultados
          .filter((r) => !meus.some((m) => m.id === r.id))
          .slice(0, 5)
      : [];

  async function publicar() {
    if (!livro || !texto.trim() || passou > 0) return;
    setEnviando(true);
    setErro(null);
    try {
      const r = await publicarAtividade({ tipo, livro, texto, explicito: true });
      if (r === null) throw new Error("sem conta");
      onPublicado();
    } catch (x) {
      const e = x as { code?: string; message?: string };
      setErro(
        e?.code === "23514"
          ? "o banco do app precisa ser atualizado: rode de novo o arquivo supabase/social.sql no SQL Editor do Supabase."
          : "não deu para publicar agora. tente de novo.",
      );
      setEnviando(false);
    }
  }

  const escolher = (l: LivroAtividade) => {
    setLivro({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa });
    setTrocando(false);
    setTermo("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#38252c]/40 sm:items-center"
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="publicar-titulo"
        className="max-h-[92dvh] w-full max-w-[520px] animate-subir overflow-y-auto rounded-t-[16px] bg-creme px-6 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] sm:rounded-[16px]"
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="publicar-titulo"
            className="font-display text-[28px] leading-[1.1] font-semibold italic text-bordo"
          >
            publicar
          </h2>
          <button
            type="button"
            onClick={onFechar}
            aria-label="fechar"
            className="-mt-1 -mr-2 flex size-11 items-center justify-center text-xl text-cinza"
          >
            ×
          </button>
        </div>

        {/* o livro */}
        <p className="mt-4 text-[11px] font-semibold tracking-[.12em] text-bordo uppercase">
          sobre qual livro?
        </p>
        {livro && !trocando ? (
          <div className="mt-2 flex items-center gap-3 rounded-[12px] border border-bordo bg-rosa-fundo/40 p-3">
            <CapaLivro
              titulo={tituloLimpo(livro.titulo)}
              capa={livro.capa}
              cor={corDoLivro(livro.id)}
              className="w-10 [&>span:last-child]:hidden"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-base font-semibold italic">
                {tituloLimpo(livro.titulo)}
              </span>
              <span className="block truncate text-xs text-cinza">
                {livro.autor}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setTrocando(true)}
              className="min-h-9 px-2 text-xs font-semibold text-bordo underline underline-offset-4"
            >
              trocar
            </button>
          </div>
        ) : (
          <div className="mt-2">
            <input
              type="search"
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="procure na sua estante ou em qualquer lugar"
              autoFocus
              className="h-12 w-full rounded-[12px] border border-bege bg-creme-quente px-4 text-[15px] outline-none focus:border-bordo focus:ring-1 focus:ring-bordo"
            />
            <ul className="mt-2 divide-y divide-linha/70 rounded-[12px] border border-linha">
              {[...daEstante, ...deFora].map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => escolher(l)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-rosa-fundo/50"
                  >
                    <CapaLivro
                      titulo={tituloLimpo(l.titulo)}
                      capa={l.capa}
                      cor={corDoLivro(l.id)}
                      className="w-8 flex-none [&>span:last-child]:hidden"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {tituloLimpo(l.titulo)}
                      </span>
                      <span className="block truncate text-xs text-cinza">
                        {l.autor}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
              {busca.estado === "carregando" ? (
                <li><Carregamento texto="buscando livros…"/></li>
              ) : null}
              {!daEstante.length &&
              !deFora.length &&
              busca.estado !== "carregando" ? (
                <li className="px-4 py-3 font-accent text-sm italic text-cinza">
                  digite o título ou a autoria.
                </li>
              ) : null}
            </ul>
          </div>
        )}

        {/* o tipo */}
        <div
          role="radiogroup"
          aria-label="tipo de publicação"
          className="mt-5 flex gap-2"
        >
          {(
            [
              ["post", "um comentário"],
              ["trecho", "um trecho do livro"],
            ] as const
          ).map(([id, r]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={tipo === id}
              onClick={() => setTipo(id)}
              className={`flex min-h-9 items-center rounded-pill px-4 text-[13px] transition-colors ${
                tipo === id
                  ? "bg-bordo font-semibold text-creme"
                  : "bg-creme-quente font-medium text-cinza hover:text-ameixa"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <label className="mt-3 block">
          <span className="sr-only">
            {tipo === "post" ? "seu comentário" : "o trecho"}
          </span>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={tipo === "trecho" ? undefined : 600}
            aria-describedby="limite-texto"
            rows={4}
            placeholder={
              tipo === "post"
                ? "o que você está achando? sem spoiler, hein ✦"
                : "copie aqui o trecho que ficou com você"
            }
            className={`w-full resize-none rounded-[16px] border border-campo bg-creme-quente px-4 py-3 text-[15px] leading-relaxed text-tinta outline-none placeholder:text-cinza focus:border-bordo ${
              tipo === "trecho" ? "font-revista text-[17px] italic" : ""
            }`}
          />
        </label>
        <p id="limite-texto" className={`text-right text-[12px] ${passou > 0 ? "font-semibold text-erro" : "text-cinza"}`}>
          {passou > 0 ? `passou ${passou} ${passou === 1 ? "letra" : "letras"} do limite · ` : ""}{texto.length}/{limite}
        </p>
        {erro ? (
          <p role="alert" className="mt-2 text-[13px] text-bordo">
            {erro}
          </p>
        ) : null}
        <button
          type="button"
          onClick={publicar}
          disabled={!livro || trocando || !texto.trim() || passou > 0 || enviando}
          className="mt-4 h-12 w-full rounded-pill bg-bordo text-sm font-semibold text-creme hover:bg-bordo-suave disabled:opacity-45"
        >
          {enviando ? "publicando…" : "publicar no feed"}
        </button>
      </div>
    </div>
  );
}
