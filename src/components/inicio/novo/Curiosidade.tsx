"use client";

import { useEffect, useMemo, useState } from "react";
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

/** a que a pessoa já abriu hoje continua aberta */
const ABERTA = "bookside-curiosidade-aberta";

/** uma por dia, fechada até a pessoa querer ver; a ordem de prioridade está em lib/curiosidade-do-dia */
export function Curiosidade({ className = "" }: { className?: string }) {
  const livros = usePerfil((s) => s.livros);
  const lendo = useMemo(() => livros.filter((l) => l.status === "lendo"), [livros]);
  const chaveLendo = lendo.map((l) => `${l.titulo}|${l.autor}`).join(";");
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const [aberta, setAberta] = useState(false);
  useEffect(() => {
    try {
      setAberta(localStorage.getItem(ABERTA) === new Date().toDateString());
    } catch {
      /* sem armazenamento */
    }
  }, []);
  const abrir = () => {
    setAberta(true);
    try {
      localStorage.setItem(ABERTA, new Date().toDateString());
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
  const de = escolha.rotulo.startsWith("em alta") ? "um livro em alta no mundo" : meu ? "do livro que você está lendo" : "curiosidade literária";
  const cabeca = (
    <span className="flex items-center gap-3 text-left">
      {meu ? <CapaAuto livro={meu} className="w-11 flex-none -rotate-3 shadow-md [&>span:last-child]:hidden" /> : <span aria-hidden className="grid size-11 flex-none place-items-center rounded-full bg-manteiga text-[22px] text-[#3b0716]">✸</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold text-cinza">{de}</span>
        <span className="line-clamp-2 font-revista text-[20px] leading-tight text-bordo italic">{obra ?? "do mundo dos livros"}</span>
      </span>
    </span>
  );
  return (
    <section aria-label="curiosidade literária" className={`rounded-[22px] bg-manteiga/25 p-4 ${className}`}>
      {aberta ? (
        <div className="surgir">
          {cabeca}
          <p className="mt-3 font-revista text-[17px] leading-snug">{escolha.texto}</p>
          <p className="mt-2 text-[12px] text-cinza">
            fonte: {escolha.link ? <a href={escolha.link} target="_blank" rel="noreferrer" className="underline underline-offset-2">{escolha.fonte}</a> : escolha.fonte}
          </p>
        </div>
      ) : (
        <button type="button" onClick={abrir} aria-expanded={false} className="block w-full">
          {cabeca}
          <span className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-full border border-bordo/30 bg-creme-quente text-[14px] font-bold text-bordo">ver a curiosidade de hoje?</span>
        </button>
      )}
    </section>
  );
}
