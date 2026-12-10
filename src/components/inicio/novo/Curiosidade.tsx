"use client";

import { useMemo } from "react";
import { chaveTitulo } from "@/lib/catalogo";
import { guardado } from "@/lib/estantes-publicas";
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Item = { texto: string; livro: string | null; fonte: string; link: string | null };

/** sem a tabela (supabase/curiosidades-2026-12-10.sql) ou sem textos, não aparece nada */
async function buscar(): Promise<Item[]> {
  if (!supabase) return [];
  const db = supabase;
  return guardado("curiosidades", 6 * 3_600_000, async () => {
    const { data, error } = await db.from("curiosidades").select("texto,livro,fonte,link").order("id").limit(500);
    if (error) throw error;
    return (data ?? []) as Item[];
  });
}

/** uma por dia; se há uma sobre o que a pessoa está lendo, ela vem na frente */
export function Curiosidade({ className = "" }: { className?: string }) {
  const livros = usePerfil((s) => s.livros);
  const consulta = useConsulta(buscar, []);
  const escolha = useMemo(() => {
    const lista = consulta.dados ?? [];
    if (!lista.length) return null;
    const lendo = new Set(livros.filter((l) => l.status === "lendo").map((l) => chaveTitulo(l.titulo)));
    const sua = lista.find((c) => c.livro && lendo.has(chaveTitulo(c.livro)));
    if (sua) return { ...sua, sua: true };
    const agora = new Date();
    const dia = Math.floor((agora.getTime() - agora.getTimezoneOffset() * 60_000) / 86_400_000);
    return { ...lista[dia % lista.length], sua: false };
  }, [consulta.dados, livros]);
  if (!escolha) return null;
  return (
    <section aria-label="curiosidade literária" className={`rounded-[22px] bg-manteiga/40 p-4 ${className}`}>
      <p className="text-[12px] font-bold text-bordo">✸ {escolha.sua ? "sobre o que você está lendo" : "curiosidade literária"}</p>
      <p className="mt-2 font-revista text-[17px] leading-snug">{escolha.texto}</p>
      <p className="mt-2 text-[12px] text-cinza">
        fonte: {escolha.link ? <a href={escolha.link} target="_blank" rel="noreferrer" className="underline underline-offset-2">{escolha.fonte}</a> : escolha.fonte}
      </p>
    </section>
  );
}
