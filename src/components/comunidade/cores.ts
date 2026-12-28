import { useMemo, type CSSProperties } from "react";
import { useCapaDoLivro } from "@/lib/catalogo";
import { coresVivas, useCores } from "@/lib/corDaCapa";
import { corDoLivro } from "@/lib/cores";
import { useModoEscuro } from "@/lib/modo-escuro";

/** as cores de um cartão a partir da capa: claras e lavadas no creme de dia, vivas no escuro */
export function usePintura(livro: { id: string; titulo: string; autor: string; capa?: string }): CSSProperties {
  const capa = useCapaDoLivro(livro);
  const cores = useCores(capa);
  const suave = !useModoEscuro();
  return useMemo(() => {
    const v = (cores ? coresVivas(cores, suave) : null) ?? coresVivas(corDoLivro(livro.id), suave) ?? coresVivas("#75132c", suave)!;
    return { "--fundo": v.fundo, "--tinta": v.claro ? v.tinta : "#f8f0e2", "--realce": v.tinta, "--pilula": v.claro ? "rgba(255,255,255,.6)" : "rgba(255,255,255,.16)" } as CSSProperties;
  }, [cores, suave, livro.id]);
}
