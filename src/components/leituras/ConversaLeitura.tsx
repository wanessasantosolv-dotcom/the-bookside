"use client";

import { useEffect, useRef, useState } from "react";
import { agruparBloqueadas } from "@/lib/conversa";

export function Cadeado({ className = "size-4" }: { className?: string }) {
  return <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>;
}

export function ConversaBloqueada({ itens, paginaAtual, selecionada }: { itens: { pagina: number; quantas: number }[]; paginaAtual: number | null; selecionada?: number }) {
  const lista = agruparBloqueadas(itens);
  const [expandido, setExpandido] = useState(false);
  const total = lista.reduce((s, r) => s + r.quantas, 0);
  if (!total) return null;
  return <div className="my-3 rounded-2xl border border-bordo/20 bg-rosa-fundo/50 p-3.5">
    <button type="button" aria-expanded={expandido} onClick={() => setExpandido(v => !v)} className="flex w-full items-center gap-3 text-left text-bordo">
      <span className="grid size-10 flex-none place-items-center rounded-full bg-bordo text-creme"><Cadeado className="size-5"/></span>
      <span className="min-w-0 flex-1"><b className="block text-sm">{total} {total === 1 ? "mensagem bloqueada" : "mensagens bloqueadas"}</b><span className="block text-xs">Próxima liberação na pág. {lista[0].pagina}</span></span>
      <span aria-hidden className="text-lg">{expandido ? "−" : "+"}</span>
    </button>
    <ul className="mt-3 space-y-1.5">
      {(expandido || selecionada ? lista : lista.slice(0, 3)).map(({ pagina, quantas }) => <li key={pagina} className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs text-bordo ${pagina === selecionada ? "border border-[#d8bc76] bg-[#f1dfa0] !text-[#711427]" : "bg-creme-quente"}`}><Cadeado/><b>Pág. {pagina}</b><span className="ml-auto text-cinza">{quantas} {quantas === 1 ? "mensagem" : "mensagens"}</span></li>)}
    </ul>
    {!expandido && !selecionada && lista.length > 3 ? <button type="button" onClick={() => setExpandido(true)} className="mt-2 min-h-8 text-xs font-semibold text-bordo">Ver todas as páginas ({lista.length})</button> : null}
    <p className="mt-2 text-xs leading-relaxed text-cinza">{paginaAtual !== null && Number.isFinite(paginaAtual) ? `Você está na pág. ${paginaAtual}. ` : ""}Os recados abrem quando você registra o avanço da leitura.</p>
  </div>;
}

export function OrdemConversa({ porPagina, mudar }: { porPagina: boolean; mudar: (v: boolean) => void }) {
  return <div className="my-2 flex flex-wrap gap-1.5" aria-label="Ordenar conversa">
    {([[false,"Recentes"],[true,"Por página"]] as const).map(([v, nome]) => <button key={nome} type="button" aria-pressed={porPagina === v} onClick={() => mudar(v)} className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${porPagina === v ? "border-bordo bg-bordo text-creme" : "border-linha text-cinza"}`}>{nome}</button>)}
  </div>;
}

/** Atualiza a conversa em segundo plano, sem interromper a escrita nem rolar a página. */
export function useAtualizarConversa(recarregar: () => void, ativo = true) {
  const fn = useRef(recarregar);
  useEffect(() => { fn.current = recarregar; }, [recarregar]);
  useEffect(() => {
    if (!ativo) return;
    const atualizar = () => { if (document.visibilityState === "visible") fn.current(); };
    const timer = window.setInterval(atualizar, 20000);
    document.addEventListener("visibilitychange", atualizar);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", atualizar); };
  }, [ativo]);
}
