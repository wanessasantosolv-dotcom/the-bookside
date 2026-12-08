"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { useHidratado } from "@/components/PerfilHidratacao";
import { EstrelasEscolha } from "@/components/marginalia/Estrelas";
import { livroLembrado } from "@/lib/catalogo";
import { pausarCelebracoes } from "@/lib/celebrar";
import { dataDoDia, diaDaData, diaLocal } from "@/lib/datas";
import { infoDoLivro } from "@/lib/estantes";
import { livroNaEstante } from "@/lib/identidade-livro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";
import { minhasReviewsDoClube, reviewDoLivro, semFichaNaEstante, type ReviewDoClube } from "@/lib/review-clube";

const sensacoes = ["Envolvente", "Reflexiva", "Marcante", "Tensa", "Comovente", "Lenta", "Divertida", "Intensa"];
const primaria = "flex min-h-12 w-full items-center justify-center rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50";
const secundaria = "flex min-h-12 w-full items-center justify-center rounded-pill border border-bordo/40 px-5 text-[15px] font-semibold text-bordo";
const minusculas = (t: string) => t.toLocaleLowerCase("pt-BR");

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
  const [doClube, setDoClube] = useState(review);
  const [nota, setNota] = useState(livro.nota ?? review?.nota ?? 0);
  const [selecionadas, setSelecionadas] = useState(livro.sensacoes ?? []);
  const [resenha, setResenha] = useState(livro.resenha ?? review?.texto ?? "");
  const [spoiler, setSpoiler] = useState(livro.resenha ? !!livro.resenhaSpoiler : !!(livro.resenhaSpoiler || review?.spoiler));
  const [favoritoEditado, setFavorito] = useState<boolean>();
  const favorito = favoritoEditado ?? favoritos.includes(livro.id);
  // pausado, abandonado e releitura em andamento continuam assim; o resto entra como lido
  const viraLido = !salvo || salvo.status === "quero" || ((salvo.status ?? "lendo") === "lendo" && terminou);
  const [fim, setFim] = useState(diaDaData(review?.encerradoEm ?? undefined) ?? (salvo && (salvo.status ?? "lendo") === "lendo" ? diaLocal() : ""));
  const vazia = !nota && !selecionadas.length && !resenha.trim() && semFichaNaEstante(salvo);

  function alternar(opcao: string) {
    const o = minusculas(opcao);
    setSelecionadas((s) => (s.some((v) => minusculas(v) === o) ? s.filter((v) => minusculas(v) !== o) : s.length < 3 ? [...s, o] : s));
  }

  function semClube() {
    setDoClube(undefined);
    setNota(livro.nota ?? 0);
    setResenha(livro.resenha ?? "");
    setSpoiler(!!livro.resenhaSpoiler);
  }

  function salvar(depois: "livro" | "completa") {
    const atual = livroNaEstante(usePerfil.getState().livros, livro);
    const agora = new Date().toISOString();
    const criterios = doClube ? Object.fromEntries(Object.entries(doClube.notas).filter(([, v]) => v)) : {};
    pausarCelebracoes(true); // a comemoração convida a avaliar, e a pessoa acabou de fazer isso
    try {
      editarLivro(atual ?? { id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa }, {
        nota: nota || undefined,
        sensacoes: selecionadas.length ? selecionadas : undefined,
        resenha: resenha.trim() || undefined,
        resenhaSpoiler: (resenha.trim() && spoiler) || undefined,
        ...(Object.keys(criterios).length && !atual?.notas ? { notas: { personagens: 0, plot: 0, escrita: 0, final: 0, ...criterios } } : {}),
        ...(doClube?.personagem && !atual?.personagem ? { personagem: doClube.personagem } : {}),
        ...(doClube?.citacao && !atual?.citacao ? { citacao: doClube.citacao } : {}),
        ...(viraLido ? { status: "lido" as const, lidoEm: fim ? dataDoDia(fim) : undefined, lidoSoAno: undefined, lidoSoMes: undefined, paginas: atual?.paginas ?? livro.paginas } : {}),
        fichaEm: atual?.fichaEm ?? agora,
        fichaEditadaEm: agora,
      });
    } finally {
      setTimeout(() => pausarCelebracoes(false), 50);
    }
    const id = atual?.id ?? livro.id;
    if (favoritoEditado !== undefined) {
      const atuais = usePerfil.getState().favoritos;
      if (!favoritoEditado) atualizar({ favoritos: atuais.filter((x) => x !== id) });
      else if (atuais.length < 6 && !atuais.includes(id)) atualizar({ favoritos: [...atuais, id] });
    }
    router.push(depois === "completa" ? `/livro/${id}/marginalia` : `/livro/${id}`);
  }

  const opcoes = [...sensacoes, ...(livro.sensacoes ?? []).filter((s) => !sensacoes.some((o) => minusculas(o) === minusculas(s)))];
  return (
    <div className="mt-5">
      {doClube ? (
        <div className="inverso mb-5 rounded-2xl bg-manteiga px-4 py-3 text-ameixa">
          <p className="text-[14px] font-semibold">Trouxe a sua review do {doClube.clube}</p>
          <p className="text-[13px]">Confira e salve. Antes disso, nada aparece no seu perfil.</p>
          <button type="button" onClick={semClube} className="min-h-10 text-[13px] font-semibold underline underline-offset-2">
            Começar do zero
          </button>
        </div>
      ) : null}

      <div className="flex flex-col items-center">
        <EstrelasEscolha valor={nota} onMudar={setNota} rotulo="Nota da leitura" tamanho={40} />
        {nota ? (
          <button type="button" onClick={() => setNota(0)} className="min-h-10 text-[13px] text-cinza">
            {nota.toLocaleString("pt-BR")} de 5 · <span className="underline">limpar</span>
          </button>
        ) : (
          <p className="flex min-h-10 items-center text-[13px] text-cinza">Toque para dar a nota</p>
        )}
      </div>

      <p className="mt-3 text-[13px] font-semibold text-tinta">
        Como foi a leitura? <span className="font-normal text-cinza">até 3</span>
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {opcoes.map((s) => {
          const on = selecionadas.some((v) => minusculas(v) === minusculas(s));
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              disabled={!on && selecionadas.length >= 3}
              onClick={() => alternar(s)}
              className={`inverso min-h-10 rounded-pill border px-3.5 text-[13px] ${on ? "border-rosa-claro bg-rosa-claro font-semibold text-ameixa" : "border-linha bg-creme-quente text-ameixa disabled:opacity-50"}`}
            >
              {minusculas(s)}
            </button>
          );
        })}
      </div>

      <label className="mt-5 block">
        <span className="text-[13px] font-semibold text-tinta">
          O que achou? <span className="font-normal text-cinza">opcional</span>
        </span>
        <textarea
          value={resenha}
          onChange={(e) => setResenha(e.target.value)}
          rows={4}
          className="mt-2 block w-full resize-y rounded-2xl border border-linha bg-creme-quente p-3 text-[16px] text-ameixa outline-none focus:border-bordo"
        />
      </label>
      {resenha.trim() ? (
        <label className="flex min-h-11 items-center gap-3 text-[14px] text-tinta">
          <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} className="size-5 accent-bordo" />
          Tem spoiler
        </label>
      ) : null}

      {viraLido ? (
        <label className="mt-4 block">
          <span className="text-[13px] font-semibold text-tinta">
            Quando terminou? <span className="font-normal text-cinza">opcional</span>
          </span>
          <input type="date" value={fim} max={diaLocal()} onChange={(e) => setFim(e.target.value)} className="mt-2 block w-full min-w-0 rounded-xl border border-linha bg-creme-quente px-3 py-3 text-[16px] outline-none focus:border-bordo" />
          <span className="mt-1.5 block text-[12px] text-cinza">O livro fica na sua estante como lido.</span>
        </label>
      ) : null}

      <label className="mt-3 flex min-h-11 items-center gap-3 text-[14px] text-tinta">
        <input type="checkbox" checked={favorito} disabled={!favorito && favoritos.length >= 6} onChange={(e) => setFavorito(e.target.checked)} className="size-5 accent-bordo" />
        {!favorito && favoritos.length >= 6 ? "Você já tem 6 favoritos no perfil" : "Colocar nos favoritos do perfil"}
      </label>

      <button type="button" disabled={vazia} onClick={() => salvar("livro")} className={`${primaria} mt-4`}>
        Salvar review
      </button>
      <button type="button" disabled={vazia} onClick={() => salvar("completa")} className="mt-1 min-h-11 w-full text-[14px] font-semibold text-bordo disabled:opacity-50">
        Salvar e abrir a ficha completa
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
