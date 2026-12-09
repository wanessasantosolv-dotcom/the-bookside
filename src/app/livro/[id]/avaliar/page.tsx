"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { useHidratado } from "@/components/PerfilHidratacao";
import { CamposDaFicha, campoDaFicha, ParteDaFicha } from "@/components/ficha/CamposDaFicha";
import { apagarRascunho, doLivro, erroDeDatas, guardarRascunho, lerRascunho, paraLivro, temConteudo, type ValoresDaFicha } from "@/components/ficha/valores";
import { livroLembrado } from "@/lib/catalogo";
import { pausarCelebracoes } from "@/lib/celebrar";
import { diaLocal } from "@/lib/datas";
import { infoDoLivro } from "@/lib/estantes";
import { livroNaEstante } from "@/lib/identidade-livro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";
import { semFichaNaEstante } from "@/lib/review-clube";
import { completarFicha, conflitosFicha, usarFichaDoClube, sincronizarFicha, vinculosDaFicha, type VinculoFicha } from "@/lib/ficha-unificada";
import { type RespostaDaFicha } from "@/lib/clubes";
import { useNuvem } from "@/lib/nuvem";

const primaria = "flex min-h-12 w-full items-center justify-center rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50";
const secundaria = "flex min-h-12 w-full items-center justify-center rounded-pill border border-bordo/40 px-5 text-[15px] font-semibold text-bordo";

