"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { useHidratado } from "@/components/PerfilHidratacao";
import { botaoClaroDaFicha, botaoDaFicha, campoDaFicha, MolduraDaFicha, PassosDaFicha, VoltarDaFicha, type Passo } from "@/components/ficha/Passos";
import { apagarRascunho, doLivro, erroDeDatas, guardarRascunho, lerRascunho, paraLivro, temConteudo, type ValoresDaFicha } from "@/components/ficha/valores";
import { CRITERIOS } from "@/lib/marginalia";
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

/** O livro não está entre os lidos: antes de avaliar, pergunta em que pé está a leitura. */
function JaLeu({ livro, salvo, voltar, aoDizerQueLeu }: { livro: LivroSalvo; salvo?: LivroSalvo; voltar: string; aoDizerQueLeu: () => void }) {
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
    <MolduraDaFicha livro={livro} topo={<VoltarDaFicha href={voltar} />} rodape={
      <div className="space-y-3">
        <button type="button" onClick={aoDizerQueLeu} className={botaoDaFicha}>{lendo ? "terminei, quero avaliar" : "já li, quero avaliar"}</button>
        <button type="button" onClick={() => guardar("lendo")} className={botaoClaroDaFicha}>{lendo ? "ainda estou lendo" : "estou lendo"}</button>
        {lendo ? null : <button type="button" onClick={() => guardar("quero")} className={botaoClaroDaFicha}>ainda não, quero ler</button>}
      </div>
    }>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <CapaAuto livro={livro} className="w-[142px] rounded-[6px] shadow-[0_22px_36px_-16px_rgba(20,5,10,.55)] [@media(max-height:700px)]:w-[104px]" />
        <p className="mt-5 text-[17px] leading-snug font-semibold">{tituloLimpo(livro.titulo)}</p>
        <p className="mt-0.5 text-[13px] text-cinza">{livro.autor}</p>
        <h1 className="mt-8 text-[27px] leading-tight font-semibold tracking-[-.03em]">{lendo ? "você já" : "você já leu"} <em className="font-accent font-normal">{lendo ? "terminou?" : "este livro?"}</em></h1>
        <p className="mt-2 text-[15px] text-cinza">{lendo ? "ele está na sua estante como lendo." : salvo ? "ele está na sua estante como quero ler." : "ele ainda não está na sua estante."}</p>
      </div>
    </MolduraDaFicha>
  );
}

