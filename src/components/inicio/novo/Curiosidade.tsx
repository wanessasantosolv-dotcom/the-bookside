"use client";

import { useEffect, useMemo, useState } from "react";
import { chaveTitulo } from "@/lib/catalogo";
import { curiosidadesDoLivro, type Achado } from "@/lib/curiosidade-do-livro";
import { guardado } from "@/lib/estantes-publicas";
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Item = { texto: string; livro: string | null; fonte: string; link: string | null };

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

const peso = (t: string) => [...t].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);

/** "harry potter" vale para todos os volumes da série */
const falaDe = (livro: string, titulo: string) => `${chaveTitulo(titulo)} `.startsWith(`${chaveTitulo(livro)} `);

/** uma por dia: primeiro sobre o que a pessoa está lendo; sem nada sobre o livro, uma geral */
export function Curiosidade({ className = "" }: { className?: string }) {
  const livros = usePerfil((s) => s.livros);
  const consulta = useConsulta(buscar, []);
  const lendo = useMemo(() => livros.filter((l) => l.status === "lendo").slice(0, 3), [livros]);
  const chaveLendo = lendo.map((l) => `${l.titulo}|${l.autor}`).join(";");
  const [achados, setAchados] = useState<{ de: string; itens: Item[] } | null>(null);

  useEffect(() => {
    let vivo = true;
    (async () => {
      let itens: Item[] = [];
      for (const l of lendo) {
        const daWiki: Achado[] = await curiosidadesDoLivro(l.titulo, l.autor);
        itens = daWiki.map((a) => ({ ...a, livro: l.titulo, fonte: "wikipédia" }));
        if (itens.length) break;
      }
      if (vivo) setAchados({ de: chaveLendo, itens });
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a chave resume os livros em leitura
  }, [chaveLendo]);

  const escolha = useMemo(() => {
    // espera a busca para o texto não trocar na frente de quem está lendo
    if (consulta.carregando || achados?.de !== chaveLendo) return null;
    // embaralha sempre do mesmo jeito, para brasileiros, em alta e conhecidos se revezarem
    const gerais = [...(consulta.dados ?? [])].sort((a, b) => peso(a.texto) - peso(b.texto));
    const agora = new Date();
    const dia = Math.floor((agora.getTime() - agora.getTimezoneOffset() * 60_000) / 86_400_000);
    const escritas = gerais.filter((c) => c.livro && lendo.some((l) => falaDe(c.livro!, l.titulo)));
    const suas = escritas.length ? escritas : achados.itens;
    if (suas.length) return { ...suas[dia % suas.length], sua: true };
    return gerais.length ? { ...gerais[dia % gerais.length], sua: false } : null;
  }, [consulta.carregando, consulta.dados, achados, chaveLendo, lendo]);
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
