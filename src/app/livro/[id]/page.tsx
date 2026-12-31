"use client";
import { paginasCorrigidas } from "@/lib/jornada-leitura";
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
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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
import { DadosDaLeitura } from "@/components/livro/DadosDaLeitura";
import { PainelDaLeitura } from "@/components/livro/PainelDaLeitura";
import css from "@/components/livro/Livro.module.css";
import { MeuExemplar } from "@/components/livro/MeuExemplar";
import { LivroOculto } from "@/components/livro/LivroOculto";
import { DesafiosDoLivro } from "@/components/desafios/DesafiosDoLivro";
import { Margens } from "@/components/livro/Margens";
import {
  notasDoApp,
  OQueAcharam,
  TodasAsAvaliacoes,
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
import { coresVivas, useCores } from "@/lib/corDaCapa";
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
          <p className="text-[15px] font-semibold text-tinta">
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
function SobreAObra({ livro, pais }: { pais: Pais | null;
livro: LivroSalvo & { sinopse?: string; buscandoSinopse?: boolean; ano?: number; isbn?: string; idioma?: string };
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
    livro.paginas ? ["páginas", String(livro.paginas)] : null,
    livro.ano ? ["publicação", String(livro.ano)] : null,
    livro.idioma ? ["idioma", idiomas[livro.idioma] ?? livro.idioma] : null,
    pais ? ["de onde vem", `${pais.nome} ${bandeira(pais.codigo)}`] : null,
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
      {/* só as páginas não valem um quadro: já estão embaixo do título */}
      {ficha.length > 1 ? (
        <dl className="mt-4 flex justify-around gap-2 rounded-2xl bg-papel/70 px-2 py-3 text-center">
          {ficha.map(([r, v]) => (
            <div key={r} className="min-w-0">
              <dt className="text-[12px] text-cinza">{r}</dt>
              <dd className="mt-1 text-[15px] font-semibold text-ameixa">{v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <ClassificacaoDoLivro key={livro.id} livro={livro} editavel={false} />
      <div className="mt-4">
        <button
          type="button"
          aria-expanded={mais}
          onClick={() => setMais((v) => !v)}
          className="min-h-11 text-[13px] font-semibold text-bordo"
        >
          {mais ? "esconder a crítica" : "o que a crítica disse"} {mais ? "⌃" : "⌄"}
        </button>
        {mais ? (
          <div className="mt-3 space-y-4 border-t border-linha pt-3 lg:border-fio">
            {livro.isbn ? <p className="text-[13px] text-cinza">ISBN {livro.isbn}</p> : null}
            {critica === undefined ? (
              <Carregamento texto="buscando a crítica…"/>
            ) : critica ? (
              <div>
                                <p className="mt-1 text-[15px] leading-[1.6] text-tinta-suave">{critica.texto}</p>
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
  const abasDoLivro = useRef<HTMLDivElement>(null);
  const [aba, setAba] = useState<"livro" | "avaliacoes" | "leitura">("livro");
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
  const coresDaCapa = useCores(capaEncontrada);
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
  // só quem está lendo tem como mexer na página atual; nas outras estantes ela acompanha o total
  const minimoDePaginas = (livro.status ?? "lendo") === "lendo" ? livro.paginaAtual ?? 0 : 0;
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

  const acoes = (parte: "topo" | "linha") => (
    <AcoesDoLivro
      parte={parte}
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

  const temLeitura = status !== null && status !== "tenho";
  const vivas = (coresDaCapa ? coresVivas(coresDaCapa) : null) ?? coresVivas("#75132c")!;
  const pintura = {
    "--fundo": vivas.fundo,
    "--base": vivas.base,
    "--tinta": vivas.claro ? vivas.tinta : "#f8f0e2",
    "--realce": vivas.tinta,
    "--sobre": vivas.sobreTinta,
    "--pilula": vivas.claro ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.17)",
    "--painel": vivas.claro ? `color-mix(in srgb, ${vivas.base} 34%, #fffdf8)` : `color-mix(in srgb, ${vivas.base} 88%, #000)`,
    "--aro": vivas.claro ? "70%" : "14%",
  } as CSSProperties;
  const abas = ([["livro", "o livro"], ["avaliacoes", "avaliações"], ["leitura", "minha leitura"]] as const).filter(([k]) => k !== "leitura" || salvo);
  // as abas sobem para o alto: a lista começa do começo
  const verAvaliacoes = () => { setAba("avaliacoes"); requestAnimationFrame(() => abasDoLivro.current?.scrollIntoView({ behavior: "smooth", block: "start" })); };
  const painelDe = (k: typeof aba) => ({ role: "tabpanel", id: `painel-${k}`, "aria-labelledby": `aba-${k}`, hidden: aba !== k });
  // o exemplar e "só eu vejo" valem também para um livro ainda fora da estante
  const daPessoa = (
    <div className="divide-y divide-linha overflow-hidden rounded-3xl bg-creme-quente">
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
            <LivroOculto oculto={!!livro.oculto} onMudar={(oculto) => editarLivro(base, { oculto, ...(salvo ? {} : { status: "quero" as const }) })} />
    </div>
  );

  return (
    <AppShell aba="estantes">
      {/* embaixo do relógio do celular: só desfoca o que passa rolando */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[15] h-[env(safe-area-inset-top)] backdrop-blur-md lg:hidden" />
      <div data-topo-proprio className="flex min-w-0 flex-1 flex-col">
        {/* ───── o alto: a cor da capa, o livro e o momento da leitura ───── */}
        <div style={pintura}>
        <div className="relative px-4 pt-[calc(env(safe-area-inset-top)+8px)] pb-4 lg:pt-6">
          <div aria-hidden className={css.cor} />
          <header className="relative z-30 mx-auto flex max-w-[760px] items-center justify-between">
            {/* volta para a tela de onde a pessoa veio; aberto direto pelo link, vai para a estante */}
            <Voltar padrao={voltar.href} className={`!ml-0 ${css.pilula} !text-[color:var(--tinta)]`} />
            {acoes("topo")}
          </header>
          <div className="relative z-20 mx-auto flex max-w-[760px] animate-subir flex-col items-center lg:flex-row lg:items-end lg:gap-8 lg:pt-4 lg:pb-2">
            <div data-capa-principal className="w-[140px] flex-none lg:w-[180px]">
              {(() => {
                const capa = <CapaLivro
                  key={livro.capa}
                  titulo={tituloLimpo(livro.titulo)}
                  capa={livro.capa}
                  autor={livro.autor}
                  onFalha={setCapaQuebrada}
                  carregarLogo
                  cor={corDoLivro(livro.id)}
                  className="w-full !rounded-md shadow-[0_20px_34px_-16px_rgba(30,5,10,.65)] [&>span:last-child]:text-sm"
                />;
                return salvo ? <button type="button" onClick={() => setTrocandoCapa(true)} aria-label="trocar a capa" className="block w-full">{capa}</button> : capa;
              })()}
            </div>
            <div className="mt-4 flex w-full min-w-0 flex-col items-center text-center lg:mt-0 lg:items-start lg:text-left" style={{ color: "var(--tinta)" }}>
              <h1 className={`max-w-full font-sans leading-[1.12] font-semibold tracking-tight break-words !text-[color:var(--tinta)] ${livro.titulo.length > 50 ? "text-[20px] lg:text-[28px]" : "text-[28px] lg:text-[34px]"}`}>{tituloLimpo(livro.titulo)}</h1>
              <p className="mt-1 text-[15px]">
                {autoriaConhecida(livro.autor) ? <Link href={linkDaAutoria(livro.autor)} className="-my-2 inline-block py-2 hover:underline">{livro.autor}</Link> : livro.autor}
              </p>
              {livro.paginas || mediaApp !== null ? (
                <p className="mt-1 text-[13px]">{[livro.paginas ? `${livro.paginas} páginas` : null, mediaApp !== null ? `${nota1(mediaApp)} ★` : null].filter(Boolean).join(" · ")}</p>
              ) : null}
              <div className="mt-3">{acoes("linha")}</div>
            </div>
          </div>
        </div>
          <div className="relative z-10 mx-auto w-full max-w-[760px] px-4 lg:px-0">
            <PainelDaLeitura livro={livro} status={status} onMarcar={(s) => marcar(s)} onReler={reler} />
          </div>
        </div>

        <div className="mx-auto w-full min-w-0 max-w-[760px] px-4 pb-12 lg:px-0 lg:pt-4">
          <div ref={abasDoLivro} role="tablist" aria-label="sobre este livro" className="scroll-mt-4 mt-5 flex gap-6 px-1">
            {abas.map(([k, nome]) => (
              <button key={k} type="button" role="tab" id={`aba-${k}`} aria-controls={`painel-${k}`} aria-selected={aba === k} onClick={() => setAba(k)} className="min-h-11 border-b-[3px] border-transparent text-[15px] text-cinza aria-selected:border-bordo aria-selected:font-semibold aria-selected:text-ameixa">{nome}</button>
            ))}
          </div>

          <div {...painelDe("livro")} className="mt-5 space-y-8">
            <SobreAObra livro={livro} pais={pais} />
            <OQueAcharam c={comunidade} livro={livro} aoVerTodas={verAvaliacoes} />
            <AlemDoLivro livro={livro} naEstante={tenho} />
            {salvo ? null : daPessoa}
          </div>

          <div {...painelDe("avaliacoes")} className="mt-5 space-y-8">
            <TodasAsAvaliacoes c={comunidade} livro={livro} aoEscrever={salvo ? `/livro/${encodeURIComponent(livro.id)}/avaliar` : undefined} />
            {clubes?.length ? <ClubesDoLivro lista={clubes} /> : null}
          </div>

          {salvo ? (
            <div {...painelDe("leitura")} className="mt-5 space-y-8">
              <div className="space-y-3">
                {temLeitura ? <DadosDaLeitura
                  livro={livro}
                  status={status}
                  onFormato={(formato) => editarLivro(base, { formato })}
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
                /> : null}
                {daPessoa}
              </div>
              <Margens
                key={livro.id}
                livro={livro}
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
              {temLeitura ? <DesafiosDoLivro id={livro.id} /> : null}
            </div>
          ) : null}
        </div>
      </div>
      {editandoInfo && salvo ? (
        <PainelContextual titulo="Editar informações do livro" aoFechar={() => setEditandoInfo(false)}>
          <div className="grid gap-4">
            <label className="grid gap-2 text-sm">Título<input autoFocus className="min-h-11 w-full rounded-md border border-campo bg-creme px-3 text-sm" value={tituloEditado} onChange={(e) => setTituloEditado(e.target.value)} maxLength={300}/></label>
            <label className="grid gap-2 text-sm">Autor<input className="min-h-11 w-full rounded-md border border-campo bg-creme px-3 text-sm" value={autorEditado} onChange={(e) => setAutorEditado(e.target.value)} maxLength={200}/></label>
            <label className="grid gap-2 text-sm">Páginas da minha edição<input type="number" inputMode="numeric" min={1} max={100000} step={1} className="min-h-11 w-full rounded-md border border-campo bg-creme px-3 text-sm" value={paginasEditadas} onChange={(e) => setPaginasEditadas(e.target.value)} /></label>
            {paginasEditadas && Number(paginasEditadas) < minimoDePaginas ? <p role="alert" className="text-xs text-bordo">você está na página {livro.paginaAtual}. ajuste o progresso antes de diminuir o total.</p> : null}
            <p className="text-xs text-cinza">As alterações ficam na sua estante pessoal.</p>
          </div>
          <ClassificacaoDoLivro key={livro.id} livro={{ ...livro, classificacao: classificacaoEditada }} aoAlterar={setClassificacaoEditada} />
          <button type="button" className="min-h-11 text-sm font-semibold text-bordo" onClick={() => { setCapaNoEditor(true); setEditandoInfo(false); setTrocandoCapa(true); }}>Trocar capa</button>
          <footer><button type="button" onClick={() => setEditandoInfo(false)}>Cancelar</button><button type="button" disabled={!tituloEditado.trim() || (!!paginasEditadas && (!Number.isInteger(Number(paginasEditadas)) || Number(paginasEditadas) < Math.max(1, minimoDePaginas) || Number(paginasEditadas) > 100000))} onClick={() => { editarLivro(base, { titulo: tituloEditado.trim(), autor: autorEditado.trim(), classificacao: classificacaoEditada, ...(capaEditada !== livro.capa ? { capa: capaEditada, capaEscolhida: true } : {}), ...(paginasEditadas ? paginasCorrigidas(livro, Number(paginasEditadas)) : {}) }); setEditandoInfo(false); }}>Salvar alterações</button></footer>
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
