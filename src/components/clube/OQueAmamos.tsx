"use client";

import { EstanteDoClube } from "@/components/clube/EstanteDoClube";
import { useClube } from "@/components/clube/Contexto";
import { fichasComAntigas, fichasDoClube, type Ficha } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** os três livros com as maiores médias: o que o clube amou: as maiores médias, sem escolha à mão */
export function useMediasDoClube() {
  const { membros, livros } = useClube();
  const lidos = livros.filter((l) => l.estado === "lido");
  const ids = lidos.map((l) => l.id);
  const fichas = useConsulta(() => (ids.length ? fichasDoClube(ids) : Promise.resolve([] as Ficha[])), [ids.join()]);
  const media = (id: string) => {
    const l = lidos.find((x) => x.id === id)!;
    const ns = fichasComAntigas(l, (fichas.dados ?? []).filter((f) => f.clube_livro_id === id), membros).flatMap((f) => (f.nota ? [Number(f.nota)] : []));
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0;
  };
  return { lidos, media };
}

export function useAmados() {
  const { lidos, media } = useMediasDoClube();
  return lidos.filter((l) => media(l.id) > 0).sort((a, b) => media(b.id) - media(a.id)).slice(0, 3);
}

export function OQueAmamos() {
  const { media } = useMediasDoClube();
  const amados = useAmados();
  return <EstanteDoClube secao="amados" livros={amados} media={media} vazio="os livros com as maiores notas do clube aparecem aqui." legenda={l => <>
    <p className="line-clamp-2 text-[12px] leading-snug font-semibold text-tinta">{tituloLimpo(l.livro.titulo)}</p>
    <p className="text-[11px] text-cinza">★ {media(l.id).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</p>
  </>} />;
}
