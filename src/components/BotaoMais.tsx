"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { usePerfil } from "@/lib/perfil-store";

const ACOES: { href: string; nome: string; icone: string }[] = [
  { href: "/foco", nome: "iniciar foco", icone: "M12 9v4l3 2 M9 2h6 M12 2v3 M18 6l2-2 M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16z" },
  { href: "/buscar", nome: "adicionar um livro", icone: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-3.5-3.5" },
  { href: "/avaliar", nome: "escrever uma review", icone: "M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z" },
  { href: "/livro/novo", nome: "cadastrar à mão", icone: "M4 20h4L19 9l-4-4L4 16v4z M14 6l4 4" },
  { href: "/estantes/importar", nome: "importar leituras", icone: "M12 4v11 M7 10l5 5 5-5 M5 20h14" },
  { href: "/co-read/novo", nome: "ler junto", icone: "M8 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M16 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M3 20c.6-3 2.6-5 5-5s4.4 2 5 5 M11 20c.6-3 2.6-5 5-5s4.4 2 5 5" },
  { href: "/desafios/novo", nome: "começar um desafio", icone: "M7 3h10v6a5 5 0 0 1-10 0V3z M7 5H3v3a4 4 0 0 0 5 4 M17 5h4v3a4 4 0 0 1-5 4 M12 14v6 M8 21h8" },
  { href: "/clubes/novo", nome: "criar um clube", icone: "M4 6h16v12H4z M4 10h16 M9 6v12" },
];

const Icone = ({ d }: { d: string }) => (
  <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {d.split(" M").map((p, i) => (
      <path key={i} d={i ? `M${p}` : p} />
    ))}
  </svg>
);

/** o + do app: registrar leitura e os atalhos de adicionar (no meio da barra do celular e no menu lateral do computador) */
export function BotaoMais({ lugar }: { lugar: "barra" | "lateral" }) {
  const [aberto, setAberto] = useState(false);
  const livros = usePerfil((s) => s.livros);
  const lendo = livros.filter((l) => l.status === "lendo").slice(0, 4);
  const barra = lugar === "barra";

  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [aberto]);

  return (
    <div className={barra ? "flex-none" : "relative flex-none"}>
      {aberto ? <div aria-hidden className={`fixed inset-0 bg-black/35 ${barra ? "-z-10" : "z-40"}`} onClick={() => setAberto(false)} /> : null}
      <button
        type="button"
        aria-expanded={aberto}
        aria-label={aberto ? "fechar" : "adicionar ou registrar leitura"}
        onClick={() => setAberto((v) => !v)}
        className={`flex items-center justify-center gap-1.5 rounded-full bg-bordo text-creme hover:bg-bordo-suave active:scale-95 ${barra ? "mx-1.5 size-[52px]" : "relative z-50 h-10 pr-4 pl-3 text-[14px] font-semibold"}`}
      >
        <svg aria-hidden width={barra ? 24 : 18} height={barra ? 24 : 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`transition-transform duration-200 motion-reduce:transition-none ${aberto ? "rotate-45" : ""}`}>
          <path d="M12 5v14M5 12h14" />
        </svg>
        {barra ? null : "Adicionar"}
      </button>
      {aberto ? (
        <div
          role="menu"
          aria-label="adicionar"
          className={`overflow-y-auto overscroll-contain rounded-[28px] bg-creme-quente py-2 text-left shadow-[0_18px_40px_-16px_rgba(0,0,0,.45)] ${
            barra
              ? "absolute bottom-[calc(100%+4px)] left-1/2 w-[min(320px,calc(100vw-40px))] -translate-x-1/2 max-h-[calc(100dvh-var(--altura-menu)-100px)]"
              : "fixed top-7 left-[calc(var(--lateral)+12px)] z-50 max-h-[calc(100dvh-56px)] w-[300px]"
          }`}
        >
          {lendo.length ? (
            <div className="border-b border-linha px-5 pt-2 pb-2">
              <p className="text-[14px] font-semibold text-ameixa">registrar leitura</p>
              <ul className="mt-1">
                {lendo.map((l) => (
                  <li key={l.id}>
                    <Link href={`/livro/${l.id}/progresso`} role="menuitem" onClick={() => setAberto(false)} className="flex min-h-[52px] items-center gap-3 hover:text-bordo">
                      <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-7" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px]">{l.titulo}</span>
                        {l.paginas && l.paginaAtual ? <span className="block text-[12px] text-cinza">página {l.paginaAtual} de {l.paginas}</span> : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <ul className="px-5 py-1">
            {ACOES.map((a) => (
              <li key={a.href}>
                <Link href={a.href} role="menuitem" onClick={() => setAberto(false)} className="flex min-h-[46px] items-center gap-3.5 text-[15px] text-ameixa hover:text-bordo">
                  <span className="text-bordo"><Icone d={a.icone} /></span>
                  {a.nome}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