function Ficha({ livro, salvo, vinculos, semClubes, contexto, terminou, voltar }: { livro: LivroSalvo; salvo?: LivroSalvo; vinculos: VinculoFicha[]; semClubes: boolean; contexto?: string; terminou: boolean; voltar: string }) {
  const router = useRouter();
  const editarLivro = usePerfil((s) => s.editarLivro);
  const favoritos = usePerfil((s) => s.favoritos);
  // pausado, abandonado e releitura em andamento continuam assim; o resto entra como lido
  const viraLido = !salvo || salvo.status === "quero" || salvo.status === "tenho" || ((salvo.status ?? "lendo") === "lendo" && terminou);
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
  const [passo, setPasso] = useState<Passo>("nota");
  const [erro, setErro] = useState<string | null>(null);
  const salvando = useRef(false);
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
  }

  async function salvar() {
    const problema = erroDeDatas(v);
    setErro(problema);
    if (problema) setPasso("detalhes"); // é lá que ficam as datas
    if (problema || ocupado) return;
    if (conflitos.length && !confirmou && !(await confirmar("existem avaliações anteriores diferentes. salvar esta ficha na estante e nos clubes, conforme o que você escolheu compartilhar?", { sim: "salvar ficha" }))) return;
    const saem = vinculos.filter(({ l, ficha }) => ficha && !noClube[l.id]);
    if (saem.length && !(await confirmar(`tirar sua ficha de ${saem.map((x) => x.nome).join(", ")}? as respostas às perguntas do clube serão apagadas. a ficha continua na sua estante.`, { sim: "tirar do clube", perigo: true }))) return;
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
    router.push(contexto ? voltar : `/livro/${base.id}`);
  }

  const aviso = "rounded-[20px] bg-(--bloco) px-4 py-3 text-[13px]";
  const interruptor = "relative h-6 w-11 flex-none cursor-pointer appearance-none rounded-full bg-linha transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-creme before:shadow before:transition-transform checked:bg-bordo checked:before:translate-x-5";
  const avisos = origem || semClubes || conflitos.length || (salvo?.fichaClubesPendente && vinculos.length > 0 && !naoChegou) ? <>
    {origem ? <p className={`${aviso} flex items-center justify-between gap-3`}><span>você tinha começado esta ficha.</span><button type="button" onClick={recomecar} className="min-h-9 flex-none font-semibold text-bordo">descartar</button></p> : null}
    {semClubes ? <p role="status" className={aviso}>não conseguimos falar com seus clubes agora. a ficha fica na sua estante e você envia depois.</p>
      : salvo?.fichaClubesPendente && vinculos.length > 0 && !naoChegou ? <p role="status" className={aviso}>esta ficha ainda não chegou ao clube. salve de novo para enviar.</p> : null}
    {conflitos.length ? <div className={`${aviso} space-y-2`}>
      <p className="font-semibold">a ficha do clube está diferente desta</p>
      {conflitos.map(({ l, nome, ficha }) => <div className="space-y-1 border-t border-linha pt-2" key={l.id}>
        <p className="font-semibold">{nome}: {ficha?.nota ? `${ficha.nota.toLocaleString("pt-BR")} ★` : "sem nota"}</p>
        {ficha?.texto ? <p className="whitespace-pre-wrap">{ficha.texto}</p> : null}
        {ficha?.personagem ? <p>personagem: {ficha.personagem}</p> : null}
        <p>{Object.entries(ficha?.notas ?? {}).map(([k, n]) => `${CRITERIOS.find((c) => c.id === k)?.nome ?? k}: ${n}`).join(" · ")}</p>
        <button type="button" onClick={() => { setV(usarFichaDoClube(v, ficha!)); setConfirmou(conflitos.length === 1); }} className="min-h-11 font-semibold text-bordo">usar a do clube</button>
      </div>)}
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-bordo" checked={confirmou} onChange={(e) => setConfirmou(e.target.checked)} /> conferi e quero salvar a que está aqui</label>
    </div> : null}
  </> : undefined;
  const clube = vinculos.length ? <>
    {vinculos.map(({ l, nome, perguntas, ficha }) => <div key={l.id} className="rounded-[26px] bg-(--bloco) px-5 py-3">
      <label className="flex min-h-12 items-center justify-between gap-3 text-[15px] font-semibold">
        mostrar em {nome}
        <input type="checkbox" role="switch" checked={!!noClube[l.id]} onChange={(e) => setNoClube((p) => ({ ...p, [l.id]: e.target.checked }))} className={interruptor} />
      </label>
      {noClube[l.id] ? <>
        <label className="flex min-h-12 items-center justify-between gap-3 text-[15px]">
          com a minha resenha
          <input type="checkbox" role="switch" checked={!!preferencias[l.id]} onChange={(e) => setPreferencias((p) => ({ ...p, [l.id]: e.target.checked }))} className={interruptor} />
        </label>
        <label className="flex min-h-12 items-center justify-between gap-3 text-[15px]">
          com personagem e trecho
          <input type="checkbox" role="switch" checked={!!detalhes[l.id]} onChange={(e) => setDetalhes((p) => ({ ...p, [l.id]: e.target.checked }))} className={interruptor} />
        </label>
        {[...new Set([...perguntas, ...(respostas[l.id] ?? []).map((r) => r.pergunta)])].map((p) => <label key={p} className="mt-3 block text-[15px] font-semibold">
          {p}
          <textarea rows={2} maxLength={600} value={respostas[l.id]?.find((r) => r.pergunta === p)?.resposta ?? ""} onChange={(e) => { const resposta = e.target.value; setRespostas((rs) => ({ ...rs, [l.id]: [...(rs[l.id] ?? []).filter((r) => r.pergunta !== p), { pergunta: p, resposta }] })); }} className={`${campoDaFicha} mt-2 resize-none font-normal`} />
        </label>)}
        <p className="my-3 text-[12px] text-cinza">as notas e as respostas aparecem para o clube, com até 4.000 letras da resenha e 400 do primeiro trecho. a ficha completa fica na sua estante.</p>
      </> : <p className="mb-2 text-[12px] text-cinza">{ficha ? "ao salvar, sua ficha sai do clube." : "o clube não vê esta ficha."}</p>}
    </div>)}
  </> : undefined;
  const alerta = erro ? <p role="alert" className="mb-3 text-center text-[14px] font-semibold text-erro">{erro}</p>
    : naoChegou ? <div role="alert" className={`${aviso} mb-3 flex items-center justify-between gap-3`}><span>salva na sua estante, mas não chegou ao clube.</span><button type="button" onClick={() => router.push(`/livro/${salvo?.id ?? livro.id}`)} className="min-h-11 flex-none font-semibold text-bordo">enviar depois</button></div> : undefined;

  return (
    <PassosDaFicha
      livro={salvo ?? livro} v={v} onMudar={(novo) => { setErro(null); setV(novo); }} passo={passo} irPara={setPasso} voltar={voltar}
      datas={parou ? "parei" : "terminei"} anotacoes={(salvo?.trechos ?? []).filter((t) => !t.naFicha)}
      avisos={avisos} clube={clube} alerta={alerta} ocupado={ocupado}
      podeSalvar={temConteudo(v) || v.favorito || mexeu || !!salvo?.fichaClubesPendente || vinculos.some((x) => x.ficha)}
      rotuloSalvar={ocupado ? "salvando…" : reabrir ? "reabrir a ficha para enviar" : naoChegou ? "tentar de novo" : "salvar ficha"}
      aoSalvar={reabrir ? () => window.location.reload() : () => void salvar()}
      nota={<p className="mt-3 text-center text-[12px] text-cinza">{viraLido ? "o livro fica na estante como lido. " : ""}a ficha aparece no seu perfil e na página do livro. <Link href="/configuracoes/privacidade#publicacoes" className="underline underline-offset-2">privacidade</Link></p>}
    />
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
  const precisaConfirmar = !salvo || salvo.status === "quero" || salvo.status === "tenho" || (salvo.status ?? "lendo") === "lendo";
  const perguntar = !leu && precisaConfirmar && (!!contexto || !!temFichaClube || !jaTemAlgo);
  if (vinculos === undefined && !falhou) return <MolduraDaFicha livro={salvo ?? livro} topo={<VoltarDaFicha href={voltar} />}><Carregamento texto="abrindo sua ficha…" className="my-auto" /></MolduraDaFicha>;
  return perguntar ? <JaLeu livro={livro} salvo={salvo} voltar={voltar} aoDizerQueLeu={() => setLeu(true)} />
      : <Ficha livro={livro} salvo={salvo} vinculos={vinculos ?? []} semClubes={falhou} contexto={contexto?.l.id} terminou={leu} voltar={voltar} />;
}

export default function AvaliarPage() {
  const { id } = useParams<{ id: string }>();
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  if (!hidratado) return <AppShell aba="estantes"><Carregamento painel texto="abrindo sua ficha…" forma="ficha"/></AppShell>;
  const livro = infoDoLivro(id, livros, livroLembrado(id));
  if (!livro) notFound();
  return (
    <AppShell aba="estantes">
      <Avaliar key={id} livro={livro} />
    </AppShell>
  );
}
