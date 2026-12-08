"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { useHidratado } from "@/components/PerfilHidratacao";
import { CamposDaFicha } from "@/components/ficha/CamposDaFicha";
import { apagarRascunho, doLivro, erroDeDatas, guardarRascunho, lerRascunho, paraLivro, soComNota, temConteudo, type ValoresDaFicha } from "@/components/ficha/valores";
import { livroLembrado } from "@/lib/catalogo";
import { pausarCelebracoes } from "@/lib/celebrar";
import { diaDaData, diaLocal } from "@/lib/datas";
import { infoDoLivro } from "@/lib/estantes";
import { livroNaEstante } from "@/lib/identidade-livro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";
import { minhasReviewsDoClube, reviewDoLivro, semFichaNaEstante, type ReviewDoClube } from "@/lib/review-clube";

const primaria = "flex min-h-12 w-full items-center justify-center rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50";
const secundaria = "flex min-h-12 w-full items-center justify-center rounded-pill border border-bordo/40 px-5 text-[15px] font-semibold text-bordo";

function Cabecalho({ livro }: { livro: LivroSalvo }) {
  return (
    <>
      <Link href={`/livro/${livro.id}`} className="-ml-1 inline-flex min-h-11 items-center px-1 text-[13px] font-semibold text-bordo">
        ← Voltar
      </Link>
      <div className="mt-1 flex items-center gap-4">
        <CapaAuto livro={livro} className="h-[96px] w-16 flex-none rounded-[4px] shadow-sm" />
        <div className="min-w-0">
          <h1 className="font-revista text-[24px] leading-tight break-words text-ameixa">{livro.titulo}</h1>
          <p className="mt-0.5 text-[13px] text-cinza">{livro.autor}</p>
        </div>
      </div>
    </>
  );
}

/** O livro não está entre os lidos: antes de avaliar, pergunta em que pé está a leitura. */
function JaLeu({ livro, salvo, aoDizerQueLeu }: { livro: LivroSalvo; salvo?: LivroSalvo; aoDizerQueLeu: () => void }) {
  const router = useRouter();
  const editarLivro = usePerfil((s) => s.editarLivro);
  const lendo = !!salvo && (salvo.status ?? "lendo") === "lendo";
  function guardar(status: "lendo" | "quero") {
    if (salvo?.status !== status && !(status === "lendo" && lendo))
      editarLivro(
        { id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa },
        { status, paginas: livro.paginas, ...(status === "lendo" ? { iniciadoEm: salvo?.iniciadoEm ?? new Date().toISOString() } : {}) },
      );
    router.push(`/livro/${salvo?.id ?? livro.id}`);
  }
  return (
    <div className="mt-7">
      <h2 className="text-[22px] font-medium text-ameixa">{lendo ? "você já terminou?" : "você já leu este livro?"}</h2>
      <p className="mt-1 text-[14px] text-cinza">{lendo ? "Ele está na sua estante como lendo." : salvo ? "Ele está na sua estante como quero ler." : "Ele ainda não está na sua estante."}</p>
      <div className="mt-5 space-y-2.5">
        <button type="button" onClick={aoDizerQueLeu} className={primaria}>
          {lendo ? "Terminei, quero avaliar" : "Já li, quero avaliar"}
        </button>
        <button type="button" onClick={() => guardar("lendo")} className={secundaria}>
          {lendo ? "Ainda estou lendo" : "Estou lendo"}
        </button>
        {lendo ? null : (
          <button type="button" onClick={() => guardar("quero")} className={secundaria}>
            Ainda não, quero ler
          </button>
        )}
      </div>
    </div>
  );
}

