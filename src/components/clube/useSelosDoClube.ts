"use client";

import { useMemo } from "react";
import { useDadosDoClube } from "@/components/clube/Conquistas";
import { useClube } from "@/components/clube/Contexto";
import { useConversaDoClube, useNotas, usePaisesDosLivros } from "@/components/clube/dadosDasConquistas";
import { calcularSelos } from "@/components/clube/selos";

/** os selos do clube e o que se usou para contar (o mosaico aproveita) */
export function useSelosDoClube() {
  const { clube, membros, livros, encontros } = useClube();
  const d = useDadosDoClube();
  const conversa = useConversaDoClube().dados ?? null;
  const lidos = useMemo(() => livros.filter((l) => l.estado === "lido"), [livros]);
  const notas = useNotas(lidos, d, membros);
  const paises = usePaisesDosLivros(lidos);
  const lista = useMemo(() => (d ? calcularSelos({ clube, membros, livros, encontros, d, notas, paises, conversa }) : []), [d, clube, membros, livros, encontros, notas, paises, conversa]);
  return { lista, lidos, notas, paises, conversa };
}
