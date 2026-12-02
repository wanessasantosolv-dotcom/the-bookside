"use client";

import { fotografarPng } from "@/lib/fotografar";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { Animacao } from "@/components/Animacao";
import { useClube } from "@/components/clube/ClubeContexto";
import { botaoPrincipal, TopoForm } from "@/components/clube/Pecas";
import { ErroOuFalta, Vazio } from "@/components/social/Estados";
import { estilosBase } from "@/components/story/Stories";
import {
  StoryClubeCarimbo,
  StoryClubeFicha,
  StoryClubeMural,
  type AvaliacaoClube,
} from "@/components/story/StoriesClube";
import { fichasDe, livroDoClube, fichasComAntigas, pessoaDaFicha, organiza } from "@/lib/clubes";
import { nomeDe, useConsulta } from "@/lib/social";

type Modelo = "ficha" | "carimbo" | "mural";
const MODELOS: { id: Modelo; r: string }[] = [
  { id: "ficha", r: "ficha coletiva" },
  { id: "carimbo", r: "carimbo do clube" },
  { id: "mural", r: "mural de recados" },
];

/**
 * Quando o clube termina um livro: três jeitos de compartilhar a leitura —
 * ficha coletiva, carimbo do clube e mural de recados — com os dados de
 * verdade (fichas, notas e quem leu).
 */
export default function ConcluidoPage() {
  const { clube, membros, papel } = useClube();
  const params = useParams<{ livro: string }>();
  const [modelo, setModelo] = useState<Modelo>("ficha");
  const quadro = useRef<HTMLDivElement>(null);
  const [gerando, setGerando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const consulta = useConsulta(async () => {
    const [l, fichas] = await Promise.all([
      livroDoClube(params.livro),
      fichasDe(params.livro),
    ]);
    return { l, fichas };
  }, [params.livro]);

  if (consulta.carregando && !consulta.dados)
    return (
      <Animacao
        tipo="carimbo"
        titulo="Preparando o resumo da leitura"
        sub="reunindo as fichas de leitura"
      />
    );
  if (consulta.erro)
    return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  const { l, fichas } = consulta.dados!;
  if (!l || l.clube_id!==clube.id || l.estado!=="lido")
    return (
      <div className="px-6 pt-6 lg:max-w-[640px] lg:px-0">
        <Vazio titulo="leitura não encontrada" texto="ela pode ter sido removida." />
      </div>
    );

  const avaliacoes: AvaliacaoClube[] = fichasComAntigas(l,fichas,membros).map((f) => {
    const p = pessoaDaFicha(f.autor,membros);
    return {
      nome: p ? nomeDe(p) : "Membro do clube",
      foto: p?.foto,
      nota: f.nota,
      citacao: f.spoiler?null:f.citacao,
    };
  });
  const comNota = avaliacoes.filter((a) => a.nota != null);
  const media = comNota.length
    ? comNota.reduce((t, a) => t + (a.nota ?? 0), 0) / comNota.length
    : null;

  const dados = {
    clube: clube.nome,
    livro: l.livro,
    avaliacoes,
    media,
    encerradoEm: l.encerrado_em ?? undefined,
  };

  const estilo =
    modelo === "carimbo" ? estilosBase[1] /* vinho */ : estilosBase[0] /* creme */;

  const historia = (ref?: React.Ref<HTMLDivElement>) =>
    modelo === "ficha" ? (
      <StoryClubeFicha ref={ref} e={estilo} {...dados} />
    ) : modelo === "carimbo" ? (
      <StoryClubeCarimbo ref={ref} e={estilo} {...dados} />
    ) : (
      <StoryClubeMural ref={ref} e={estilo} {...dados} />
    );

  async function compartilhar() {
    if (!quadro.current) return;
    setGerando(true);
    setAviso(null);
    try {
      const png = await fotografarPng(quadro.current, {
        pixelRatio: 3,
        includeQueryParams: true,
      });
      const blob = await (await fetch(png)).blob();
      const nome = `the-bookside-clube-${modelo}.png`;
      const arquivo = new File([blob], nome, { type: "image/png" });
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: "the bookside" });
      } else {
        const a = document.createElement("a");
        a.href = png;
        a.download = nome;
        a.click();
        setAviso("imagem baixada. agora é só publicar no story.");
      }
    } catch (x) {
      if ((x as Error).name !== "AbortError")
        setAviso("não foi possível gerar a imagem agora. tente de novo.");
    } finally {
      setGerando(false);
    }
  }

  const pilula = (on: boolean) =>
    `flex h-10 items-center rounded-pill px-4 text-xs font-semibold whitespace-nowrap transition-colors ${
      on ? "bg-bordo text-creme shadow-sm" : "text-cinza hover:text-ameixa"
    }`;

  return (
    <div className="flex min-h-[70dvh] flex-col px-6 pt-2 pb-10 lg:px-0 lg:pt-6">
      <TopoForm
        voltar={{ href: `/clubes/${clube.id}/livro/${l.id}`, r: "Avaliações" }}
        rotulo="Leitura concluída"
        titulo=""
      />
      <h1 className="mt-1 font-revista text-[26px] leading-tight text-ameixa lg:text-[32px]">
        {l.livro.titulo}, concluído
      </h1>
      <p className="mt-1.5 font-accent text-sm italic text-cinza">
        escolha como compartilhar a conclusão desta leitura.
      </p>

      <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-12">
        <div className="space-y-6 rounded-[20px] bg-creme-quente p-5 shadow-[0_20px_40px_-26px_rgba(43,20,32,.22)] lg:order-2 lg:p-7">
          <div
            role="radiogroup"
            aria-label="modelo do cartão"
            className="inline-flex flex-wrap gap-1 rounded-pill bg-linha/60 p-1"
          >
            {MODELOS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={modelo === m.id}
                onClick={() => setModelo(m.id)}
                className={pilula(modelo === m.id)}
              >
                {m.r}
              </button>
            ))}
          </div>

          <div className="hidden lg:block">
            <BotaoCompartilhar onClick={compartilhar} gerando={gerando} />
            {aviso ? <p className="mt-2 text-[13px] text-cinza">{aviso}</p> : null}
          </div>

          <Link href={`/clubes/${clube.id}/livro/${l.id}`} className="block min-h-10 content-center text-sm font-semibold text-bordo">Ver avaliações do clube ›</Link>
          <Link
            href={`/clubes/${clube.id}/${organiza(papel)?"escolher?depois=encerrar":"livros?ver=proximas"}`}
            className="inline-flex min-h-11 items-center text-[13px] font-semibold text-bordo underline underline-offset-4"
          >
            {organiza(papel)?"Escolher próxima leitura":"Ver próximas leituras"} →
          </Link>
        </div>

        <div className="mt-6 flex flex-col items-center lg:order-1 lg:mt-0">
          <div className="origin-top scale-[.86] lg:scale-100">
            {historia(quadro)}
          </div>
          <div className="mt-5 w-full max-w-[360px] lg:hidden">
            <BotaoCompartilhar onClick={compartilhar} gerando={gerando} />
            {aviso ? (
              <p className="mt-2 text-center text-[13px] text-cinza">{aviso}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function BotaoCompartilhar({
  onClick,
  gerando,
}: {
  onClick: () => void;
  gerando: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={gerando} className={botaoPrincipal}>
      {gerando ? "gerando a imagem…" : "compartilhar no story"}
    </button>
  );
}