function Cabecalho({ livro, voltar }: { livro: LivroSalvo; voltar: string }) {
  return (
    <>
      <Link href={voltar} className="-ml-1 inline-flex min-h-11 items-center px-1 text-[13px] font-semibold text-bordo">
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

function Ficha({ livro, salvo, vinculos, contexto, terminou, voltar }: { livro: LivroSalvo; salvo?: LivroSalvo; vinculos: VinculoFicha[]; contexto?: string; terminou: boolean; voltar: string }) {
  const router = useRouter();
  const editarLivro = usePerfil((s) => s.editarLivro);
  const atualizar = usePerfil((s) => s.atualizar);
  const favoritos = usePerfil((s) => s.favoritos);
  // pausado, abandonado e releitura em andamento continuam assim; o resto entra como lido
  const viraLido = !salvo || salvo.status === "quero" || ((salvo.status ?? "lendo") === "lendo" && terminou);
  const parou = salvo?.status === "abandonado" || salvo?.status === "pausado";
  const [daEstante] = useState<ValoresDaFicha>(() => ({ ...doLivro(salvo ?? livro), favorito: !!livro.amei || favoritos.includes(livro.id) }));
  // sem a review do clube: a estante, com a data de hoje para quem acabou de terminar
  const [semClube] = useState<ValoresDaFicha>(() => (viraLido && !daEstante.fim && salvo && (salvo.status ?? "lendo") === "lendo" ? { ...daEstante, quando: "dia", fim: diaLocal() } : daEstante));
  const [partida] = useState(() => completarFicha(semClube, vinculos, !!salvo?.fichaUnificadaEm));
  const [preferencias, setPreferencias] = useState<Record<string, boolean>>(() => Object.fromEntries(vinculos.map(({ l, ficha }) => [l.id, salvo?.fichaClubes?.[l.id] ?? (ficha ? !!ficha.texto : l.id === contexto)])));
  const [detalhes, setDetalhes] = useState<Record<string, boolean>>(() => Object.fromEntries(vinculos.map(({ l, ficha }) => [l.id, salvo?.fichaClubesDetalhes?.[l.id] ?? (ficha ? !!(ficha.citacao || ficha.personagem) : l.id === contexto)])));
  const [respostas, setRespostas] = useState<Record<string, RespostaDaFicha[]>>(() => Object.fromEntries(vinculos.map(({ l, ficha }) => [l.id, ficha?.respostas ?? []])));
  const [conflitos] = useState(() => salvo?.fichaUnificadaEm ? [] : vinculos.filter(({ ficha }) => ficha && conflitosFicha(partida, ficha)));
  const [confirmou, setConfirmou] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const eu = useMeuId();
  const [rascunho] = useState(() => lerRascunho(livro.id, partida));
  const [v, setV] = useState(rascunho ?? partida);
  const [origem, setOrigem] = useState<"rascunho" | null>(rascunho ? "rascunho" : null);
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
    setV(partida);
    setOrigem(null);
    setVersao((x) => x + 1);
  }

  async function salvar() {
    const problema = erroDeDatas(v);
    setErro(problema);
    if (problema || ocupado || (conflitos.length && !confirmou)) return;
    setOcupado(true);
    salvando.current = true;
    guardarRascunho(livro.id, v);
    try {
      // Revalida todos os vínculos antes de gravar e evita escrever com uma sessão diferente.
      const atuais = await vinculosDaFicha(livro);
      if (atuais.some(({ l }) => !vinculos.some(x => x.l.id === l.id)) || vinculos.some(({ l }) => !atuais.some(x => x.l.id === l.id))) throw new Error("Vínculos alterados");
      await sincronizarFicha(v, atuais, preferencias, detalhes, respostas, eu);
    } catch {
      salvando.current = false;
      setOcupado(false);
      setErro("Não foi possível sincronizar a ficha com o clube. Seu rascunho está salvo neste aparelho. Tente novamente.");
      return;
    }
    if (useNuvem.getState().usuario?.id !== eu && (eu || useNuvem.getState().usuario)) { setErro("Sua conta mudou. Abra a ficha novamente."); setOcupado(false); salvando.current = false; return; }
    const atual = livroNaEstante(usePerfil.getState().livros, livro);
    const agora = new Date().toISOString();
    pausarCelebracoes(true); // a comemoração convida a avaliar, e a pessoa acabou de fazer isso
    try {
      editarLivro(atual ?? { id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa }, {
        ...paraLivro(v, atual, daEstante),
        fichaUnificadaEm: agora,
        fichaClubes: { ...atual?.fichaClubes, ...preferencias },
        fichaClubesDetalhes: { ...atual?.fichaClubesDetalhes, ...detalhes },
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
    router.push(contexto ? voltar : `/livro/${id}`);
  }

  return (
    <div className="mt-6">
      {origem ? (
        <div className="inverso mb-6 rounded-2xl bg-manteiga px-4 py-3 text-ameixa">
          <p className="text-[14px] font-semibold">Você tinha começado esta ficha</p>
          <button type="button" onClick={recomecar} className="min-h-10 text-[13px] font-semibold underline">Descartar rascunho</button>
        </div>
      ) : null}
      {vinculos.length > 0 && <div className="mb-5 rounded-xl border border-linha bg-creme-quente p-3 text-[13px] text-cinza">
        <p className="font-semibold text-ameixa">Uma ficha para sua estante e seus clubes</p>
        <p>As notas e a avaliação são editadas aqui. Os dados que você já preencheu no clube aparecem nesta ficha; ao salvar, as alterações ficam nos dois lugares, respeitando as opções de compartilhamento abaixo.</p>
      </div>}
      {conflitos.length > 0 && <div className="mb-5 space-y-3 rounded-xl border border-linha p-3 text-[13px]">
        <p className="font-semibold text-ameixa">Encontramos avaliações antigas diferentes</p>
        <p>Confira as versões antes de salvar. Você pode incorporar o conteúdo do clube e editar a ficha livremente.</p>
        {conflitos.map(({ l, nome, ficha }) => <div className="space-y-1 border-t border-linha pt-2" key={l.id}>
          <p className="font-semibold">{nome} — {ficha?.nota ?? "sem nota"} ★</p>
          {ficha?.texto && <p className="whitespace-pre-wrap">{ficha.texto}</p>}
          {ficha?.personagem && <p>Personagem: {ficha.personagem}</p>}
          {Object.entries(ficha?.notas ?? {}).map(([k, n]) => <span key={k} className="mr-2">{k}: {n}</span>)}
          <button type="button" onClick={() => { setV(usarFichaDoClube(v, ficha!)); setConfirmou(false); }} className="block min-h-10 font-semibold text-bordo underline">Usar dados do clube nesta ficha</button>
        </div>)}
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-bordo" checked={confirmou} onChange={e => setConfirmou(e.target.checked)} /> Conferi as versões e quero salvar a ficha que está abaixo.</label>
      </div>}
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
      >
        {vinculos.map(({l, nome, perguntas}) => <ParteDaFicha key={l.id} nome={`Clube · ${nome}`} aberta>
          <label className="flex min-h-11 items-center gap-3 text-[14px] text-tinta">
            <input type="checkbox" checked={!!preferencias[l.id]} onChange={e => setPreferencias(p => ({ ...p, [l.id]: e.target.checked }))} className="size-5 accent-bordo" />
            Compartilhar minha resenha com o clube
          </label>
          <label className="flex min-h-11 items-center gap-3 text-[14px] text-tinta">
            <input type="checkbox" checked={!!detalhes[l.id]} onChange={e => setDetalhes(p => ({ ...p, [l.id]: e.target.checked }))} className="size-5 accent-bordo" />
            Compartilhar personagem e trecho favorito com o clube
          </label>
          <p className="mb-3 text-[12px] text-cinza">As notas e respostas às perguntas são compartilhadas com o clube. A versão exibida no clube tem até 4.000 caracteres de resenha e 400 do primeiro trecho; a ficha completa permanece na estante.</p>
          {[...new Set([...perguntas, ...(respostas[l.id] ?? []).map(r => r.pergunta)])].map(p => <label key={p} className="mb-3 block text-[14px] text-ameixa">
            {p}
            <textarea rows={2} maxLength={600} value={respostas[l.id]?.find(r => r.pergunta === p)?.resposta ?? ""} onChange={e => { const resposta = e.target.value; setRespostas(rs => ({ ...rs, [l.id]: [...(rs[l.id] ?? []).filter(r => r.pergunta !== p), { pergunta: p, resposta }] })); }} className={`${campoDaFicha} mt-1.5 resize-y`} />
          </label>)}
        </ParteDaFicha>)}
      </CamposDaFicha>
      {viraLido ? <p className="mt-4 text-center text-[12px] text-cinza">O livro fica na sua estante como lido.</p> : null}
      {erro ? (
        <p role="alert" className="mt-3 text-[13px] text-erro">
          {erro}
        </p>
      ) : null}
      <button type="button" disabled={ocupado || (conflitos.length > 0 && !confirmou) || (!temConteudo(v) && !v.favorito && !mexeu && !vinculos.some(x => x.ficha))} onClick={salvar} className={`${primaria} mt-4`}>
        {ocupado ? "Salvando…" : "Salvar ficha"}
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
  const [vinculos, setVinculos] = useState<VinculoFicha[]>();
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [leu, setLeu] = useState(false);
  const eu = useMeuId();
  const estado = useNuvem(s => s.estado);
  const [clubeLivro] = useState(() => typeof window !== "undefined" ? new URLSearchParams(location.search).get("clubeLivro") : null);
  useEffect(() => {
    if (estado === "carregando") return;
    let vivo = true;
    setVinculos(undefined);
    setFalhou(false);
    void vinculosDaFicha(livro).then(rs => { if (vivo) setVinculos(rs); }).catch(() => { if (vivo) setFalhou(true); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eu, livro.id, tentativa, estado === "carregando"]);
  const contexto = vinculos?.find(x => x.l.id === clubeLivro);
  const voltar = contexto ? `/clubes/${contexto.l.clube_id}/livro/${contexto.l.id}` : `/livro/${livro.id}`;
  const temFichaClube = vinculos?.some(x => x.ficha);
  const jaTemAlgo = !!(salvo?.nota || salvo?.sensacoes?.length || !semFichaNaEstante(salvo));
  const perguntar = !leu && !contexto && !temFichaClube && !jaTemAlgo && (!salvo || salvo.status === "quero" || (salvo.status ?? "lendo") === "lendo");
  return <>
    <Cabecalho livro={livro} voltar={voltar} />
    {falhou ? <div className="mt-7"><p role="alert" className="text-[14px] text-erro">Não foi possível consultar suas fichas do clube.</p><button onClick={() => setTentativa(t => t + 1)} className={`${secundaria} mt-3`}>Tentar novamente</button></div>
      : vinculos === undefined ? <p role="status" className="mt-7 text-[14px] text-cinza">Carregando sua ficha…</p>
      : perguntar ? <JaLeu livro={livro} salvo={salvo} aoDizerQueLeu={() => setLeu(true)} />
      : <Ficha livro={livro} salvo={salvo} vinculos={vinculos} contexto={contexto?.l.id} terminou={leu || !!temFichaClube || !!contexto} voltar={voltar} />}
  </>;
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
