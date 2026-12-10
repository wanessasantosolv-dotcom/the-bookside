"use client";

import { useEffect, useMemo, useState } from "react";
import type { Dados } from "@/components/clube/Conquistas";
import { useClube } from "@/components/clube/Contexto";
import { fichasComAntigas, type Ficha, type LivroDoClube, type Membro } from "@/lib/clubes";
import { ehAviso } from "@/lib/conversa";
import { paisesDasAutoras, type Pais } from "@/lib/nacionalidade";
import { reacoesDe, useConsulta } from "@/lib/social";
import { supabase } from "@/lib/supabase";

export type Recado = { id: string; autor: string; texto: string; criado_em: string; livro: string | null; pagina: number | null };
export type Conversa = { recados: Recado[]; reacoes: { atividade_id: string; autor: string; emoji: string }[] };

/** os recados do clube e as reações a eles */
export function useConversaDoClube() {
  const { clube } = useClube();
  return useConsulta(async (): Promise<Conversa> => {
    if (!supabase) return { recados: [], reacoes: [] };
    const ler = (campos: string) => supabase!.from("atividades").select(campos).eq("clube_id", clube.id).eq("tipo", "clube").order("criado_em", { ascending: false }).limit(500);
    let r = await ler("id,autor,texto,criado_em,livro,pagina");
    if (r.error) r = await ler("id,autor,texto,criado_em,livro");
    const linhas = (r.data ?? []) as unknown as (Omit<Recado, "livro"> & { livro: { id?: string } | null })[];
    const recados = linhas.filter((a) => !ehAviso(a as never)).map((a) => ({ ...a, texto: a.texto ?? "", pagina: a.pagina ?? null, livro: a.livro?.id ?? null }));
    const reacoes: Conversa["reacoes"] = [];
    // em blocos, para o endereço da consulta não ficar grande demais
    for (let i = 0; i < recados.length; i += 100) {
      const x = await reacoesDe(recados.slice(i, i + 100).map((a) => a.id)).catch(() => null);
      for (const c of x?.curtidas ?? []) reacoes.push({ atividade_id: c.atividade_id, autor: c.autor, emoji: c.emoji ?? "♥" });
    }
    return { recados, reacoes };
  }, [clube.id]);
}

const primeiro = (n?: string | null) => (n ?? "").trim().split(/\s+/)[0].toLowerCase();

/** as notas de cada livro lido, juntando as fichas de antes do app com quem é membro hoje */
export function useNotas(lidos: LivroDoClube[], d: Dados | null, membros: Membro[]) {
  return useMemo(() => {
    const notas = new Map<string, Map<string, number>>();
    for (const l of lidos) {
      const reais: Ficha[] = d?.fichas.filter((f) => f.clube_livro_id === l.id) ?? [];
      const de = new Map<string, number>();
      for (const f of fichasComAntigas(l, reais, membros)) {
        if (!f.nota) continue;
        const dona = f.autor.startsWith("antiga:") ? membros.find((m) => primeiro(m.pessoa.nome) === primeiro(f.autor.slice(7)))?.usuario_id : f.autor;
        if (dona && !de.has(dona)) de.set(dona, Number(f.nota));
      }
      notas.set(l.id, de);
    }
    return notas;
  }, [lidos, d, membros]);
}

/** o país de quem escreveu cada livro (devagar na primeira vez; depois fica guardado no aparelho) */
export function usePaisesDosLivros(lidos: LivroDoClube[]) {
  const chave = [...new Set(lidos.map((l) => l.livro.autor).filter(Boolean))].sort().join("|");
  const [r, setR] = useState<{ chave: string; dados: Record<string, Pais | null> } | null>(null);
  useEffect(() => {
    if (!chave) return;
    let vivo = true;
    paisesDasAutoras(chave.split("|"))
      .then((dados) => vivo && setR({ chave, dados: { ...dados } }))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [chave]);
  return useMemo(() => new Map(lidos.flatMap((l) => {
    const p = r?.dados[l.livro.autor?.toLowerCase()];
    return p ? [[l.id, p] as [string, Pais]] : [];
  })), [lidos, r]);
}
