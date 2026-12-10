"use client";

import { useEffect, useMemo, useState } from "react";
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

/** uma por dia; a ordem de prioridade está em lib/curiosidade-do-dia */
export function Curiosidade({ className = "" }: { className?: string }) {
  const livros = usePerfil((s) => s.livros);
  const lendo = useMemo(() => livros.filter((l) => l.status === "lendo"), [livros]);
  const chaveLendo = lendo.map((l) => `${l.titulo}|${l.autor}`).join(";");
  const [escolha, setEscolha] = useState<Escolha | null>(null);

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
  return (
    <section aria-label="curiosidade literária" className={`rounded-[22px] bg-manteiga/40 p-4 ${className}`}>
      <p className="text-[12px] font-bold text-bordo">✸ {escolha.rotulo}</p>
      <p className="mt-2 font-revista text-[17px] leading-snug">{escolha.texto}</p>
      <p className="mt-2 text-[12px] text-cinza">
        fonte: {escolha.link ? <a href={escolha.link} target="_blank" rel="noreferrer" className="underline underline-offset-2">{escolha.fonte}</a> : escolha.fonte}
      </p>
    </section>
  );
}
