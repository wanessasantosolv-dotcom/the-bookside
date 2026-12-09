"use client";

import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { anoDe } from "@/components/clube/Conquistas";
import { useClube } from "@/components/clube/Contexto";
import { fichasComAntigas, fichasDoClube, type Ficha } from "@/lib/clubes";
import { lerIdentidade } from "@/lib/identidade";
import { useConsulta } from "@/lib/social";

/*
 * O perfil do clube, no mesmo estilo da carteirinha pessoal: capa, foto, frase,
 * o que o clube amou e o que está lendo. Aparece na primeira aba.
 */

const redondo = "absolute top-2.5 grid size-10 place-items-center rounded-full bg-creme/90 text-lg text-bordo shadow-sm";

export function CartaoDoClube({ foto }: { foto: React.ReactNode }) {
  const { clube, membros, livros, organizo } = useClube();
  const lidos = livros.filter((l) => l.estado === "lido");
  const lendo = livros.find((l) => l.estado === "lendo");
  const ano = new Date().getFullYear();
  const noAno = lidos.filter((l) => anoDe(l) === ano).length;
  const ids = lidos.map((l) => l.id);
  const fichas = useConsulta(() => (ids.length ? fichasDoClube(ids) : Promise.resolve([] as Ficha[])), [ids.join()]);

  // escolhidos à mão, se houver; senão, as melhores médias do clube
  const media = (id: string) => {
    const l = lidos.find((x) => x.id === id)!;
    const ns = fichasComAntigas(l, (fichas.dados ?? []).filter((f) => f.clube_livro_id === id), membros).flatMap((f) => (f.nota ? [Number(f.nota)] : []));
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0;
  };
  const escolhidos = (clube.favoritos ?? []).flatMap((id) => lidos.filter((l) => l.id === id));
  const amados = (escolhidos.length ? escolhidos : lidos.filter((l) => media(l.id) >= 3.5).sort((a, b) => media(b.id) - media(a.id))).slice(0, 4);
  const banner = !clube.capa && !!lerIdentidade(clube.identidade);
  const desde = new Date(clube.criado_em).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  return (
    <div className="px-4 pt-3 lg:px-0 lg:pt-6">
      <div className="overflow-hidden rounded-[22px] bg-rosa-fundo/50">
        <div style={banner ? { background: "var(--club-banner)" } : undefined} className="relative h-28 bg-rosa-fundo sm:h-40">
          {clube.capa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={clube.capa} alt="" className="size-full object-cover" />
          ) : null}
          <Link href="/comunidade" aria-label="Voltar para seus clubes" className={`${redondo} left-3`}>
            ←
          </Link>
          <Link href={`/clubes/${clube.id}/ajustes`} aria-label="Ajustes do clube" className={`${redondo} right-3`}>
            ⋯
          </Link>
        </div>
        <div className="px-5 pb-5 lg:px-7">
          <div className="relative -mt-9 w-fit">{foto}</div>
          <h1 className="mt-2 font-revista text-[26px] leading-tight break-words text-ameixa">{clube.nome}</h1>
          <p className="text-[12.5px] text-cinza">
            {membros.length} {membros.length === 1 ? "pessoa" : "pessoas"} · desde {desde}
          </p>
          {clube.descricao ? (
            <p className="mt-3 font-revista text-[19px] leading-snug text-bordo">{clube.descricao}</p>
          ) : organizo ? (
            <Link href={`/clubes/${clube.id}/ajustes`} className="mt-2 inline-flex min-h-10 items-center text-[13px] font-semibold text-bordo underline underline-offset-4">
              escrever a frase do clube
            </Link>
          ) : null}
          {amados.length ? (
            <>
              <p className="mt-4 mb-2 text-[12.5px] font-semibold text-bordo">o que a gente amou</p>
              <ul className="grid max-w-[360px] grid-cols-4 gap-2.5">
                {amados.map((l) => (
                  <li key={l.id}>
                    <Link href={`/clubes/${clube.id}/livro/${l.id}`} aria-label={l.livro.titulo} className="block">
                      <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[4px] shadow-sm" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {lendo || noAno ? (
            <dl className="mt-4 space-y-1 border-t border-bordo/20 pt-3 text-[13px] text-ameixa">
              {lendo ? (
                <div className="flex gap-2">
                  <dt className="flex-none text-cinza">lendo</dt>
                  <dd className="min-w-0 truncate font-semibold">{lendo.livro.titulo}</dd>
                </div>
              ) : null}
              {noAno ? (
                <div className="flex gap-2">
                  <dt className="flex-none text-cinza">em {ano}</dt>
                  <dd className="font-semibold">
                    {noAno} {noAno === 1 ? "livro" : "livros"}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </div>
      </div>
    </div>
  );
}
