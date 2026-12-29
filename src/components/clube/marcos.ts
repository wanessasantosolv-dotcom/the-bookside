import { create } from "zustand";
import type { AlvoSpoiler, MarcoSpoiler } from "@/lib/conversa";

/** as marcas de spoiler da conversa, que aparecem na corridinha lá no alto: a conversa escreve, o alto lê */
type Estado = { livro: string | null; itens: MarcoSpoiler[]; alvo: AlvoSpoiler | null };
export const useMarcos = create<Estado>(() => ({ livro: null, itens: [], alvo: null }));

export function escolherMarco(m: MarcoSpoiler) {
  useMarcos.setState((v) => ({ alvo: { pagina: m.pagina, bloqueado: m.bloqueado, vez: (v.alvo?.vez ?? 0) + 1 } }));
  requestAnimationFrame(() => document.getElementById("conversa-leitura")?.scrollIntoView({ block: "start", behavior: "smooth" }));
}
