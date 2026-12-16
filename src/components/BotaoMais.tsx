"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
      {aberto ? <div aria-hidden className="fixed inset-0 -z-10 bg-black/35" onClick={() => setAberto(false)} /> : null}
      <button
        type="button"
        aria-expanded={aberto}
        aria-label={aberto ? "fechar" : "adicionar ou registrar leitura"}
        onClick={() => setAberto((v) => !v)}
        className="flex size-[52px] shadow-lg items-center justify-center rounded-full bg-bordo text-creme hover:bg-ameixa active:scale-95"
      >
        <svg aria-hidden width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`transition-transform duration-200 motion-reduce:transition-none ${aberto ? "rotate-45" : ""}`}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      {aberto ? (
        <div
          role="menu"
          aria-label="adicionar"
          className="absolute bottom-[calc(100%+4px)] right-0 max-h-[calc(100dvh-var(--altura-menu)-100px)] w-[min(320px,calc(100vw-40px))] overflow-y-auto overscroll-contain rounded-[28px] bg-creme-quente py-2 text-left shadow-[0_18px_40px_-16px_rgba(0,0,0,.45)]"
        >
          <div className="px-4 pt-1.5 pb-2">
            <Link href={FOCO.href} role="menuitem" onClick={() => setAberto(false)} className="flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-bordo text-[15px] font-semibold text-creme hover:bg-ameixa">
              <Icone d={FOCO.icone} />
              {FOCO.nome}
            </Link>
          </div>
          <div className="border-y border-linha px-5 pt-2 pb-1.5">
            {lendo.length ? (
              <>
                <p className="text-[13px] font-semibold text-cinza">registrar leitura</p>
                <ul className="mt-0.5">
                  {lendo.map((l) => (
                    <li key={l.id}>
                      <Link href={`/livro/${l.id}/progresso`} role="menuitem" onClick={() => setAberto(false)} className="flex min-h-[54px] items-center gap-3 hover:text-bordo">
                        <CapaAuto livro={l} className="w-8" carregarLogo />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold">{tituloLimpo(l.titulo)}</span>
                          <span className="block text-[12px] text-cinza">{l.paginas && l.paginaAtual ? `página ${l.paginaAtual} de ${l.paginas}` : "atualizar onde parou"}</span>
                        </span>
                        <span aria-hidden className="text-bordo">›</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
          {GRUPOS.map((g) => (
            <div key={g.titulo} className="px-5 pt-2.5 pb-0.5">
              <p className="text-[13px] font-semibold text-cinza">{g.titulo}</p>
              <ul>
                {g.acoes.map((a) => (
                  <li key={a.href}>
                    <Link href={a.href} role="menuitem" onClick={() => setAberto(false)} className="flex min-h-[44px] items-center gap-3.5 text-[15px] text-ameixa hover:text-bordo">
                      <span className="text-bordo"><Icone d={a.icone} /></span>
                      {a.nome}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
