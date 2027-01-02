import { create } from "zustand";
import type { LivroDoClube } from "@/lib/clubes";

export type ParaComecar = { leitura: LivroDoClube; clube: string };

/** leituras de clube que ainda esperam a resposta "quer começar agora?" desta pessoa */
export const useParaComecar = create<{ fila: ParaComecar[]; pulados: string[]; definir: (fila: ParaComecar[]) => void; tirar: (id: string) => void }>((set) => ({
  fila: [],
  // fechou sem responder: volta a perguntar só na próxima vez que o app abrir
  pulados: [],
  definir: (fila) => set((s) => ({ fila: fila.filter((x) => !s.pulados.includes(x.leitura.id)) })),
  tirar: (id) => set((s) => ({ fila: s.fila.filter((x) => x.leitura.id !== id), pulados: [...s.pulados, id] })),
}));
