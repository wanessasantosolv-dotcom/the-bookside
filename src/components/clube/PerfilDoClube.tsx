"use client";

import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { useClube } from "@/components/clube/Contexto";
import { emOrdem } from "@/components/clube/QuemFazOClube";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import { fichasComAntigas, fichasDoClube, type Ficha } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

/*
 * O início do clube é o perfil dele: selo no lugar da foto, frase, quem faz parte
 * e os números. A cor cheia fica na faixa do topo; o resto muda nos detalhes.
 */

const redondo = "absolute top-3 z-10 grid size-10 place-items-center rounded-full bg-creme/90 text-lg text-bordo";

export function PerfilDoClube({ foto }: { foto: React.ReactNode }) {
  const { clube, membros, livros, organizo, eu } = useClube();
  const lidos = livros.filter((l) => l.estado === "lido");
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const pessoas = emOrdem(membros, eu);
  const desde = new Date(clube.criado_em).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replace(".", "").replace(" de ", " ");
  const numeros: [string, string][] = [
    [String(lidos.length), lidos.length === 1 ? "livro lido" : "livros lidos"],
    [paginas.toLocaleString("pt-BR"), "páginas"],
    [String(membros.length), membros.length === 1 ? "pessoa" : "pessoas"],
  ];
  return (
    <section aria-label={`perfil do clube ${clube.nome}`} className="mx-auto w-full max-w-[1000px] px-5 pt-3 lg:px-0 lg:pt-6">
      <div className="relative h-[108px] overflow-hidden rounded-[20px] bg-bordo text-creme">
        <Estrela className="absolute right-6 bottom-[-18px] size-20 opacity-15" />
        <Link href="/comunidade" aria-label="Voltar para seus clubes" className={`${redondo} left-3`}>←</Link>
        <Link href={`/clubes/${clube.id}/ajustes`} aria-label="Ajustes do clube" className={`${redondo} right-3`}>⋯</Link>
      </div>
      <div className="relative -mt-[52px] flex flex-col items-center text-center">
        <div className="rounded-full bg-creme p-1.5">{foto}</div>
        <h1 className="nome-do-clube mt-1.5 max-w-full text-[27px] leading-[1.12] break-words text-ameixa">{clube.nome}</h1>
        {clube.descricao ? (
          <p className="mt-1 font-revista text-[17px] leading-[1.3] break-words text-ameixa italic">{clube.descricao}</p>
        ) : organizo ? (
          <Link href={`/clubes/${clube.id}/ajustes`} className="inline-flex min-h-10 items-center text-[13px] font-semibold text-bordo underline underline-offset-4">escrever a frase do clube</Link>
        ) : null}
        <Link href={`/clubes/${clube.id}/jornada#membros`} aria-label="Quem faz parte do clube" className="mt-2 inline-flex min-h-10 items-center gap-2.5">
          <span className="flex -space-x-2">
            {pessoas.slice(0, 5).map((m) => (
              <span key={m.usuario_id} className="rounded-full ring-2 ring-creme">
                <Avatar pessoa={m.pessoa} tamanho={30} />
              </span>
            ))}
          </span>
          <span className="text-[12.5px] text-cinza">desde {desde}</span>
        </Link>
        <dl className="mt-2 grid w-full max-w-[420px] grid-cols-3">
          {numeros.map(([n, rotulo]) => (
            <div key={rotulo} className="flex flex-col-reverse">
              <dt className="text-[12px] text-cinza">{rotulo}</dt>
              <dd className="font-revista text-[22px] leading-tight text-bordo">{n}</dd>
            </div>
          ))}
        </dl>
        <Link href={`/clubes/${clube.id}/jornada#membros`} className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-pill bg-bordo px-5 text-[13px] font-semibold text-creme">
          <Estrela className="size-3" />
          chamar alguém
        </Link>
      </div>
    </section>
  );
}

/** o que o clube amou: as maiores médias, sem escolha à mão */
export function OQueAmamos() {
  const { clube, membros, livros } = useClube();
  const lidos = livros.filter((l) => l.estado === "lido");
  const ids = lidos.map((l) => l.id);
  const fichas = useConsulta(() => (ids.length ? fichasDoClube(ids) : Promise.resolve([] as Ficha[])), [ids.join()]);
  const media = (id: string) => {
    const l = lidos.find((x) => x.id === id)!;
    const ns = fichasComAntigas(l, (fichas.dados ?? []).filter((f) => f.clube_livro_id === id), membros).flatMap((f) => (f.nota ? [Number(f.nota)] : []));
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0;
  };
  const amados = lidos.filter((l) => media(l.id) > 0).sort((a, b) => media(b.id) - media(a.id)).slice(0, 3);
  if (!amados.length) return null;
  return (
    <section aria-label="o que a gente amou">
      <p className="mb-2 flex items-center gap-1.5 font-revista text-[18px] text-ameixa italic">o que a gente amou</p>
      <ul className="grid max-w-[360px] grid-cols-3 gap-3">
        {amados.map((l) => (
          <li key={l.id}>
            <Link href={`/clubes/${clube.id}/livro/${l.id}`} aria-label={l.livro.titulo} className="block">
              <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[5px] shadow-sm" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
