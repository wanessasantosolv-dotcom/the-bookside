"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AppShell } from "@/components/AppShell";
import { Lombada, PrateleiraMadeira } from "@/components/estantes/Biblioteca";
import { corteDaCapa, edicoesDaProva, medidasFisicas, recortesDaEdicao, type CapaDaEdicao, type EdicaoDaLombada, type Recorte } from "@/lib/lombadas";
import estilos from "./laboratorio.module.css";

const metodos = [
  { id: "atual", nome: "Atual do Bookside" },
  { id: "original", nome: "Original extraída" },
  { id: "hibrida", nome: "Reconstrução híbrida" },
  { id: "ia", nome: "Reconstrução com IA" },
] as const;

type Metodo = (typeof metodos)[number]["id"];
const livro = (edicao: EdicaoDaLombada) => ({ id: edicao.isbn, titulo: edicao.titulo, autor: edicao.autor, paginas: edicao.paginas, capa: edicao.capa?.url });

function RecorteCapa({ capa, regiao, classe, aoFalhar }: {
  capa: CapaDaEdicao; regiao: Recorte; classe?: string; aoFalhar: () => void;
}) {
  const imagem = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const elemento = imagem.current;
    if (elemento?.complete && !elemento.naturalWidth) aoFalhar();
  }, [aoFalhar]);
  return (
    <span className={`${estilos.recorte} ${classe ?? ""}`}>
      {/* Imagem servida pela editora, sem armazenar cópia na aplicação. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={imagem} src={capa.url} alt="" style={corteDaCapa(capa, regiao)} onError={aoFalhar} referrerPolicy="no-referrer" />
    </span>
  );
}

function encaixarRecorte(regiao: Recorte, proporcao: number) {
  const largura = Math.min(regiao.largura, regiao.altura * proporcao);
  const altura = largura / proporcao;
  return { x: regiao.x + (regiao.largura - largura) / 2, y: regiao.y + (regiao.altura - altura) / 2, largura, altura };
}

function LivroFisico({ edicao, metodo, ampliado = false }: { edicao: EdicaoDaLombada; metodo: Metodo; ampliado?: boolean }) {
  const [capaFalhou, setCapaFalhou] = useState(false);
  const [arteFalhou, setArteFalhou] = useState(false);
  const { alturaMm, espessuraMm } = medidasFisicas(edicao);
  const escala = ampliado ? 1.32 : 0.86;
  const altura = Math.round(alturaMm * escala);
  const largura = Math.round(espessuraMm * escala);
  const [fundo, detalhe, tinta] = edicao.paleta;
  const recortes = recortesDaEdicao(edicao);
  const capa = capaFalhou ? undefined : edicao.capa;
  const arte = metodo === "original" ? edicao.original?.arte : metodo === "ia" ? edicao.ia : undefined;
  const temArte = !!arte && !arteFalhou;
  const temRecorte = metodo === "hibrida" && !!capa && !!recortes;
  const estilo = { width: largura, height: altura, "--fundo": fundo, "--detalhe": detalhe, "--tinta": tinta } as CSSProperties;

  if (metodo === "original" && !arte) {
    return <span className={estilos.indisponivel} style={estilo} role="img" aria-label={`${edicao.titulo}: original indisponível`} />;
  }

  return (
    <span className={estilos.livro} style={estilo} role="img" aria-label={`${edicao.titulo}, ${edicao.autor}`} data-acabamento={edicao.acabamento}>
      {metodo === "atual" ? (
        <span aria-hidden>
          <Lombada livro={livro(edicao)} altura={altura} dimensoes={{ h: altura, w: largura }} />
        </span>
      ) : (
        <>
          {temArte ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={estilos.arte} src={arte} alt="" onError={() => setArteFalhou(true)} />
          ) : null}
          {temRecorte ? (
            <>
              <RecorteCapa capa={capa} regiao={encaixarRecorte(recortes.topo, largura / (altura * 0.29))} classe={estilos.topo} aoFalhar={() => setCapaFalhou(true)} />
              <RecorteCapa capa={capa} regiao={encaixarRecorte(recortes.base, largura / (altura * 0.31))} classe={estilos.base} aoFalhar={() => setCapaFalhou(true)} />
            </>
          ) : null}
          {metodo !== "original" || !temArte ? (
            <span className={estilos.letras} aria-hidden>
              <strong>{edicao.titulo}</strong>
              <small>{edicao.autor}</small>
            </span>
          ) : null}
        </>
      )}
      <span className={estilos.luz} aria-hidden />
    </span>
  );
}

function Capa({ edicao }: { edicao: EdicaoDaLombada }) {
  const [falhou, setFalhou] = useState(false);
  const capa = edicao.capa;
  return capa && !falhou ? (
    <span className={estilos.frente} role="img" aria-label={`Capa de ${edicao.titulo}`} style={{ aspectRatio: capa.frente.largura / capa.frente.altura }}>
      <RecorteCapa capa={capa} regiao={capa.frente} aoFalhar={() => setFalhou(true)} />
    </span>
  ) : <span className={estilos.semCapa}>Capa indisponível</span>;
}

export function LaboratorioDeLombadas() {
  const [metodo, setMetodo] = useState<Metodo>("hibrida");
  const [livroIsolado, setLivroIsolado] = useState("");
  const visiveis = edicoesDaProva.filter((edicao) => !livroIsolado || livroIsolado === edicao.isbn);
  const indisponivel = metodo === "original" && visiveis.every((edicao) => !edicao.original);

  return (
    <AppShell aba="estantes">
      <div className={estilos.pagina}>
        <Link className={estilos.voltar} href="/estantes">← Estantes</Link>
        <header className={estilos.cabecalho}>
          <h1>Lombadas experimentais</h1>
          <p>Compare as artes de duas edições brasileiras em tamanho de estante.</p>
        </header>
        <section aria-labelledby="na-estante" className={estilos.estante}>
          <h2 id="na-estante">Na estante</h2>
          <div className={estilos.controles}>
            <label>Método
              <select value={metodo} onChange={(e) => setMetodo(metodos.find(({ id }) => id === e.target.value)?.id ?? "hibrida")}>
                {metodos.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
              </select>
            </label>
            <label>Livros
              <select value={livroIsolado} onChange={(e) => setLivroIsolado(e.target.value)}>
                <option value="">Os dois livros</option>
                {edicoesDaProva.map(({ isbn, titulo }) => <option key={isbn} value={isbn}>{titulo}</option>)}
              </select>
            </label>
          </div>
          <div className={estilos.prateleira} data-testid="prateleira" aria-live="polite">
            {indisponivel ? <p className={estilos.semOriginal}>Original autorizada indisponível para as edições selecionadas.</p> :
              visiveis.map((edicao) => <LivroFisico key={`${edicao.isbn}-${metodo}`} edicao={edicao} metodo={metodo} />)}
          </div>
          <PrateleiraMadeira className={`${estilos.trilho} -mt-[6px]`} />
        </section>
        <section aria-labelledby="comparacao" className={estilos.comparacao}>
          <h2 id="comparacao">Comparação por edição</h2>
          {edicoesDaProva.map((edicao) => (
            <article key={edicao.isbn} className={estilos.edicao}>
              <header>
                <h3>{edicao.titulo}</h3>
                <p>{edicao.autor} · {edicao.editora} · {edicao.ano} · {edicao.paginas} páginas</p>
                <p>ISBN {edicao.isbn} · Espessura estimada em {Math.round(medidasFisicas(edicao).espessuraMm)} mm</p>
                <a href={edicao.fonte} target="_blank" rel="noreferrer">Ficha da editora</a>
              </header>
              <div className={estilos.amostras}>
                <figure><div><Capa edicao={edicao} /></div><figcaption>Capa de referência</figcaption></figure>
                {metodos.map(({ id, nome }) => (
                  <figure key={id}>
                    <div>
                      {id === "original" && !edicao.original ? <span className={estilos.semCapa}>Sem imagem autorizada</span> :
                        id === "ia" && !edicao.ia ? <span className={estilos.semCapa}>Arte indisponível</span> :
                          <LivroFisico edicao={edicao} metodo={id} ampliado />}
                    </div>
                    <figcaption>{nome}</figcaption>
                  </figure>
                ))}
              </div>
            </article>
          ))}
        </section>
      </div>
    </AppShell>
  );
}
