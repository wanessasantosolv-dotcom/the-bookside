"use client";

import { useClube } from "@/components/clube/Contexto";
import { EstanteQueremos } from "@/components/clube/Escolhas";
import { FaseEscolher } from "@/components/clube/Fases";
import { FilaDoClube } from "@/components/clube/Fila";
import { SugerirLivro } from "@/components/clube/Sugestoes";

/** como o clube chega ao próximo livro: a fila do rodízio, a votação, o sorteio ou a lista de ideias */
export function OProximo() {
  const { fase, jeito, votacao, souMembro } = useClube();
  if (jeito === "rodizio") return <FilaDoClube />;
  if (fase === "escolher") return <div id="sugerir" className="scroll-mt-24"><FaseEscolher /></div>;
  return (
    <div id="sugerir" className="scroll-mt-24 space-y-4">
      <EstanteQueremos naAbaEscolhas />
      {souMembro && !(jeito === "votacao" && votacao.aberta) ? <SugerirLivro cheio /> : null}
    </div>
  );
}