function Ficha({ livro, salvo, review, terminou }: { livro: LivroSalvo; salvo?: LivroSalvo; review?: ReviewDoClube; terminou: boolean }) {
  const router = useRouter();
  const editarLivro = usePerfil((s) => s.editarLivro);
  const atualizar = usePerfil((s) => s.atualizar);
  const favoritos = usePerfil((s) => s.favoritos);
  // pausado, abandonado e releitura em andamento continuam assim; o resto entra como lido
  const viraLido = !salvo || salvo.status === "quero" || ((salvo.status ?? "lendo") === "lendo" && terminou);
  const parou = salvo?.status === "abandonado" || salvo?.status === "pausado";
  const [daEstante] = useState<ValoresDaFicha>(() => ({ ...doLivro(livro), favorito: !!livro.amei || favoritos.includes(livro.id) }));
  // sem a review do clube: a estante, com a data de hoje para quem acabou de terminar
  const [semClube] = useState<ValoresDaFicha>(() => (viraLido && !daEstante.fim && salvo && (salvo.status ?? "lendo") === "lendo" ? { ...daEstante, quando: "dia", fim: diaLocal() } : daEstante));
  const [partida] = useState<ValoresDaFicha>(() =>
    review
      ? {
          ...semClube,
          nota: semClube.nota || review.nota || 0,
          texto: semClube.texto || review.texto || "",
          spoiler: semClube.texto ? semClube.spoiler : review.spoiler,
          notas: Object.keys(semClube.notas).length ? semClube.notas : soComNota(review.notas),
          personagem: semClube.personagem || review.personagem || "",
          trechos: semClube.trechos.length || !review.citacao ? semClube.trechos : [{ texto: review.citacao, naFicha: true }],
          ...(viraLido && review.encerradoEm ? { quando: "dia" as const, fim: diaDaData(review.encerradoEm) ?? "" } : {}),
        }
      : semClube,
  );
  const [rascunho] = useState(() => lerRascunho(livro.id, partida));
  const [v, setV] = useState(rascunho ?? partida);
  const [origem, setOrigem] = useState<"rascunho" | "clube" | null>(rascunho ? "rascunho" : review ? "clube" : null);
  const [versao, setVersao] = useState(0);
  const [noPerfil, setNoPerfil] = useState<boolean>();
  const [erro, setErro] = useState<string | null>(null);
  const salvando = useRef(false);
  const mostraNoPerfil = noPerfil ?? favoritos.includes(livro.id);
  const cheio = !mostraNoPerfil && favoritos.length >= 6;
  const mexeu = v !== partida;

  // o que ainda não foi salvo fica guardado neste aparelho
  useEffect(() => {
    if (!mexeu) return;
    const t = setTimeout(() => !salvando.current && guardarRascunho(livro.id, v), 700);
    return () => clearTimeout(t);
  }, [v, mexeu, livro.id]);

  function recomecar() {
    apagarRascunho(livro.id);
    setV(origem === "clube" ? semClube : partida);
    setOrigem(null);
    setVersao((x) => x + 1);
  }

  function salvar() {
    const problema = erroDeDatas(v);
    setErro(problema);
    if (problema) return;
    salvando.current = true;
    const atual = livroNaEstante(usePerfil.getState().livros, livro);
    const agora = new Date().toISOString();
    pausarCelebracoes(true); // a comemoração convida a avaliar, e a pessoa acabou de fazer isso
    try {
      editarLivro(atual ?? { id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa }, {
        ...paraLivro(v, atual, daEstante),
        ...(viraLido ? { status: "lido" as const, paginas: atual?.paginas ?? livro.paginas } : {}),
        ...(temConteudo(v) || atual?.fichaEm ? { fichaEm: atual?.fichaEm ?? agora, fichaEditadaEm: agora } : {}),
      });
    } finally {
      setTimeout(() => pausarCelebracoes(false), 50);
    }
    const id = atual?.id ?? livro.id;
    const atuais = usePerfil.getState().favoritos;
    if (atuais.includes(id) && (!v.favorito ? daEstante.favorito : noPerfil === false)) atualizar({ favoritos: atuais.filter((x) => x !== id) });
    else if (v.favorito && noPerfil && atuais.length < 6 && !atuais.includes(id)) atualizar({ favoritos: [...atuais, id] });
    apagarRascunho(livro.id);
    router.push(`/livro/${id}`);
  }

  return (
    <div className="mt-6">
      {origem ? (
        <div className="inverso mb-6 rounded-2xl bg-manteiga px-4 py-3 text-ameixa">
          <p className="text-[14px] font-semibold">{origem === "clube" ? `Trouxe a sua ficha do ${review?.clube}` : "Você tinha começado esta ficha"}</p>
          <p className="text-[13px]">{origem === "clube" ? "Confira e salve. Antes disso, nada aparece no seu perfil." : "Continue de onde parou e salve."}</p>
          <button type="button" onClick={recomecar} className="min-h-10 text-[13px] font-semibold underline underline-offset-2">
            {origem === "clube" ? "Começar do zero" : "Descartar"}
          </button>
        </div>
      ) : null}
      <CamposDaFicha
        key={versao}
        v={v}
        onMudar={setV}
        datas={parou ? "parei" : "terminei"}
        anotacoes={(salvo?.trechos ?? []).filter((t) => !t.naFicha)}
        aoFavoritar={
          <label className="mt-1 flex min-h-11 items-center gap-2.5 text-[13px] text-cinza">
            <input type="checkbox" checked={mostraNoPerfil} disabled={cheio} onChange={(e) => setNoPerfil(e.target.checked)} className="size-5 accent-bordo" />
            {cheio ? "Seu perfil já mostra 6 favoritos" : "Mostrar entre os favoritos do perfil"}
          </label>
        }
      />
      {viraLido ? <p className="mt-4 text-center text-[12px] text-cinza">O livro fica na sua estante como lido.</p> : null}
      {erro ? (
        <p role="alert" className="mt-3 text-[13px] text-erro">
          {erro}
        </p>
      ) : null}
      <button type="button" disabled={!temConteudo(v) && !v.favorito && !mexeu} onClick={salvar} className={`${primaria} mt-4`}>
        Salvar
      </button>
      <p className="mt-2 text-center text-[12px] text-cinza">
        Aparece no seu perfil e na página do livro.{" "}
        <Link href="/configuracoes#publicacoes" className="underline">
          Privacidade
        </Link>
      </p>
    </div>
  );
}

