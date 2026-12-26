"use client";
import { avisar, confirmar } from "@/components/ui/Confirmacao";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import { apagarFichaUnificada } from "@/lib/ficha-unificada";
import { soAno } from "@/lib/estantes";
import { CorpoDaFicha, NotaDaFicha } from "@/components/ficha/CorpoDaFicha";

import { Voltar } from "@/components/Voltar";
import { marcarRedirecionamento } from "@/lib/navegacao";
import Link from "next/link";
import { ClassificacaoDoLivro } from "@/components/marginalia/ClassificacaoDoLivro";
import { celebrar } from "@/lib/celebrar";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { TrocarCapa } from "@/components/TrocarCapa";
import { PainelContextual } from "@/components/PainelContextual";
import { temReleituraAberta } from "@/lib/leituras";
import { correcaoDeLido, PerguntaReleitura } from "@/components/estantes/AcoesDoLivro";
import { lembrarRemovido } from "@/components/AvisoRemovido";
import {
  dadosDoTermino,
  PerguntaTermino,
  type Termino,
} from "@/components/PerguntaTermino";
import { DestinoDaLeitura } from "@/components/leituras/DestinoDaLeitura";
import { useHidratado } from "@/components/PerfilHidratacao";
import { AcoesDoLivro } from "@/components/livro/AcoesDoLivro";
import { MeuCapitulo } from "@/components/livro/MeuCapitulo";
import { MeuExemplar } from "@/components/livro/MeuExemplar";
import { DesafiosDoLivro } from "@/components/desafios/DesafiosDoLivro";
import { Margens } from "@/components/livro/Margens";
import {
  EntreLeitores,
  NaSuaRede,
  notasDoApp,
  OQueDisseram,
  useComunidade,
} from "@/components/livro/Comunidade";
import {
  AlemDoLivro,
  ClubesDoLivro,
  useClubesDoLivro,
} from "@/components/livro/ClubesEAlem";
import { chaveTitulo, livroLembrado, useCapaDoLivro } from "@/lib/catalogo";
import { useSinopseEmPortugues } from "@/lib/sinopse";
import { corDoLivro } from "@/lib/cores";
import {
  fichaApagada,
  infoDoLivro,
  todasAsEstantes,
} from "@/lib/estantes";
import { bandeira, paisesDasAutoras, type Pais } from "@/lib/nacionalidade";
import { criticaNaWikipedia, type Critica } from "@/lib/opinioes";
import { autoriaConhecida, linkDaAutoria } from "@/lib/autores";
import {
  usePerfil,
  type LivroSalvo,
  type StatusLivro,
} from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** A ficha de leitura já preenchida, na página do livro. */
function FichaNoLivro({ livro, onExcluir }: { livro: LivroSalvo; onExcluir: () => void }) {
  const quando = soAno(livro) ?? (livro.lidoEm ? new Date(livro.lidoEm).toLocaleDateString("pt-BR", livro.lidoSoMes ? { month: "long", year: "numeric" } : { day: "numeric", month: "short", year: "numeric" }) : null);
  return (
    <section aria-label="Sua ficha" className="mt-6 rounded-2xl border border-linha bg-creme-quente p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-tinta">
            Sua ficha {livro.amei ? <span role="img" aria-label="favorito" className="text-bordo">♥</span> : null}
          </p>
          {livro.nota ? <NotaDaFicha nota={livro.nota} /> : <p className="text-[13px] text-cinza">sem nota</p>}
          {livro.fichaClubesPendente ? (
            <Link href={`/livro/${livro.id}/avaliar`} className="flex min-h-10 items-center text-[13px] font-semibold text-bordo underline">
              não chegou ao clube · tentar de novo
            </Link>
          ) : null}
          {quando ? (
            <p className="text-[12px] text-cinza">
              {livro.status === "abandonado" ? "parou em" : "terminou em"} {quando}
            </p>
          ) : null}
        </div>
        <Link href={`/livro/${livro.id}/avaliar`} className="flex min-h-10 items-center text-[13px] font-semibold text-bordo">
          Editar
        </Link>
      </div>
      <CorpoDaFicha
        sensacoes={livro.sensacoes}
        texto={livro.resenha ?? livro.anotacao}
        spoiler={!!livro.resenha && livro.resenhaSpoiler}
        citacao={livro.citacao}
        notas={livro.notas}
        personagem={livro.personagem}
        recomendaria={livro.recomendaria}
        releria={livro.releria}
      />
      <button type="button" onClick={onExcluir} className="mt-2 min-h-10 text-[12px] text-cinza">
        Excluir ficha
      </button>
    </section>
  );
}

