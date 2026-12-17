"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { useHidratado } from "@/components/PerfilHidratacao";
import { CamposDaFicha, campoDaFicha, ParteDaFicha } from "@/components/ficha/CamposDaFicha";
import { apagarRascunho, doLivro, erroDeDatas, guardarRascunho, lerRascunho, paraLivro, temConteudo, type ValoresDaFicha } from "@/components/ficha/valores";
import { tirarDoCaminho } from "@/lib/navegacao";
import { livroLembrado } from "@/lib/catalogo";
import { pausarCelebracoes } from "@/lib/celebrar";
import { diaLocal } from "@/lib/datas";
import { infoDoLivro } from "@/lib/estantes";
import { livroNaEstante } from "@/lib/identidade-livro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";
import { semFichaNaEstante } from "@/lib/review-clube";
import { completarFicha, conflitosFicha, usarFichaDoClube, mostrarNoClube, sincronizarFicha, vinculosDaFicha, type VinculoFicha } from "@/lib/ficha-unificada";
import { type RespostaDaFicha } from "@/lib/clubes";
import { useNuvem } from "@/lib/nuvem";
import { tituloLimpo } from "@/lib/titulo-limpo";

const primaria = "flex min-h-12 w-full items-center justify-center rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50";
const secundaria = "flex min-h-12 w-full items-center justify-center rounded-pill border border-bordo/40 px-5 text-[15px] font-semibold text-bordo";

/** respostas às perguntas só existem no clube: se o envio falhar, esperam aqui neste aparelho */
const CHAVE_RESPOSTAS = (id: string) => `bookside-respostas-${id}`;
function respostasEmEspera(id: string): Record<string, RespostaDaFicha[]> {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_RESPOSTAS(id)) ?? "{}");
  } catch {
    return {};
  }
}
function guardarRespostas(id: string, r?: Record<string, RespostaDaFicha[]>) {
  try {
    if (r) localStorage.setItem(CHAVE_RESPOSTAS(id), JSON.stringify(r));
    else localStorage.removeItem(CHAVE_RESPOSTAS(id));
  } catch {
    /* sem storage */
  }
}