function Avaliar({ livro }: { livro: LivroSalvo }) {
  const livros = usePerfil((s) => s.livros);
  const salvo = livroNaEstante(livros, livro);
  const [procurar] = useState(() => semFichaNaEstante(salvo));
  // undefined = ainda procurando nos clubes; null = não tem
  const [review, setReview] = useState<ReviewDoClube | null | undefined>(procurar ? undefined : null);
  const [leu, setLeu] = useState(false);
  const eu = useMeuId();

  useEffect(() => {
    if (!procurar) return;
    let vivo = true;
    const responder = (r: ReviewDoClube | null) => vivo && setReview((a) => (a === undefined ? r : a));
    if (eu) void minhasReviewsDoClube().then((rs) => responder(reviewDoLivro(rs, livro) ?? null));
    const limite = setTimeout(() => responder(null), 3000); // sem conta ou com rede lenta, a ficha abre assim mesmo
    return () => {
      vivo = false;
      clearTimeout(limite);
    };
    // procura ao abrir, assim que a conta estiver pronta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eu]);

  const jaTemAlgo = !!(salvo?.nota || salvo?.sensacoes?.length || !semFichaNaEstante(salvo));
  const perguntar = !leu && !review && !jaTemAlgo && (!salvo || salvo.status === "quero" || (salvo.status ?? "lendo") === "lendo");
  return (
    <>
      <Cabecalho livro={livro} />
      {review === undefined ? (
        <p role="status" className="mt-7 text-[14px] text-cinza">
          Procurando a sua review…
        </p>
      ) : perguntar ? (
        <JaLeu livro={livro} salvo={salvo} aoDizerQueLeu={() => setLeu(true)} />
      ) : (
        <Ficha livro={livro} salvo={salvo} review={review ?? undefined} terminou={leu || !!review} />
      )}
    </>
  );
}

export default function AvaliarPage() {
  const { id } = useParams<{ id: string }>();
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  if (!hidratado) return <AppShell aba="estantes">{null}</AppShell>;
  const livro = infoDoLivro(id, livros, livroLembrado(id));
  if (!livro) notFound();
  return (
    <AppShell aba="estantes">
      <main data-rodape-acao className="mx-auto w-full max-w-lg px-6 pt-3 pb-28 lg:py-10">
        <Avaliar key={id} livro={livro} />
      </main>
    </AppShell>
  );
}
