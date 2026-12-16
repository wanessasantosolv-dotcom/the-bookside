"use client";

import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { Titulo } from "@/components/ui/Titulo";
import { lembrarLivros } from "@/lib/catalogo";
import { emAlta } from "@/lib/em-alta";
import { feedDeTodos, useConsulta, useMeuId, type Atividade } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** a fileira "em alta": o que mais gente anda lendo e publicando no app */
export function FileiraEmAlta({ atividades }: { atividades: Atividade[] }) {
  const { quando, livros } = emAlta(atividades);
  // com um ou dois livros não é "alta", é coincidência
  if (livros.length < 3) return null;
  return (
    <section aria-labelledby="em-alta" className="min-w-0">
      <div className="flex items-baseline gap-2"><Titulo id="em-alta">em alta</Titulo><span className="text-[12px] text-cinza">{quando}</span></div>
      <ul className="-mx-5 mt-2 flex gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0">
        {livros.map((l) => (
          <li key={l.id} className="w-[76px] flex-none">
            <Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} onClick={() => lembrarLivros([l])}><CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" /></Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function EmAlta() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => (eu ? feedDeTodos(60) : []), [eu]);
  return consulta.dados ? <FileiraEmAlta atividades={consulta.dados} /> : null;
}
