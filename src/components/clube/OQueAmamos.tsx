"use client";

import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { useClube } from "@/components/clube/Contexto";
import { fichasComAntigas, fichasDoClube, type Ficha } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** os três livros com as maiores médias: o que o clube amou: as maiores médias, sem escolha à mão */
export function useAmados() {
  const { membros, livros } = useClube();
  const lidos = livros.filter((l) => l.estado === "lido");
  const ids = lidos.map((l) => l.id);
  const fichas = useConsulta(() => (ids.length ? fichasDoClube(ids) : Promise.resolve([] as Ficha[])), [ids.join()]);
  const media = (id: string) => {
    const l = lidos.find((x) => x.id === id)!;
    const ns = fichasComAntigas(l, (fichas.dados ?? []).filter((f) => f.clube_livro_id === id), membros).flatMap((f) => (f.nota ? [Number(f.nota)] : []));
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0;
  };
  const amados = lidos.filter((l) => media(l.id) > 0).sort((a, b) => media(b.id) - media(a.id)).slice(0, 3);
  return amados;
}

export function OQueAmamos() {
  const { clube } = useClube();
  const amados = useAmados();
  if (!amados.length) return null;
  return (
    <section aria-label="o que a gente amou">
      <p className="mb-2 flex items-center gap-1.5 font-revista text-[18px] text-ameixa italic">o que a gente amou</p>
      <ul className="grid max-w-[360px] grid-cols-3 gap-3">
        {amados.map((l) => (
          <li key={l.id}>
            <Link href={`/clubes/${clube.id}/livro/${l.id}`} aria-label={tituloLimpo(l.livro.titulo)} className="block">
              <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[5px] shadow-sm" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