function Cabecalho({ livro, voltar }: { livro: LivroSalvo; voltar: string }) {
  return (
    <>
      <Link href={voltar} className="-ml-1 inline-flex min-h-11 items-center px-1 text-[13px] font-semibold text-bordo">
        ← Voltar
      </Link>
      <h1 className="mt-1 mb-5 text-[26px] font-semibold tracking-tight text-ameixa">ficha de <em className="font-revista font-medium text-bordo">leitura</em></h1>
      <div className="flex items-center gap-4">
        <CapaAuto livro={livro} className="h-[96px] w-16 flex-none rounded-[4px] shadow-sm" />
        <div className="min-w-0">
          <h2 className="text-[21px] font-semibold tracking-tight leading-tight break-words text-ameixa">{tituloLimpo(livro.titulo)}</h2>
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

function Ficha({ livro, salvo, vinculos, semClubes, contexto, terminou, voltar }: { livro: LivroSalvo; salvo?: LivroSalvo; vinculos: VinculoFicha[]; semClubes: boolean; contexto?: string; terminou: boolean; voltar: string }) {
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
  const [jaUnificada] = useState(() => !!salvo?.fichaUnificadaEm);
  const [semTexto] = useState(() => !!salvo?.resenhaApagadaEm);
  const [partida] = useState(() => completarFicha(semClube, vinculos, jaUnificada, semTexto));
  const [noClube, setNoClube] = useState<Record<string, boolean>>(() => Object.fromEntries(vinculos.map((x) => [x.l.id, mostrarNoClube(x, salvo?.fichaNoClube, contexto)])));
  const [naoChegou, setNaoChegou] = useState(false);
  const [reabrir, setReabrir] = useState(false);
  const [preferencias, setPreferencias] = useState<Record<string, boolean>>(() => Object.fromEntries(vinculos.map(({ l, ficha }) => [l.id, salvo?.fichaClubes?.[l.id] ?? (ficha ? !!ficha.texto : l.id === contexto)])));
  const [detalhes, setDetalhes] = useState<Record<string, boolean>>(() => Object.fromEntries(vinculos.map(({ l, ficha }) => [l.id, salvo?.fichaClubesDetalhes?.[l.id] ?? (ficha ? !!(ficha.citacao || ficha.personagem) : l.id === contexto)])));
  const [respostas, setRespostas] = useState<Record<string, RespostaDaFicha[]>>(() => ({ ...Object.fromEntries(vinculos.map(({ l, ficha }) => [l.id, ficha?.respostas ?? []])), ...respostasEmEspera(livro.id) }));
  const [confirmou, setConfirmou] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const eu = useMeuId();
  const [rascunho] = useState(() => {
    const local = lerRascunho(livro.id, partida);
    return local ? completarFicha(local, vinculos, jaUnificada, semTexto) : null;
  });
  const [conflitos] = useState(() => vinculos.filter(({ ficha }) => ficha && conflitosFicha(rascunho ?? partida, ficha)));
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
    if (problema || ocupado) return;
    if (conflitos.length && !confirmou && !window.confirm("Existem avaliações anteriores diferentes. Deseja salvar a ficha atual na estante e nos clubes, conforme suas opções de compartilhamento?")) return;
    const saem = vinculos.filter(({ l, ficha }) => ficha && !noClube[l.id]);
    if (saem.length && !window.confirm(`Tirar sua ficha de ${saem.map((x) => x.nome).join(", ")}? As respostas às perguntas do clube serão apagadas. A ficha continua na sua estante.`)) return;
    if (useNuvem.getState().usuario?.id !== eu && (eu || useNuvem.getState().usuario)) { setErro("Sua conta mudou. Abra a ficha novamente."); return; }
    setOcupado(true);
    setNaoChegou(false);
    salvando.current = true;

    // 1. a ficha pessoal é a principal: salva primeiro, sempre
    const antes = livroNaEstante(usePerfil.getState().livros, livro);
    const base = antes ?? { id: livro.id, titulo: livro.titulo, autor: livro.autor, capa: livro.capa };
    const agora = new Date().toISOString();
    const temClube = semClubes || vinculos.length > 0;
    pausarCelebracoes(true); // a comemoração convida a avaliar, e a pessoa acabou de fazer isso
    try {
      editarLivro(base, {
        ...paraLivro(v, antes, daEstante),
        // sem ter lido as fichas do clube, ainda não dá para dizer que as duas viraram uma
        ...(semClubes ? {} : { fichaUnificadaEm: agora }),
        fichaClubes: { ...antes?.fichaClubes, ...preferencias },
        fichaClubesDetalhes: { ...antes?.fichaClubesDetalhes, ...detalhes },
        fichaNoClube: { ...antes?.fichaNoClube, ...noClube },
        fichaClubesPendente: temClube || undefined,
        ...(v.texto.trim() ? { resenhaApagadaEm: undefined } : daEstante.texto ? { resenhaApagadaEm: agora } : {}),
        ...(viraLido ? { status: "lido" as const, paginas: antes?.paginas ?? livro.paginas } : {}),
        ...(temConteudo(v) || antes?.fichaEm ? { fichaEm: antes?.fichaEm ?? agora, fichaEditadaEm: agora } : {}),
      });
    } finally {
      setTimeout(() => pausarCelebracoes(false), 50);
    }
    const id = base.id;
    const atuais = usePerfil.getState().favoritos;
    if (atuais.includes(id) && (!v.favorito ? daEstante.favorito : noPerfil === false)) atualizar({ favoritos: atuais.filter((x) => x !== id) });
    else if (v.favorito && noPerfil && atuais.length < 6 && !atuais.includes(id)) atualizar({ favoritos: [...atuais, id] });

    // 2. depois o clube recebe a cópia; se falhar, nada do que é seu se perde
    try {
      // revalida os vínculos antes de gravar
      const novos = await vinculosDaFicha(livro);
      if (novos.some(({ l }) => !vinculos.some(x => x.l.id === l.id)) || vinculos.some(({ l }) => !novos.some(x => x.l.id === l.id))) { setReabrir(true); throw new Error("Vínculos alterados"); }
      await sincronizarFicha(v, novos, noClube, preferencias, detalhes, respostas, eu);
    } catch {
      salvando.current = false;
      apagarRascunho(livro.id); // a ficha já está salva na estante
      guardarRespostas(livro.id, respostas);
      setOcupado(false);
      setNaoChegou(true);
      return;
    }
    if (temClube) editarLivro(livroNaEstante(usePerfil.getState().livros, livro) ?? base, { fichaClubesPendente: undefined });
    apagarRascunho(livro.id);
    guardarRespostas(livro.id);
    // o formulário já salvo sai do caminho, para o voltar não reabrir a ficha
    tirarDoCaminho(window.location.pathname + window.location.search);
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
      {semClubes ? <p role="status" className="mb-5 rounded-xl border border-linha px-3 py-2.5 text-[13px] text-cinza">Não conseguimos falar com seus clubes agora. Você pode avaliar normalmente: a ficha fica na sua estante e você envia depois.</p>
        : salvo?.fichaClubesPendente && vinculos.length > 0 && !naoChegou ? <p role="status" className="mb-5 rounded-xl border border-linha px-3 py-2.5 text-[13px] text-cinza">Esta ficha ainda não chegou ao clube. Salve de novo para enviar.</p> : null}
      {conflitos.length > 0 && <div className="mb-5 space-y-3 rounded-xl border border-linha p-3 text-[13px]">
        <p className="font-semibold text-ameixa">Encontramos avaliações antigas diferentes</p>
        <p>Confira as versões antes de salvar. Você pode incorporar o conteúdo do clube e editar a ficha livremente.</p>
        {conflitos.map(({ l, nome, ficha }) => <div className="space-y-1 border-t border-linha pt-2" key={l.id}>
          <p className="font-semibold">{nome} — {ficha?.nota ?? "sem nota"} ★</p>
          {ficha?.texto && <p className="whitespace-pre-wrap">{ficha.texto}</p>}
          {ficha?.personagem && <p>Personagem: {ficha.personagem}</p>}
          {Object.entries(ficha?.notas ?? {}).map(([k, n]) => <span key={k} className="mr-2">{k}: {n}</span>)}
          <button type="button" onClick={() => { setV(usarFichaDoClube(v, ficha!)); setConfirmou(conflitos.length === 1); }} className="block min-h-10 font-semibold text-bordo underline">Usar dados do clube nesta ficha</button>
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
        {vinculos.length > 0 ? <p className="mb-2 text-[13px] font-semibold text-cinza">Onde minha ficha aparece</p> : null}
        {vinculos.map(({l, nome, perguntas}) => <ParteDaFicha key={l.id} nome={`Clube · ${nome}`} aberta>
          <label className="flex min-h-11 items-center justify-between gap-3 text-[14px] font-semibold text-ameixa">
            Mostrar minha ficha no clube
            <input type="checkbox" role="switch" checked={!!noClube[l.id]} onChange={e => setNoClube(p => ({ ...p, [l.id]: e.target.checked }))} className="relative h-6 w-11 flex-none cursor-pointer appearance-none rounded-full bg-linha transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-creme before:shadow before:transition-transform checked:bg-bordo checked:before:translate-x-5" />
          </label>
          {noClube[l.id] ? <>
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
          </> : <p className="mb-1 text-[12px] text-cinza">{vinculos.find(x => x.l.id === l.id)?.ficha ? "Ao salvar, sua ficha sai do clube." : "O clube não vê esta ficha."}</p>}
        </ParteDaFicha>)}
      </CamposDaFicha>
      {viraLido ? <p className="mt-4 text-center text-[12px] text-cinza">O livro fica na sua estante como lido.</p> : null}
      {erro ? (
        <p role="alert" className="mt-3 text-[13px] text-erro">
          {erro}
        </p>
      ) : null}
      {naoChegou ? (
        <div role="alert" className="mt-3 rounded-xl border border-linha px-3 py-2.5 text-[13px] text-ameixa">
          <p>Salvo na sua estante, mas não chegou ao clube.</p>
          <button type="button" onClick={() => router.push(`/livro/${salvo?.id ?? livro.id}`)} className="min-h-10 font-semibold text-bordo underline">Enviar depois</button>
        </div>
      ) : null}
      <button type="button" disabled={ocupado || (!temConteudo(v) && !v.favorito && !mexeu && !salvo?.fichaClubesPendente && !vinculos.some(x => x.ficha))} onClick={reabrir ? () => window.location.reload() : salvar} className={`${primaria} mt-4`}>
        {ocupado ? "Salvando…" : reabrir ? "Reabrir a ficha para enviar" : naoChegou ? "Tentar de novo" : "Salvar ficha"}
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
  }, [eu, livro.id, estado === "carregando"]);
  const contexto = vinculos?.find(x => x.l.id === clubeLivro);
  const voltar = contexto ? `/clubes/${contexto.l.clube_id}/livro/${contexto.l.id}` : `/livro/${livro.id}`;
  const temFichaClube = vinculos?.some(x => x.ficha);
  const jaTemAlgo = !!(salvo?.nota || salvo?.sensacoes?.length || !semFichaNaEstante(salvo));
  const precisaConfirmar = !salvo || salvo.status === "quero" || (salvo.status ?? "lendo") === "lendo";
  const perguntar = !leu && precisaConfirmar && (!!contexto || !!temFichaClube || !jaTemAlgo);
  return <>
    <Cabecalho livro={livro} voltar={voltar} />
    {vinculos === undefined && !falhou ? <Carregamento texto="abrindo sua ficha…" className="mt-7" />
      : perguntar ? <JaLeu livro={livro} salvo={salvo} aoDizerQueLeu={() => setLeu(true)} />
      : <Ficha livro={livro} salvo={salvo} vinculos={vinculos ?? []} semClubes={falhou} contexto={contexto?.l.id} terminou={leu} voltar={voltar} />}
  </>;
}

export default function AvaliarPage() {
  const { id } = useParams<{ id: string }>();
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  if (!hidratado) return <AppShell aba="estantes"><Carregamento painel texto="abrindo sua ficha…"/></AppShell>;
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