const idiomas: Record<string, string> = {
  pt: "português",
  "pt-BR": "português",
  en: "inglês",
  es: "espanhol",
  fr: "francês",
  it: "italiano",
  de: "alemão",
};

const nota1 = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** de onde é quem escreveu (Wikidata, guardado no aparelho) */
function usePaisDoAutor(autor: string) {
  const [pais, setPais] = useState<Pais | null>(null);
  useEffect(() => {
    let vivo = true;
    if (!autoriaConhecida(autor)) return;
    paisesDasAutoras([autor])
      .then((c) => vivo && setPais(c[autor.toLowerCase()] ?? null))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [autor]);
  return pais;
}

/** "Sobre a obra": a sinopse sobre o papel, com "continuar lendo" e o resto numa expansão */
function SobreAObra({
  livro,
}: {
  livro: { titulo: string; autor: string; sinopse?: string; buscandoSinopse?: boolean; ano?: number; isbn?: string; idioma?: string; paginas?: number };
}) {
  const [aberta, setAberta] = useState(false);
  const [mais, setMais] = useState(false);
  const [critica, setCritica] = useState<Critica | null | undefined>(undefined);
  useEffect(() => {
    if (!mais || critica !== undefined) return;
    criticaNaWikipedia(livro.titulo, livro.autor)
      .then((c) => setCritica(c))
      .catch(() => setCritica(null));
  }, [mais, critica, livro.titulo, livro.autor]);
  const longa = (livro.sinopse?.length ?? 0) > 360;
  const ficha = [
    livro.ano ? ["publicação", String(livro.ano)] : null,
    livro.paginas ? ["páginas", String(livro.paginas)] : null,
    livro.idioma ? ["idioma da edição", idiomas[livro.idioma] ?? livro.idioma] : null,
    livro.isbn ? ["ISBN", livro.isbn] : null,
  ].filter((x): x is string[] => !!x);
  return (
    <div>
      <Titulo>
        sinopse
      </Titulo>
      {livro.sinopse ? (
        <>
          <p
            className={`mt-3 max-w-[62ch] text-[15px] leading-[1.7] text-tinta-suave ${aberta ? "" : "line-clamp-5"}`}
          >
            {livro.sinopse}
          </p>
          {longa ? (
            <button
              type="button"
              aria-expanded={aberta}
              onClick={() => setAberta((v) => !v)}
              className="mt-2 text-[13px] font-semibold text-bordo hover:underline"
            >
              {aberta ? "mostrar menos ⌃" : "continuar lendo ⌄"}
            </button>
          ) : null}
        </>
      ) : (
        livro.buscandoSinopse ? <Carregamento texto="buscando sinopse em português…"/> : <p className="mt-3 text-sm text-cinza">Ainda não encontramos uma sinopse em português.</p>
      )}
      <div className="mt-4">
        <button
          type="button"
          aria-expanded={mais}
          onClick={() => setMais((v) => !v)}
          className="min-h-11 text-[12px] font-semibold text-cinza hover:text-bordo"
        >
          {mais ? "menos detalhes" : "detalhes da edição e da crítica"} {mais ? "⌃" : "⌄"}
        </button>
        {mais ? (
          <div className="mt-3 space-y-4 border-t border-linha pt-3 lg:border-fio">
            {ficha.length ? (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[13px]">
                {ficha.map(([r, v]) => (
                  <div key={r}>
                    <dt className="text-[11px] text-cinza">{r}</dt>
                    <dd className="text-ameixa">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {critica === undefined ? (
              <Carregamento texto="buscando a crítica…"/>
            ) : critica ? (
              <div>
                <p className="text-[11px] text-cinza">o que a crítica disse</p>
                <p className="mt-1 text-[14px] leading-[1.6] text-tinta-suave">{critica.texto}</p>
                <a href={critica.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[12px] font-semibold text-bordo underline underline-offset-2">
                  na Wikipédia{critica.idioma === "en" ? " (em inglês)" : ""} ↗
                </a>
              </div>
            ) : (
              <p className="text-[12px] text-cinza">não achamos texto da crítica sobre este livro.</p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function LivroPage() {
  // endereços com espaço ou acento chegam codificados
  const { id: noEndereco } = useParams<{ id: string }>();
  const id = (() => { try { return decodeURIComponent(noEndereco); } catch { return noEndereco; } })();
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const proprias = usePerfil((s) => s.estantesProprias);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const removerLivro = usePerfil((s) => s.removerLivro);
  const favoritos = usePerfil((s) => s.favoritos);
  const router = useRouter();
  const [trocandoCapa, setTrocandoCapa] = useState(false);
  const [editandoInfo, setEditandoInfo] = useState(false);
  const [tituloEditado, setTituloEditado] = useState("");
  const [autorEditado, setAutorEditado] = useState("");
  const [paginasEditadas, setPaginasEditadas] = useState("");
  const [classificacaoEditada, setClassificacaoEditada] = useState<NonNullable<ReturnType<typeof usePerfil.getState>["livros"][number]>["classificacao"]>(undefined);
  const [capaEditada, setCapaEditada] = useState<string | undefined>(undefined);
  const [capaNoEditor, setCapaNoEditor] = useState(false);
  // saindo da página depois de tirar o livro: não mostra "não encontrado" no meio do caminho
  const [saindo, setSaindo] = useState(false);
  const [perguntarTermino, setPerguntarTermino] = useState(false);
  const [destinoPessoal, setDestinoPessoal] = useState<"pausado" | "abandonado" | null>(null);
  const [perguntarReleitura, setPerguntarReleitura] = useState<"lendo" | "quero" | null>(null);

  // livro que está só numa lista (fora da estante) também tem a sua página
  const daLista = proprias?.flatMap((e) => e.livros ?? []).find((l) => l.id === id);
  const encontrado = hidratado ? infoDoLivro(id, livros, livroLembrado(id) ?? (daLista as ReturnType<typeof livroLembrado>)) : null;
  const sinopsePt = useSinopseEmPortugues(encontrado);
  const [capaQuebrada, setCapaQuebrada] = useState<string>();
  const capaEncontrada = useCapaDoLivro(encontrado ?? {id, titulo: "", autor: ""}, capaQuebrada);
  const ref = encontrado
    ? { id: encontrado.id, titulo: encontrado.titulo, autor: encontrado.autor }
    : { id, titulo: "", autor: "" };
  const comunidade = useComunidade(ref);
  const clubes = useClubesDoLivro(ref.id, ref.titulo);
  const pais = usePaisDoAutor(ref.autor);
  const tenho = useMemo(() => new Set(livros.map((l) => chaveTitulo(l.titulo))), [livros]);

  useEffect(() => {
    if (encontrado && encontrado.id !== id) {
      marcarRedirecionamento(window.location.pathname + window.location.search);
      router.replace(`/livro/${encontrado.id}`);
    }
  }, [encontrado, id, router]);

  if (!hidratado || saindo || (encontrado && encontrado.id !== id)) return <AppShell aba="estantes"><Carregamento painel texto="abrindo o livro…" forma="livro"/></AppShell>;
  if (!encontrado) notFound();
  // o que veio da busca pode trazer idioma e ISBN da edição
  const daBusca = encontrado as typeof encontrado & { idioma?: string; isbn?: string };
  const livro = {
    ...encontrado,
    amei: !!encontrado.amei || favoritos.includes(encontrado.id),
    capa: capaEncontrada,
    idioma: daBusca.idioma,
    isbn: daBusca.isbn,
    sinopse: sinopsePt.texto,
    buscandoSinopse: sinopsePt.buscando,
  };
  const salvo = livros.some((l) => l.id === id);
  const status: StatusLivro | null = salvo ? (livro.status ?? "lendo") : null;
  const base = {
    id: livro.id,
    titulo: livro.titulo,
    autor: livro.autor,
    capa: livro.capa,
    genero: livro.genero,
    categorias: livro.categorias,
    isbn: livro.isbn, asin: livro.asin, idioma: livro.idioma, editora: livro.editora,
  };
  const estantesProprias = todasAsEstantes(proprias ?? []).filter((e) => e.propria);
  const temFicha = !!(
    livro.nota ||
    livro.reacao ||
    livro.personagem ||
    livro.citacao ||
    livro.resenha ||
    livro.sensacoes?.length ||
    (livro.notas && Object.values(livro.notas).some(Boolean))
  );
  const voltar =
    status === "lido"
      ? { href: "/estantes/lidos", r: "lidos" }
      : status === "quero"
        ? { href: "/estantes/quero-ler", r: "quero ler" }
        : status === "lendo"
          ? { href: "/estantes/lendo", r: "lendo" }
          : status === "tenho"
            ? { href: "/estantes/meus-livros", r: "meus livros" }
            : { href: "/estantes", r: "estantes" };

  // a nota da comunidade (the bookside) para a linha de cima
  const notas = notasDoApp(comunidade);
  const mediaApp = notas.length ? notas.reduce((t, n) => t + n, 0) / notas.length : null;

  async function tirarDaEstante() {
    const salvoAgora = livros.find((l) => l.id === id);
    if (!salvoAgora) return;
    if (
      !(await confirmar(
        status === "tenho"
          ? `tirar "${livro!.titulo}" de meus livros? ele não está em nenhuma outra lista, então sai da sua estante.`
          : `tirar "${livro!.titulo}" da sua estante? a nota, a resenha e o progresso saem junto.`, { sim: "tirar da estante", perigo: true },
      ))
    )
      return;
    lembrarRemovido(salvoAgora, favoritos.includes(id));
    setSaindo(true);
    router.push(`${voltar.href}?removido=${encodeURIComponent(livro!.titulo)}`);
    removerLivro(id);
  }

  function marcar(s: StatusLivro, termino?: Termino, correcao?: Partial<LivroSalvo>) {
    // "já li" sempre pergunta quando a pessoa terminou
    if (s === "lido" && !termino) return setPerguntarTermino(true);
    if ((s === "lendo" || s === "quero") && livro!.status === "lido" && !correcao) return setPerguntarReleitura(s);
    if (s === "abandonado" || s === "pausado") return setDestinoPessoal(s);
    const agora = new Date().toISOString();
    editarLivro(base, {
      status: s,
      paginas: livro!.paginas,
      ...(s === "lendo" ? { iniciadoEm: livro!.iniciadoEm ?? agora } : {}),
      ...(s === "lido" && termino
        ? { ...dadosDoTermino(termino), paginaAtual: livro!.paginas }
        : {}),
      ...correcao,
    });
    // terminou agora (não era lido antes): comemora — a própria celebração
    // oferece "fazer a ficha" e "compartilhar", sem brigar com a animação
    if (s === "lido" && livro!.status !== "lido") {
      // a celebração vem da própria estante (perfil-store), em qualquer tela
    }
  }

  /** começa de novo: a leitura anterior vai para o histórico */
  async function reler() {
    if (!(await confirmar("começar uma releitura? a leitura anterior fica guardada no histórico.", { sim: "começar releitura" }))) return;
    editarLivro(base, { status: "lendo", paginas: livro!.paginas });
  }

  async function cancelarReleitura() {
    if (await confirmar("cancelar esta releitura? o livro volta para os lidos com a conclusão anterior. suas anotações ficam guardadas.", { sim: "cancelar releitura", nao: "manter releitura" })) {
      usePerfil.getState().cancelarReleitura(livro.id);
    }
  }

  function alternarEstante(eid: string) {
    const atual = livro!.estantes ?? [];
    editarLivro(base, {
      status: livro!.status ?? "quero",
      estantes: atual.includes(eid) ? atual.filter((x) => x !== eid) : [...atual, eid],
    });
  }

  function alternarAmei() {
    editarLivro(base, { ...(salvo ? {} : { status: "quero" as const }), amei: !livro!.amei });
    if (!livro!.amei) celebrar({ tipo: "favorito", titulo: livro!.titulo });
  }

  const biblio = [
    livro.paginas ? `${livro.paginas} páginas` : null,
    livro.idioma ? (idiomas[livro.idioma] ?? livro.idioma) : null,
    pais ? `${pais.nome} ${bandeira(pais.codigo)}` : null,
  ].filter(Boolean);

  const acoes = (
    <AcoesDoLivro
      id={livro.id}
      titulo={tituloLimpo(livro.titulo)}
      status={status}
      amei={!!livro.amei}
      estantes={estantesProprias}
      naEstante={livro.estantes ?? []}
      salvo={salvo}
      onMarcar={(s) => marcar(s)}
      onAmei={alternarAmei}
      onEstante={alternarEstante}
      onTrocarCapa={() => setTrocandoCapa(true)}
      onEditarInfo={() => { setTituloEditado(livro.titulo); setAutorEditado(livro.autor ?? ""); setPaginasEditadas(String(livro.paginas ?? "")); setClassificacaoEditada(livro.classificacao); setCapaEditada(livro.capa); setEditandoInfo(true); }}
      onTirar={tirarDaEstante}
      releitura={temReleituraAberta(livro)}
      onCancelarReleitura={cancelarReleitura}
    />
  );

  return (
    <AppShell aba="estantes">
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[15] h-[env(safe-area-inset-top)] bg-creme lg:hidden" />
      <div data-topo-proprio className="flex min-w-0 flex-1 flex-col pt-[env(safe-area-inset-top)] lg:bg-jornal lg:pt-0">
        <div className="largura-app mx-auto w-full min-w-0 max-w-[1180px] px-4 pb-12 sm:px-6 lg:px-12 lg:pt-6">
          <header className="flex items-center justify-between pt-2 lg:pt-0">
            {/* volta para a tela de onde a pessoa veio; aberto direto pelo link, vai para a estante */}
            <Voltar
              padrao={voltar.href}
              className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo"
            />
          </header>

          {/* ───── linha 1: capa · o livro · meu capítulo ───── */}
          <div className="mt-2 grid min-w-0 grid-cols-[minmax(0,1fr)] animate-subir gap-4 lg:mt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,2fr)] lg:gap-10">
            <div className="flex gap-4 lg:contents">
              <div className="w-[100px] flex-none sm:w-[140px] lg:w-full">
                {salvo ? (
                  <button
                    type="button"
                    onClick={() => setTrocandoCapa(true)}
                    aria-label="trocar a capa"
                    className="group relative block w-full"
                  >
                    <CapaLivro
                      key={livro.capa}
                      titulo={tituloLimpo(livro.titulo)}
                      capa={livro.capa}
                      onFalha={setCapaQuebrada}
                      carregarLogo
                      cor={corDoLivro(livro.id)}
                      className="w-full shadow-[0_22px_40px_-22px_rgba(43,20,32,.55)] [&>span:last-child]:text-sm lg:[&>span:last-child]:text-lg"
                    />
                  </button>
                ) : (
                  <CapaLivro
                    key={livro.capa}
                    titulo={tituloLimpo(livro.titulo)}
                    capa={livro.capa}
                    onFalha={setCapaQuebrada}
                    carregarLogo
                    cor={corDoLivro(livro.id)}
                    className="w-full shadow-[0_22px_40px_-22px_rgba(43,20,32,.55)] [&>span:last-child]:text-sm lg:[&>span:last-child]:text-lg"
                  />
                )}
                {salvo ? (
                  <button
                    type="button"
                    onClick={() => setTrocandoCapa(true)}
                    className="mt-2 flex min-h-9 w-full items-center justify-center gap-1 rounded-pill border border-bege text-[11px] font-semibold text-bordo hover:border-bordo"
                  >
                    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 7h3l2-3h6l2 3h3v13H4z" />
                      <circle cx="12" cy="13" r="3.5" />
                    </svg>
                    trocar capa
                  </button>
                ) : null}
              </div>
              <div className="min-w-0 flex-1 lg:pt-1">
                <h1
                  className={`mt-1 break-words font-display leading-[1.05] font-semibold text-bordo lg:font-revista lg:font-normal lg:text-tinta ${
                    livro.titulo.length > 50 ? "text-[22px] lg:text-[34px]" : "text-[25px] lg:text-[44px]"
                  }`}
                >
                  {tituloLimpo(livro.titulo)}
                </h1>
                <p className="mt-1.5 text-[14px] text-tinta-suave lg:text-[15px]">
                  {autoriaConhecida(livro.autor) ? (
                    <Link href={linkDaAutoria(livro.autor)} className="-my-3 inline-block py-3 hover:text-bordo hover:underline">
                      {livro.autor} →
                    </Link>
                  ) : (
                    livro.autor
                  )}
                </p>
                {livro.ano ? <p className="mt-1 text-xs text-tinta-suave">{livro.ano}</p> : null}
                {mediaApp !== null ? (
                  <p className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-[18px] text-ouro">★</span>
                    <b className="text-[18px] font-semibold text-ameixa tabular-nums">{nota1(mediaApp)}</b>
                    <span className="text-[13px] text-cinza">
                      ({notas.length} {notas.length === 1 ? "avaliação" : "avaliações"})
                    </span>
                  </p>
                ) : null}
                {biblio.length ? (
                  <p className="mt-2.5 text-[13px] text-tinta-suave">{biblio.join(" · ")}</p>
                ) : null}
                <ClassificacaoDoLivro key={livro.id} livro={livro} editavel={false} />
                <div className="mt-5 hidden lg:block">{acoes}</div>
              </div>
            </div>
            <div className="lg:hidden">{acoes}</div>
            <MeuCapitulo
              livro={livro}
              status={status === "tenho" ? null : status}
              onMarcar={(s) => marcar(s)}
              onFormato={(formato) => editarLivro(base, { formato })}
              onPausar={() => marcar("pausado")}
              onAbandonar={() => marcar("abandonado")}
              onReler={reler}
              onCancelarReleitura={cancelarReleitura}
              onCorrigirDuplicata={async (indice, manterAnterior) => {
                const salvo = usePerfil.getState().livros.find((item) => item.id === livro.id);
                const anteriores = salvo?.releituras;
                const anterior = anteriores?.[indice];
                if (!anterior || anterior !== livro.releituras?.[indice] || salvo?.status !== "lido") return;
                if (!(await confirmar("unir estes dois registros em uma leitura? a data e a nota da conclusão escolhida serão mantidas.", { sim: "unir" }))) return;
                editarLivro(base, {
                  ...(manterAnterior ? { lidoEm: anterior.lidoEm, lidoSoAno: anterior.lidoSoAno, lidoSoMes: anterior.lidoSoMes, nota: anterior.nota, formato: anterior.formato ?? salvo.formato } : {}),
                  iniciadoEm: (manterAnterior ? anterior.iniciadoEm : salvo.iniciadoEm) ?? (manterAnterior ? salvo.iniciadoEm : anterior.iniciadoEm),
                  releituras: anteriores!.filter((_, i) => i !== indice),
                });
              }}
            />
            <MeuExemplar
              livro={livro}
              fora={status === null || status === "tenho"}
              onMudar={(d) => {
                // fora das listas, ter o exemplar guarda o livro só em "meus livros"; deixar de ter tira da biblioteca
                if (status === null) return editarLivro(base, { ...d, status: "tenho", paginas: livro.paginas });
                if (status === "tenho" && d.possuido === false) return void tirarDaEstante();
                editarLivro(base, d);
              }}
            />
            {status !== null && status !== "tenho" ? <DesafiosDoLivro id={livro.id} /> : null}
          </div>

          {/* ───── linha 2: sobre a obra · nas suas margens ───── */}
          <div className="mt-9 grid gap-9 border-t border-linha pt-7 lg:mt-12 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-fio lg:border-fio lg:pt-9">
            <div className="lg:pr-10">
              <SobreAObra livro={livro} />
            </div>
            <div className="lg:pl-10">
              {salvo ? (
                <div className="mb-4 flex flex-wrap gap-3">
                  {status === "lido" && !temFicha ? <Link href={`/livro/${livro.id}/avaliar`} className="inline-flex min-h-11 items-center rounded-full bg-bordo px-4 text-sm font-semibold text-creme">Avaliar leitura</Link> : null}
                </div>
              ) : null}
              <Margens
                key={livro.id}
                livro={livro}
                salvo={salvo}
                onTrechos={(trechos) => editarLivro(base, { status: status ?? "lendo", trechos })}
                onAnotacao={(anotacao) => editarLivro(base, { status: status ?? "lendo", anotacao })}
                ficha={
                  temFicha ? (
                    <FichaNoLivro
                      livro={livro}
                      onExcluir={async () => {
                        if (
                          !(await confirmar(
                            "excluir a sua ficha da estante e dos clubes vinculados? as avaliações e as respostas do clube serão removidas. o livro continua na estante.", { sim: "excluir ficha", perigo: true },
                          ))
                        )
                          return;
                        try {
                          await apagarFichaUnificada(livro);
                          editarLivro(base, { ...fichaApagada, fichaUnificadaEm: undefined, fichaClubes: undefined, fichaClubesDetalhes: undefined, fichaNoClube: undefined, fichaClubesPendente: undefined, resenhaApagadaEm: undefined, trechos: livro.trechos?.map(t => ({ ...t, naFicha: undefined })) });
                        } catch {
                          void avisar("não foi possível excluir a ficha dos clubes. tente de novo.");
                        }
                      }}
                    />
                  ) : null
                }
              />
            </div>
          </div>

          {/* ───── linhas 3 e 4: entre leitores · rede · resenhas · clubes ───── */}
          <div className="mt-9 flex flex-col gap-9 border-t border-linha pt-7 lg:mt-12 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-12 lg:gap-y-12 lg:border-fio lg:pt-9">
            <div className="order-1 lg:col-start-1 lg:row-start-1">
              <EntreLeitores c={comunidade} />
            </div>
            <div className="order-2 lg:col-start-2 lg:row-start-1 lg:border-l lg:border-fio lg:pl-12">
              <NaSuaRede c={comunidade} />
            </div>
            {clubes?.length ? (
              <div className="order-3 lg:col-start-2 lg:row-start-2 lg:border-l lg:border-fio lg:pl-12">
                <ClubesDoLivro lista={clubes} />
              </div>
            ) : null}
            <div
              className={`order-4 lg:row-start-2 ${clubes?.length ? "lg:col-start-1" : "lg:col-span-2"}`}
            >
              <OQueDisseram c={comunidade} livro={livro} />
            </div>
          </div>

          {/* ───── linha 5: para além deste livro ───── */}
          <div className="mt-9 lg:mt-12">
            <AlemDoLivro livro={livro} naEstante={tenho} />
          </div>
        </div>
      </div>
      {editandoInfo && salvo ? (
        <PainelContextual titulo="Editar informações do livro" aoFechar={() => setEditandoInfo(false)}>
          <div className="grid gap-4">
            <label className="grid gap-1.5 text-sm">Título<input autoFocus className="min-h-11 w-full rounded-md border border-linha bg-creme px-3 text-sm" value={tituloEditado} onChange={(e) => setTituloEditado(e.target.value)} maxLength={300}/></label>
            <label className="grid gap-1.5 text-sm">Autor<input className="min-h-11 w-full rounded-md border border-linha bg-creme px-3 text-sm" value={autorEditado} onChange={(e) => setAutorEditado(e.target.value)} maxLength={200}/></label>
            <label className="grid gap-1.5 text-sm">Páginas da minha edição<input type="number" inputMode="numeric" min={1} max={100000} step={1} className="min-h-11 w-full rounded-md border border-linha bg-creme px-3 text-sm" value={paginasEditadas} onChange={(e) => setPaginasEditadas(e.target.value)} /></label>
            {paginasEditadas && Number(paginasEditadas) < (livro.paginaAtual ?? 0) ? <p role="alert" className="text-xs text-bordo">O total não pode ser menor que a página atual. Ajuste seu progresso primeiro.</p> : null}
            <p className="text-xs text-cinza">As alterações ficam na sua estante pessoal.</p>
          </div>
          <ClassificacaoDoLivro key={livro.id} livro={{ ...livro, classificacao: classificacaoEditada }} aoAlterar={setClassificacaoEditada} />
          <button type="button" className="min-h-11 text-sm font-semibold text-bordo" onClick={() => { setCapaNoEditor(true); setEditandoInfo(false); setTrocandoCapa(true); }}>Trocar capa</button>
          <footer><button type="button" onClick={() => setEditandoInfo(false)}>Cancelar</button><button type="button" disabled={!tituloEditado.trim() || (!!paginasEditadas && (!Number.isInteger(Number(paginasEditadas)) || Number(paginasEditadas) < Math.max(1, livro.paginaAtual ?? 0) || Number(paginasEditadas) > 100000))} onClick={() => { editarLivro(base, { titulo: tituloEditado.trim(), autor: autorEditado.trim(), classificacao: classificacaoEditada, ...(capaEditada !== livro.capa ? { capa: capaEditada, capaEscolhida: true } : {}), ...(paginasEditadas ? { paginas: Number(paginasEditadas) } : {}) }); setEditandoInfo(false); }}>Salvar alterações</button></footer>
        </PainelContextual>
      ) : null}
      {trocandoCapa ? (
        <TrocarCapa
          titulo={tituloLimpo(livro.titulo)}
          autor={livro.autor}
          atual={capaNoEditor ? capaEditada : livro.capa}
          onFechar={() => { setTrocandoCapa(false); if (capaNoEditor) { setCapaNoEditor(false); setEditandoInfo(true); } }}
          onEscolher={(capa) => { if (capaNoEditor) setCapaEditada(capa); else editarLivro(base, { capa, capaEscolhida: true }); }}
        />
      ) : null}
      {perguntarReleitura ? (
        <PerguntaReleitura
          planejada={perguntarReleitura === "quero"}
          onFechar={() => setPerguntarReleitura(null)}
          onReler={() => { editarLivro(base, { status: perguntarReleitura }); setPerguntarReleitura(null); }}
          onCorrigir={() => { marcar(perguntarReleitura, undefined, correcaoDeLido(livro)); setPerguntarReleitura(null); }}
        />
      ) : null}
      {destinoPessoal ? <DestinoDaLeitura livro={livro} acao={destinoPessoal === "pausado" ? "pausar leitura?" : "abandonar leitura?"} executar={async () => {}} aoFechar={() => setDestinoPessoal(null)} aoConcluir={() => setDestinoPessoal(null)} /> : null}
      {perguntarTermino ? (
        <PerguntaTermino
          titulo={tituloLimpo(livro.titulo)}
          autor={livro.autor}
          capa={livro.capa}
          anterior={usePerfil.getState().livros.find((x) => x.id === livro.id)}
          inicial={livro.lidoEm}
          notaInicial={livro.nota}
          formatoInicial={livro.formato}
          onCancelar={() => setPerguntarTermino(false)}
          onConfirmar={(t) => {
            setPerguntarTermino(false);
            marcar("lido", t);
          }}
        />
      ) : null}
    </AppShell>
  );
}
