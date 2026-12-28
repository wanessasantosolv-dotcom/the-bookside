"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CapaAuto } from "@/components/CapaAuto";
import { urlCapaCache } from "@/components/CapaLivro";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

type Acao = { href: string; nome: string; icone: string };
const FOCO: Acao = { href: "/foco", nome: "iniciar foco", icone: "M12 9v4l3 2 M9 2h6 M12 2v3 M18 6l2-2 M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16z" };
/** agrupados pelo que a pessoa quer fazer, em vez de uma fila de oito atalhos iguais */
const GRUPOS: { titulo: string; acoes: Acao[] }[] = [
  { titulo: "seus livros", acoes: [
    { href: "/buscar", nome: "buscar e adicionar", icone: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-3.5-3.5" },
    { href: "/livro/novo", nome: "cadastrar à mão", icone: "M4 20h4L19 9l-4-4L4 16v4z M14 6l4 4" },
    { href: "/estantes/importar?foto=1", nome: "escanear estante", icone: "M4 8h3l1.5-2h7L17 8h3v11H4z M12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z" },
    { href: "/estantes/importar", nome: "importar leituras", icone: "M12 4v11 M7 10l5 5 5-5 M5 20h14" },
  ] },
  { titulo: "sobre o que você leu", acoes: [
    { href: "/avaliar", nome: "escrever uma review", icone: "M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z" },
  ] },
  { titulo: "com outras pessoas", acoes: [
    { href: "/co-read/novo", nome: "ler junto", icone: "M8 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M16 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M3 20c.6-3 2.6-5 5-5s4.4 2 5 5 M11 20c.6-3 2.6-5 5-5s4.4 2 5 5" },
    { href: "/clubes/novo", nome: "criar um clube", icone: "M4 6h16v12H4z M4 10h16 M9 6v12" },
    { href: "/desafios/novo", nome: "começar um desafio", icone: "M7 3h10v6a5 5 0 0 1-10 0V3z M7 5H3v3a4 4 0 0 0 5 4 M17 5h4v3a4 4 0 0 1-5 4 M12 14v6 M8 21h8" },
  ] },
];

const Icone = ({ d }: { d: string }) => (
  <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {d.split(" M").map((p, i) => (
      <path key={i} d={i ? `M${p}` : p} />
    ))}
  </svg>
);

/** o + do app: registrar leitura e os atalhos de adicionar (no meio do menu de baixo) */
export function BotaoMais() {
  const [aberto, setAberto] = useState(false);
  const livros = usePerfil((s) => s.livros);
  const lendo = livros.filter((l) => l.status === "lendo").slice(0, 2);

  // A capa de quem está lendo já fica pronta antes de abrir o menu.
  const capasAtuais = lendo.map(l => l.capa ?? "").join("\n");
  useEffect(() => {
    for (const capa of capasAtuais.split("\n").filter(Boolean)) {
      const url = urlCapaCache(capa);
      if (url) { const img = new Image(); img.src = url; }
    }
  }, [capasAtuais]);

  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [aberto]);

  return (
    <div className="flex-none">
      <button
        type="button"
        aria-expanded={aberto}
        aria-label={aberto ? "fechar" : "adicionar ou registrar leitura"}
        onClick={() => setAberto((v) => !v)}
        className="flex size-[60px] shadow-lg lg:size-[52px] items-center justify-center rounded-full bg-bordo text-creme hover:bg-ameixa active:scale-95"
      >
        <svg aria-hidden width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`transition-transform duration-200 motion-reduce:transition-none ${aberto ? "rotate-45" : ""}`}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      {aberto && typeof document !== "undefined" ? createPortal(
        <>
          <div aria-hidden className="fixed inset-0 z-[60] bg-black/40" onClick={() => setAberto(false)} />
          <div
            role="menu"
            aria-label="adicionar"
            className="fixed inset-x-3 bottom-[calc(86px+var(--menu-baixo))] z-[61] mx-auto max-h-[calc(100dvh-132px-var(--menu-baixo))] w-auto max-w-[440px] lg:bottom-[104px] lg:max-h-[calc(100dvh-150px)] overflow-y-auto overscroll-contain rounded-[24px] bg-creme-quente px-4 pb-4 pt-3 text-left shadow-[0_18px_40px_-16px_rgba(0,0,0,.45)]"
          >
            <span aria-hidden className="mx-auto mb-3 block h-1 w-9 rounded-full bg-linha" />
            <Link href={FOCO.href} role="menuitem" onClick={() => setAberto(false)} className="flex min-h-12 items-center justify-center gap-3 rounded-full bg-bordo text-[15px] font-semibold text-creme hover:bg-ameixa">
              <Icone d={FOCO.icone} />
              {FOCO.nome}
            </Link>
            {lendo.length ? (
              <ul className="mt-3 grid gap-2">
                {lendo.map((l) => (
                  <li key={l.id}>
                    <Link href={`/livro/${l.id}/progresso`} role="menuitem" onClick={() => setAberto(false)} className="flex min-h-[60px] items-center gap-3 rounded-2xl border border-linha px-3 py-2 hover:border-bordo">
                      <CapaAuto livro={l} className="w-9" carregarLogo />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] text-cinza">registrar leitura</span>
                        <span className="block truncate text-[15px] font-semibold text-ameixa">{tituloLimpo(l.titulo)}</span>
                        <span className="block text-[12px] text-cinza">{l.paginas && l.paginaAtual ? `página ${l.paginaAtual} de ${l.paginas}` : "atualizar onde parou"}</span>
                      </span>
                      <span aria-hidden className="text-bordo">›</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {GRUPOS.flatMap((g) => g.acoes).map((a) => (
                <li key={a.href}>
                  <Link href={a.href} role="menuitem" onClick={() => setAberto(false)} className="flex h-full min-h-[84px] flex-col items-center justify-center gap-2 rounded-2xl bg-papel/60 px-2 py-2 text-center text-[13px] leading-tight text-ameixa hover:text-bordo">
                    <span className="text-bordo"><Icone d={a.icone} /></span>
                    {a.nome}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>,
        document.body,
      ) : null}
    </div>
  );
}
