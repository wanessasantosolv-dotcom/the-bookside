"use client";

import { FaixaDeCapas } from "@/components/busca/Pecas";
import { livroNaEstante } from "@/lib/identidade-livro";
import { emAlta } from "@/lib/em-alta";
import type { LivroSalvo } from "@/lib/perfil-store";
import { feedDeTodos, useConsulta, useMeuId } from "@/lib/social";

type Livro = { id: string; titulo: string; autor: string; capa?: string };

/** o que a comunidade anda lendo e a pessoa ainda não tem */
export function EmAlta({ fora, aoEscolher, marcado }: { fora: LivroSalvo[]; aoEscolher?: (l: Livro) => void; marcado?: (l: Livro) => boolean }) {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const tem = fora;
    return (eu ? emAlta(await feedDeTodos(120)).livros : []).filter((l) => !livroNaEstante(tem, l)).slice(0, 15) as Livro[];
  }, [eu]);
  return <FaixaDeCapas titulo="em alta no bookside" livros={consulta.dados ?? []} aoEscolher={aoEscolher} marcado={marcado} href={(l) => `/livro/${l.id}`} />;
}
