"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { curiosidadeDoDia, type Escolha, type Item } from "@/lib/curiosidade-do-dia";
import { guardado } from "@/lib/estantes-publicas";
import { usePerfil } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";

/** sem a tabela (supabase/curiosidades-2026-12-10.sql) ou sem textos, as gerais não aparecem */
async function buscar(): Promise<Item[]> {
  if (!supabase) return [];
  const db = supabase;
  return guardado("curiosidades", 6 * 3_600_000, async () => {
    const { data, error } = await db.from("curiosidades").select("texto,livro,fonte,link").order("id").limit(500);
    if (error) throw error;
    return (data ?? []) as Item[];
  });
}

/** recolher vale apenas para a curiosidade do dia */
const RECOLHIDA = "bookside-curiosidade-recolhida";

/** uma por dia, aberta por padrão; a ordem de prioridade está em lib/curiosidade-do-dia */
export function Curiosidade({ className = "" }: { className?: string }) {
  const livros = usePerfil((s) => s.livros);
  const lendo = useMemo(() => livros.filter((l) => l.status === "lendo"), [livros]);
  const chaveLendo = lendo.map((l) => `${l.titulo}|${l.autor}`).join(";");
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const [aberta, setAberta] = useState(true);
  const conteudoId = useId();
  useEffect(() => {
    try {
      setAberta(localStorage.getItem(RECOLHIDA) !== new Date().toDateString());
    } catch {
      /* sem armazenamento */
    }
  }, []);
  const alternar = () => {
    setAberta(!aberta);
    try {
      if (aberta) localStorage.setItem(RECOLHIDA, new Date().toDateString());
      else localStorage.removeItem(RECOLHIDA);
    } catch {
      /* sem armazenamento */
    }
  };

  useEffect(() => {
    let vivo = true;
    (async () => {
      const gerais = await buscar().catch(() => []);
      const agora = new Date();
      const dia = Math.floor((agora.getTime() - agora.getTimezoneOffset() * 60_000) / 86_400_000);
      const nova = await curiosidadeDoDia(dia, lendo, gerais);
      if (vivo) setEscolha(nova);
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a chave resume os livros em leitura
  }, [chaveLendo]);

  if (!escolha) return null;
  // de que obra ela fala, e a capa, se for um dos livros em leitura
  const obra = escolha.rotulo.replace(/^sobre |^em alta no mundo: /, "") === "curiosidade literária" ? escolha.livro : escolha.rotulo.replace(/^sobre |^em alta no mundo: /, "");
  const meu = lendo.find((l) => l.titulo === obra);
  const de = escolha.rotulo.startsWith("em alta") ? "em alta no mundo" : meu ? "da sua leitura atual" : null;
  const cabeca = (
    <span className="flex items-center gap-2.5 text-left">
      {meu ? <CapaAuto livro={meu} className="w-8 flex-none -rotate-3 shadow-md [&>span:last-child]:hidden" /> : <span aria-hidden className="grid size-8 flex-none place-items-center rounded-full bg-manteiga text-[17px] text-[#3b0716]">✸</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-bold tracking-[.08em] text-bordo uppercase">curiosidade do dia</span>
        <span className="line-clamp-2 font-revista text-[17px] leading-tight text-bordo italic">{obra ?? "do mundo dos livros"}</span>
      </span>
    </span>
  );
  return (
    <section aria-label="curiosidade literária" className={`lg:self-start rounded-[18px] bg-manteiga/25 px-3.5 py-2.5 ${className}`}>
      <button type="button" onClick={alternar} aria-expanded={aberta} aria-controls={conteudoId} className="flex min-h-11 w-full items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo rounded-lg">
        <span className="min-w-0 flex-1">{cabeca}</span>
        <span className="grid size-8 flex-none place-items-center text-bordo" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" width="18" height="18" className={`transition-transform motion-reduce:transition-none ${aberta ? "rotate-180" : ""}`}>
            <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="sr-only">{aberta ? "recolher curiosidade" : "expandir curiosidade"}</span>
      </button>
      <div id={conteudoId} hidden={!aberta}>
        <p className="mt-1.5 font-revista text-[15px] leading-snug">{escolha.texto}</p>
        <p className="mt-1.5 text-[11px] text-cinza">
          {de && `${de} · `}fonte: {escolha.link ? <a href={escolha.link} target="_blank" rel="noreferrer" className="underline underline-offset-2">{escolha.fonte}</a> : escolha.fonte}
        </p>
      </div>
    </section>
  );
}
