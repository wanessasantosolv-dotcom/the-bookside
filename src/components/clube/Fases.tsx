"use client";

import { Folhinha } from "@/components/clube/Folhinha";
import { PerguntaTermino, dadosDoTermino, type Termino } from "@/components/PerguntaTermino";
import { paginaNaEdicao } from "@/lib/jornada-leitura";
import { Pista } from "./Pista";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PainelContextual } from "@/components/PainelContextual";
import { CapaAuto } from "@/components/CapaAuto";
import { TrocarCapa } from "@/components/TrocarCapa";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { Roleta, DURACAO_SORTEIO, type SorteioCompartilhado } from "@/components/clube/Roleta";
import { RevelacaoDoLivro } from "./RevelacaoDoLivro";
import { ResultadoDoSorteio } from "@/components/clube/ResultadoDoSorteio";
import { erroAoSugerir, LimiteDeSugestoes, MudarSugestao } from "@/components/clube/MudarSugestao";
import { AbrirLivro } from "@/components/clube/AbrirLivro";
import { MolduraDaEscolha, TituloDaEscolha } from "@/components/clube/MolduraDaEscolha";
import { FaseVotacao, MolduraCor } from "@/components/clube/Votacao";
import { metasCom, filaDoRodizio, useClube, nomeCurto } from "@/components/clube/Contexto";
import { Avatares } from "@/components/clube/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import {
  trocarCapaNoClube,
  apagarLivroDoClube,
  comecarLeitura,
  desmarcarEncontro,
  editarClube,
  encerrarLeitura,
  fimDaLeitura,
  voltarParaSugestoes,
  responderInicio,
  sincronizarMinhaEstante,
  fichasDe,
  livroPessoalDoClube,
  marcarEncontro,
  mudarEncontro,
  marcarMarca,
  marcarProgresso,
  minhasSugestoesNoMes,
  mudarPrazo,
  presencasDe,
  responderPresenca,
  sugerir,
  votar,
  type Encontro,
  type Ficha,
  type RespostaPresenca,
  type LivroDoClube,
} from "@/lib/clubes";
import { FichaDoClube } from "@/components/clube/FichaDoClube";
import { usePerfil, type StatusLivro } from "@/lib/perfil-store";
import { publicarAtividade, useConsulta } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

// ───────── peças pequenas ─────────

const botao = "inline-flex min-h-12 w-full items-center justify-center rounded-pill bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-50";
const botaoLeve = "inline-flex min-h-11 items-center justify-center rounded-pill border border-bordo/40 px-5 text-[15px] font-semibold text-bordo disabled:opacity-50";
const link = "min-h-11 text-[13px] font-semibold text-bordo underline-offset-4 hover:underline disabled:opacity-50";
const rotulo = "text-[12px] font-semibold text-cinza";

export const dia = (iso: string, extra: Intl.DateTimeFormatOptions = {}) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", ...extra }).replace(".", "");
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
export const daquiA = (dias: number) => {
  const d = new Date(Date.now() + dias * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const faltam = (iso: string) => {
  const hoje = new Date();
  return Math.round((Date.parse(`${iso.slice(0, 10)}T12:00:00`) - new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12).getTime()) / 86400000);
};

function Cartao({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-linha bg-creme-quente p-5 ${className}`}>{children}</section>;
}

/** o sorteio anda em etapas coloridas; quando quem modera escolhe, é um cartão claro */
function CascaDaFase({ sorteio, etapa, children }: { sorteio: boolean; etapa: number; children: React.ReactNode }) {
  if (!sorteio) return <Cartao className="!rounded-[30px] !border-0">{children}</Cartao>;
  return <MolduraDaEscolha cor="azul" etapas={["sugerir", "sortear", "resultado"]} atual={etapa}>{children}</MolduraDaEscolha>;
}

function LivroGrande({ l, sobre }: { l: LivroDoClube; sobre?: string }) {
  return (
    <div className="flex items-center gap-4">
      <CapaAuto livro={l.livro} className="h-[108px] w-[72px] flex-none rounded-[4px] shadow-sm" />
      <div className="min-w-0">
        {sobre ? <p className={rotulo}>{sobre}</p> : null}
        <h2 className="mt-1 font-revista text-[22px] leading-tight text-ameixa">{tituloLimpo(l.livro.titulo)}</h2>
        <p className="mt-1 text-[13px] text-cinza">{l.livro.autor}</p>
      </div>
    </div>
  );
}

/** Destaque da escolha, também visível para quem acompanha o sorteio: o mesmo desenho do resultado da votação. */
export function LivroEscolhido({ livro, inicio, prazo, legenda = "o livro do clube é", selo }: { livro: LivroDoClube["livro"]; inicio?: string; prazo?: string; legenda?: string; selo?: string }) {
  return <div className="py-2"><RevelacaoDoLivro livro={livro} legenda={legenda} selo={selo ?? (inicio && prazo ? `${dia(inicio)} — ${dia(prazo)}` : null)} /></div>;
}
export function DatasDaLeitura({ inicio, prazo, aoInicio, aoPrazo }: { inicio: string; prazo: string; aoInicio: (v: string) => void; aoPrazo: (v: string) => void }) {
  const classe = "mt-1 h-12 w-full min-w-0 rounded-xl border border-linha bg-papel px-3 text-[15px] text-tinta";
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
    <label className="min-w-0"><span className={rotulo}>data de início</span><input type="date" required value={inicio} min={daquiA(0)} onChange={e => aoInicio(e.target.value)} className={classe} /></label>
    <label className="min-w-0"><span className={rotulo}>data de término</span><input type="date" required value={prazo} min={inicio || daquiA(0)} onChange={e => aoPrazo(e.target.value)} className={classe} /></label>
  </div>;
}

/** Até quando ler: uma data, ou sem data para terminar (vazio). */
function AteQuando({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  return (
    <div>
      <label className="block">
        <span className={rotulo}>Ler até</span>
        <input
          type="date"
          value={valor}
          min={daquiA(0)}
          disabled={!valor}
          onChange={(e) => e.target.value && aoMudar(e.target.value)}
          className="mt-1 block w-full min-w-0 rounded-xl border border-campo bg-creme-quente px-3 py-3 text-[16px] outline-none focus:border-bordo disabled:opacity-50"
        />
      </label>
      <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-tinta">
        <input type="checkbox" checked={!valor} onChange={(e) => aoMudar(e.target.checked ? "" : daquiA(30))} className="size-5 accent-bordo" />
        Sem data para terminar
      </label>
    </div>
  );
}

/** Quem organiza muda o prazo com a leitura em andamento. */
function MudarPrazo({ l, aoFechar }: { l: LivroDoClube; aoFechar: () => void }) {
  const { recarregar } = useClube();
  const atual = l.prazo?.slice(0, 10) ?? "";
  const [prazo, setPrazo] = useState(atual && atual < daquiA(0) ? daquiA(14) : atual);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  return (
    <div className="mt-4 rounded-2xl border border-linha bg-creme p-4">
      <AteQuando valor={prazo} aoMudar={setPrazo} />
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            setErro(false);
            try {
              await mudarPrazo(l.id, prazo || null);
              recarregar();
              aoFechar();
            } catch {
              setErro(true);
              setOcupado(false);
            }
          }}
          className="min-h-12 flex-1 rounded-pill bg-bordo px-4 text-[15px] font-semibold text-creme disabled:opacity-50"
        >
          {ocupado ? "Salvando…" : prazo ? `Ler até ${dia(prazo)}` : "Deixar sem data"}
        </button>
        <button type="button" onClick={aoFechar} className={botaoLeve}>
          Cancelar
        </button>
      </div>
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

// ───────── rodízio: a ordem de quem escolhe ─────────

/**
 * A ordem do rodízio, com o livro que cada pessoa já escolheu. Quem organiza
 * muda a ordem com as setas; serve na fase de escolher e ao lado da leitura,
 * para o clube saber os próximos livros.
 */
export function OrdemDoRodizio({ titulo, compacto }: { titulo?: string; compacto?: boolean }) {
  const { clube, rodizio, eu, organizo, recarregar, lendo } = useClube();
  const [ordem, setOrdem] = useState<string[] | null>(null);
  const [erro, setErro] = useState(false);
  // a mesma sequência da fila: começa em quem está lendo agora. quem escolheu a última leitura
  // marca o ponto da volta e não sai do lugar; as outras pessoas mudam entre si
  const ids = ordem ?? filaDoRodizio(rodizio).map((m) => m.usuario_id);
  const preso = (i: number) => i < 0 || i >= ids.length || ids[i] === rodizio.ultimo?.usuario_id;
  const pessoa = (id: string) => rodizio.ordem.find((m) => m.usuario_id === id);

  async function mover(i: number, para: number) {
    if (preso(i) || preso(para)) return;
    const nova = [...ids];
    [nova[i], nova[para]] = [nova[para], nova[i]];
    setOrdem(nova);
    setErro(false);
    try {
      await editarClube(clube.id, { metas: metasCom(clube, "rodizio", nova) });
      recarregar();
    } catch {
      setOrdem(null);
      setErro(true);
    }
  }

  if (!ids.length) return null;
  return (
    <div>
      {titulo ? <p className={compacto ? tituloLateral : rotulo}>{compacto ? titulo.toLowerCase() : titulo}</p> : null}
      <ol className={`divide-y divide-linha ${compacto ? "mt-1" : "mt-2"}`}>
        {ids.map((id, i) => {
          const m = pessoa(id);
          if (!m) return null;
          // quem escolheu o livro de agora aparece com ele, e não com a sugestão que deixou para depois
          const escolheuAtual = rodizio.lendo?.usuario_id === id;
          const proximo = rodizio.escolhas.get(id);
          const livro = escolheuAtual ? lendo ?? undefined : proximo;
          const marca = escolheuAtual ? "lendo agora" : rodizio.vez?.usuario_id === id ? (rodizio.lendo ? "escolhe depois" : "é a vez") : null;
          return (
            <li key={id} className={`flex items-center ${compacto ? "gap-2 py-2" : "gap-3 py-3"}`}>
              <span className={`grid flex-none ${compacto ? "size-5 !text-[11px]" : "size-6"} place-items-center rounded-full text-[12px] font-semibold ${marca ? "bg-bordo text-creme" : "border border-linha text-cinza"}`}>{i + 1}</span>
              {compacto ? null : <Avatar pessoa={m.pessoa} tamanho={32} />}
              <div className="min-w-0 flex-1">
                <p className={`truncate font-semibold text-tinta ${compacto ? "text-[13px]" : "text-[15px]"}`}>
                  {id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario}
                  {marca ? <span className={`text-[12px] font-semibold text-bordo ${compacto ? "ml-2 !text-[11px]" : "ml-2"}`}>{marca}</span> : null}
                </p>
                <p className="truncate text-[12px] text-cinza">{livro ? livro.livro.titulo : "ainda não escolheu"}</p>
                {escolheuAtual && proximo && !compacto ? <p className="truncate text-[12px] text-cinza">na próxima vez: {tituloLimpo(proximo.livro.titulo)}</p> : null}
              </div>
              {livro && !compacto ? <CapaAuto livro={livro.livro} className="h-12 w-8 flex-none rounded-[4px]" /> : null}
              {organizo && ids.length > 2 && !preso(i) ? (
                <span className="flex flex-none flex-col">
                  <button type="button" aria-label={`Subir ${nomeCurto(m.pessoa.nome)}`} disabled={preso(i - 1)} onClick={() => mover(i, i - 1)} className={`grid place-items-center text-bordo disabled:opacity-25 ${compacto ? "h-[17px] w-7" : "h-6 w-9"}`}>
                    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15 6-6 6 6" /></svg>
                  </button>
                  <button type="button" aria-label={`Descer ${nomeCurto(m.pessoa.nome)}`} disabled={preso(i + 1)} onClick={() => mover(i, i + 1)} className={`grid place-items-center text-bordo disabled:opacity-25 ${compacto ? "h-[17px] w-7" : "h-6 w-9"}`}>
                    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
      {erro ? <p role="alert" className="mt-1 text-[13px] text-erro">Só quem modera o clube muda a ordem.</p> : null}
    </div>
  );
}

// ───────── 1 · escolher ─────────

/** na votação o clube passa por três telas: sugerir, votar e o resultado */
export function FaseEscolher({ abrirSugestao = false }: { abrirSugestao?: boolean } = {}) {
  const { jeito } = useClube();
  return jeito === "votacao" ? <FaseVotacao abrirSugestao={abrirSugestao} /> : <FaseEscolherOutros abrirSugestao={abrirSugestao} />;
}

function FaseEscolherOutros({ abrirSugestao = false }: { abrirSugestao?: boolean } = {}) {
  const { clube, sugeridos, lidos, membros, jeito, organizo, eu, recarregar, votacao, rodizio } = useClube();
  const [buscando, setBuscando] = useState<"sugerir" | null>(abrirSugestao ? "sugerir" : null);
  const [ate, setAte] = useState(daquiA(3));
  const hojeIso = daquiA(0);
  // na votação: primeiro sugestões, depois votação aberta (com data para acabar, se quiser)
  const etapa: "sugestoes" | "aberta" | "encerrada" | null =
    jeito !== "votacao" ? null : !votacao.aberta ? "sugestoes" : votacao.ate && votacao.ate < hojeIso ? "encerrada" : "aberta";
  const maisVotos = Math.max(0, ...sugeridos.map((l) => l.votos.length));
  const empatados = etapa && maisVotos > 0 ? sugeridos.filter((l) => l.votos.length === maisVotos) : [];
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const sorteioSalvo = (clube.metas as { sorteioAtual?: SorteioCompartilhado } | null)?.sorteioAtual ?? null;
  const [prazo, setPrazo] = useState(daquiA(30));
  const [inicio, setInicio] = useState(daquiA(0));
  const datasValidas = !!inicio && !!prazo && inicio >= hojeIso && prazo >= inicio;
  const mudarInicio = (v: string) => { setInicio(v); if (v > prazo) setPrazo(v); };
  const datas = <DatasDaLeitura inicio={inicio} prazo={prazo} aoInicio={mudarInicio} aoPrazo={setPrazo} />;
  const [agora, setAgora] = useState(() => Date.now());
  const sorteio = sorteioSalvo && Array.isArray(sorteioSalvo.ids) && sugeridos.some(l => l.id === sorteioSalvo.escolhido) && sorteioSalvo.ids.every(id => sugeridos.some(l => l.id === id)) ? sorteioSalvo : null;
  const sorteado = !!sorteio && agora >= sorteio.inicio + DURACAO_SORTEIO;
  useEffect(() => { setAgora(Date.now()); if (!sorteio) return; const timer = setTimeout(() => setAgora(Date.now()), Math.max(0, sorteio.inicio + DURACAO_SORTEIO - Date.now()) + 50); return () => clearTimeout(timer); }, [sorteio?.inicio]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const feitas = useConsulta(() => minhasSugestoesNoMes(clube.id), [clube.id, sugeridos.length]);
  const restam = clube.limite_sugestoes && feitas.dados !== undefined ? Math.max(0, clube.limite_sugestoes - feitas.dados) : null;
  const verificandoLimite = !!clube.limite_sugestoes && feitas.carregando;
  const nome = (id: string | null) => nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "alguém";
  // Uma sugestão por si só não é uma escolha. Só a seleção explícita ou o sorteio concluído libera a confirmação.
  const idAlvo = jeito === "sorteio"
    ? (sorteado && sorteio ? sorteio.escolhido : !sorteio && sugeridos.length === 1 ? escolhido : null)
    : escolhido;
  const alvo = sugeridos.find(l => l.id === idAlvo) ?? null;
  useEffect(() => {
    if (jeito === "sorteio" && sugeridos.length !== 1) setEscolhido(null);
  }, [jeito, sugeridos.length]);
  const chaveResultado = jeito === "sorteio" && sorteado && sorteio && alvo ? `bookside-sorteio-visto:${eu ?? "visitante"}:${clube.id}:${sorteio.inicio}` : null;
  const [resultadoAberto, setResultadoAberto] = useState(false);
  useEffect(() => {
    if (!chaveResultado) { setResultadoAberto(false); return; }
    if (buscando) return;
    try { if (sessionStorage.getItem(chaveResultado)) return; } catch { /* sem armazenamento */ }
    setResultadoAberto(true);
  }, [chaveResultado, buscando]);
  function fecharResultado() {
    setResultadoAberto(false);
    if (chaveResultado) { try { sessionStorage.setItem(chaveResultado, "1"); } catch { /* sem armazenamento */ } }
  }
  // sorteio: quem sugeriu a leitura anterior não concorre de novo nesta rodada, a não ser que seja a única opção
  const ultimoSugeriu = lidos[0]?.sugerido_por ?? null;
  const semORepetido = ultimoSugeriu ? sugeridos.filter((l) => l.sugerido_por !== ultimoSugeriu) : sugeridos;
  const elegiveisSorteio = semORepetido.length ? semORepetido : sugeridos;
  const excluiuDoSorteio = jeito === "sorteio" && elegiveisSorteio.length < sugeridos.length;
  // rodízio: o livro da pessoa da vez é o que começa
  const daVez = jeito === "rodizio" && rodizio.vez ? rodizio.escolhas.get(rodizio.vez.usuario_id) ?? null : null;

  async function alternarVoto(l: LivroDoClube) {
    const votei = l.votos.some((v) => v.usuario_id === eu);
    await votar(l.id, !votei).catch(() => setErro("Não deu para votar agora."));
    recarregar();
  }

  async function abrirVotacao(abrir: boolean) {
    setOcupado(true);
    setErro(null);
    try {
      await editarClube(clube.id, { metas: metasCom(clube, "votacao", abrir ? { aberta: true, desde: new Date().toISOString(), ate: ate || null } : null) });
      if (abrir)
        await publicarAtividade({
          tipo: "clube",
          livro: { id: `clube-${clube.id}`, titulo: clube.nome, autor: "" },
          texto: `abriu a votação da próxima leitura${ate ? `, até ${dia(ate)}` : ""}`,
          clube_id: clube.id,
        }).catch(() => {});
      recarregar();
    } catch {
      setErro("Não deu para mudar a votação agora.");
    } finally {
      setOcupado(false);
    }
  }

  async function girarSorteio() {
    if (!organizo || ocupado || sugeridos.length < 2 || (sorteio && !sorteado)) return;
    setOcupado(true); setErro(null);
    try {
      const ids = elegiveisSorteio.map(l => l.id);
      const resultado: SorteioCompartilhado = { ids, escolhido: ids[Math.floor(Math.random() * ids.length)], inicio: Date.now() + 3000 };
      await editarClube(clube.id, { metas: metasCom(clube, "sorteioAtual", resultado) });
      recarregar();
    } catch { setErro("não deu para iniciar o sorteio. tente de novo."); }
    finally { setOcupado(false); }
  }

  async function comecar(l = alvo) {
    if (!l || !datasValidas || ocupado) return;
    setOcupado(true);
    setErro(null);
    try {
      await comecarLeitura(clube.id, l.id, prazo, inicio);
      // a próxima rodada começa de novo pelas sugestões
      if ((clube.metas as { votacao?: unknown } | null)?.votacao || sorteioSalvo) await editarClube(clube.id, { metas: { ...metasCom(clube, "votacao", null), sorteioAtual: null } }).catch(() => {});
      if (jeito === "sorteio" && sorteado)
        await publicarAtividade({
          tipo: "clube",
          livro: l.livro,
          texto: `sorteou a próxima leitura: ${tituloLimpo(l.livro.titulo)}`,
          clube_id: clube.id,
          sorteio: { ids: sorteio?.ids ?? sugeridos.map((x) => x.id), escolhido: l.id },
        }).catch(() => {});
      recarregar();
    } catch {
      setErro("Não deu para começar a leitura. Tente de novo.");
      setOcupado(false);
    }
  }

  if (jeito === "rodizio") {
    const vez = rodizio.vez;
    const quem = !vez ? "" : vez.usuario_id === eu ? "você" : nomeCurto(vez.pessoa.nome) || "alguém";
    const naRoda = !!eu && rodizio.ordem.some((m) => m.usuario_id === eu);
    return (
      <MolduraCor fundo="linear-gradient(150deg,#F6D27A,#FCF0CF)" tinta="#4d1526">
        <p className="text-[11px] font-bold tracking-[.12em] uppercase opacity-80">✦ rodízio · próxima leitura</p>
        <h2 className="mt-2 font-revista text-[28px] leading-tight">{vez?.usuario_id === eu ? "Sua vez de escolher" : `Vez de ${quem}`}</h2>
        <ol aria-label="fila do rodízio" className="mt-4 flex items-end gap-3 overflow-x-auto pb-2">
          {rodizio.ordem.map((m, i) => {
            const naVez = vez?.usuario_id === m.usuario_id;
            return (
              <li key={m.usuario_id} className={`flex flex-none flex-col items-center gap-1 ${naVez ? "" : "opacity-70"}`}>
                <span className={`relative rounded-full ${naVez ? "ring-[3px] ring-[#75132C] ring-offset-2 ring-offset-[#F9E4A8]" : ""}`}>
                  <Avatar pessoa={m.pessoa} tamanho={naVez ? 56 : 44} />
                  <span aria-hidden className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-[#75132C] text-[11px] font-bold text-[#FBF2E6]">{i + 1}</span>
                </span>
                <span className="max-w-[64px] truncate text-[11px] font-semibold">{m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario}</span>
                {naVez ? <span className="rounded-full bg-[#75132C] px-2 py-1 text-[11px] font-bold text-[#FBF2E6]">é a vez</span> : null}
              </li>
            );
          })}
        </ol>
        <p className="mt-1 text-[13px] leading-relaxed text-cinza">
          {daVez ? `${quem === "você" ? "Sua primeira sugestão é" : `A primeira sugestão de ${quem} é`} ${daVez.livro.titulo}.` : `${quem === "você" ? "Escolha o livro" : `${quem} ainda não escolheu o livro`}.`} Cada um escolhe na sua vez e pode deixar o livro pronto antes.
        </p>
        {daVez ? (
          <div className="mt-4 flex items-center gap-4">
            <CapaAuto livro={daVez.livro} className="h-[108px] w-[72px] flex-none rounded-[4px] shadow-sm" />
            <div className="min-w-0">
              <p className="font-revista text-[20px] leading-tight text-ameixa">{daVez.livro.titulo}</p>
              <p className="mt-1 text-[13px] text-cinza">{daVez.livro.autor}</p>
            </div>
          </div>
        ) : null}

        <div className="mt-5 border-t border-linha pt-4">
          <OrdemDoRodizio titulo="A ordem" />
        </div>

        {naRoda ? (
          <a href="#minhas-sugestoes" className={`${botaoLeve} mt-4 flex w-full items-center justify-center`}>
            Organizar minhas sugestões
          </a>
        ) : null}

        {organizo && daVez && !buscando ? (
          <div className="mt-5 border-t border-linha pt-4">
            {datas}
            <button type="button" disabled={ocupado || !datasValidas} onClick={() => comecar(daVez)} className={`${botao} mt-3`}>
              {ocupado ? "Começando…" : `Começar ${daVez.livro.titulo}`}
            </button>
          </div>
        ) : null}
        {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      </MolduraCor>
    );
  }

  const etapaSorteio = sorteado ? 2 : sugeridos.length >= 2 ? 1 : 0;
  return (
    <CascaDaFase sorteio={jeito === "sorteio"} etapa={etapaSorteio}>
      {jeito === "sorteio"
        ? <TituloDaEscolha centro={etapaSorteio === 1} antes={["quais livros", "qual livro", "o livro"][etapaSorteio]} destaque={["entram?", "vem agora?", "sorteado"][etapaSorteio]} />
        : <TituloDaEscolha antes={etapa === "aberta" ? "votação" : etapa === "encerrada" ? "votação" : "as ideias"} destaque={etapa === "aberta" ? "aberta" : etapa === "encerrada" ? "encerrada" : "do clube"} />}
      <p className={`mt-1.5 text-[14px] leading-snug ${jeito === "sorteio" ? (etapaSorteio === 1 ? "text-center" : "") : "text-cinza"}`}>
        {etapa === "sugestoes"
          ? "Sugira livros. Quando a lista estiver boa, quem organiza abre a votação."
          : etapa === "aberta"
            ? "Vote em quantos quiser. As sugestões fecharam para a votação ser justa."
            : etapa === "encerrada"
              ? "Quem organiza vai começar a leitura com o mais votado."
              : jeito === "sorteio"
            ? etapaSorteio === 0 ? "com 2 livros ou mais, quem organiza gira a roleta." : etapaSorteio === 1 ? "todo mundo vê o giro ao mesmo tempo." : "quem organiza marca as datas da leitura."
            : "quem organiza escolhe a próxima leitura."}
      </p>

      {jeito === "sorteio" && sugeridos.length ? (
        <ul className="mt-4 grid grid-cols-3 gap-3">
          {sugeridos.map((l) => (
            <li key={l.id} className="relative min-w-0">
              <AbrirLivro livro={l.livro} className="block"><CapaAuto livro={l.livro} className="w-full rounded-[4px] shadow-md" /></AbrirLivro>
              <MudarSugestao l={l} className="absolute -top-2 -right-2" />
              <p className="mt-2 truncate text-[12px] font-semibold">{tituloLimpo(l.livro.titulo)}</p>
              <p className="truncate text-[11px] opacity-70">{l.sugerido_por ? `por ${l.sugerido_por === eu ? "você" : nome(l.sugerido_por)}` : l.livro.autor}</p>
            </li>
          ))}
        </ul>
      ) : sugeridos.length ? (
        <ul className="mt-4 divide-y divide-linha">
          {sugeridos.map((l) => {
            const votei = l.votos.some((v) => v.usuario_id === eu);
            const marcado = organizo && alvo?.id === l.id;
            return (
              <li key={l.id} className="flex items-center gap-3 py-3">
                <AbrirLivro livro={l.livro} className="flex-none"><CapaAuto livro={l.livro} className="h-14 w-10 rounded-[4px]" /></AbrirLivro>
                <div className="min-w-0 flex-1">
                  <AbrirLivro rotulado livro={l.livro} className="block truncate text-[15px] font-semibold text-tinta">{tituloLimpo(l.livro.titulo)}</AbrirLivro>
                  <p className="truncate text-[12px] text-cinza">
                    {l.livro.autor}
                    {l.sugerido_por ? ` · por ${l.sugerido_por === eu ? "você" : nome(l.sugerido_por)}` : ""}
                  </p>
                </div>
                <MudarSugestao l={l} className="-mr-2" />
                {etapa === "encerrada" ? (
                  <span className={`min-w-[52px] rounded-pill px-3 py-2 text-center text-[13px] font-semibold ${l.votos.length === maisVotos && maisVotos ? "bg-bordo text-creme" : "bg-creme text-cinza"}`}>
                    {l.votos.length}
                  </span>
                ) : etapa === "aberta" ? (
                  <button
                    type="button"
                    aria-pressed={votei}
                    aria-label={`${votei ? "Tirar voto de" : "Votar em"} ${tituloLimpo(l.livro.titulo)}`}
                    onClick={() => alternarVoto(l)}
                    className={`min-h-10 min-w-[64px] rounded-pill border px-3 text-[13px] font-semibold ${votei ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
                  >
                    {votei ? "✓ " : ""}
                    {l.votos.length}
                  </button>
                ) : etapa === "sugestoes" ? null : organizo && jeito === "moderacao" ? (
                  <button
                    type="button"
                    aria-pressed={marcado}
                    onClick={() => setEscolhido(marcado ? null : l.id)}
                    className={`min-h-10 rounded-pill border px-3 text-[13px] font-semibold ${marcado ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
                  >
                    {marcado ? "Escolhido" : "Escolher"}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl bg-creme px-4 py-3 text-[13px] text-cinza">Ninguém sugeriu ainda. Que tal sugerir o primeiro?</p>
      )}

      {buscando === "sugerir" && etapa !== "aberta" && etapa !== "encerrada" ? (
        <PainelContextual titulo="Sugerir um livro" aoFechar={() => setBuscando(null)}>
          {verificandoLimite ? (
            <p role="status" className="py-6 text-center text-[15px] text-cinza">Verificando seu limite de sugestões…</p>
          ) : restam === 0 ? (
            <LimiteDeSugestoes className="mt-4 rounded-2xl bg-papel p-5 text-ameixa" />
          ) : (
            <>
              <p className="mt-2 text-[15px] leading-relaxed text-cinza">Procure um livro e toque em Sugerir para incluí-lo na lista do clube.</p>
              {restam !== null ? <p className="mt-3 inline-block rounded-full bg-rosa-fundo px-3 py-2 text-[12px] font-semibold text-bordo">{restam === 1 ? "1 sugestão restante este mês" : `${restam} sugestões restantes este mês`}</p> : null}
              <BuscarLivro
                emPainel
                rotulo="Buscar por título ou autor"
                aoFechar={() => setBuscando(null)}
                aoEscolher={async (livro) => {
                  try {
                    await sugerir(clube.id, livro, "");
                  } catch {
                    throw new Error(erroAoSugerir(clube, organizo));
                  }
                  setBuscando(null);
                  feitas.recarregar();
                  recarregar();
                }}
              />
            </>
          )}
        </PainelContextual>
      ) : etapa === "aberta" || etapa === "encerrada" ? null : (
        <div className="mt-4">
          <button type="button" disabled={verificandoLimite} onClick={() => setBuscando("sugerir")} className={botao}>
            + sugerir livro
          </button>
          {verificandoLimite ? <p role="status" className="mt-2 text-center text-[12px] text-cinza">Verificando limite de sugestões…</p> : restam ? <p className="mt-2 text-center text-[12px] text-cinza">{restam === 1 ? "1 sugestão restante este mês" : `${restam} sugestões restantes este mês`}</p> : null}
          {restam === 0 ? <LimiteDeSugestoes className="mt-3 rounded-2xl bg-(--bloco,var(--color-papel)) p-4" /> : null}
        </div>
      )}

      {organizo && etapa === "sugestoes" && !buscando ? (
        <div className="mt-5 border-t border-linha pt-4">
          {sugeridos.length >= 2 ? (
            <>
              <label className="block">
                <span className={rotulo}>votação até (opcional)</span>
                <input type="date" value={ate} min={hojeIso} onChange={(e) => setAte(e.target.value)} className="mt-1 block w-full rounded-xl border border-campo bg-creme px-4 py-3 text-[15px]" />
              </label>
              <button type="button" disabled={ocupado} onClick={() => abrirVotacao(true)} className={`${botao} mt-3`}>
                {ocupado ? "Abrindo…" : `abrir votação · ${sugeridos.length} livros`}
              </button>
              <p className="mt-2 text-[12px] text-cinza">Quando a votação abre, as sugestões fecham e todo mundo pode votar.</p>
            </>
          ) : (
            <p className="text-[13px] text-cinza">Com 2 sugestões ou mais, dá para abrir a votação.</p>
          )}
        </div>
      ) : null}
      {jeito === "sorteio" && sugeridos.length >= 2 && !buscando ? (
        <div className="mt-5 border-t border-linha pt-5">
          <Roleta livros={sorteio ? sorteio.ids.map(id => sugeridos.find(l => l.id === id)!) : elegiveisSorteio} sorteio={sorteio} organizo={organizo} aoGirar={() => void girarSorteio()} ocupado={ocupado} />
          {excluiuDoSorteio && !sorteio ? (
            <p className="mt-2 text-center text-[12px] text-cinza">{nome(ultimoSugeriu)} sugeriu a leitura anterior, então essa rodada fica de fora do sorteio.</p>
          ) : null}
          {sorteado && alvo ? <div className="mt-4">
            <LivroEscolhido livro={alvo.livro} selo="sorteado na roleta" />
            <button type="button" className={`${botao} mt-3`} onClick={() => setResultadoAberto(true)}>ver resultado do sorteio</button>
            {!organizo ? <p className="mt-2 text-center text-[13px] text-cinza">aguardando a confirmação das datas</p> : null}
          </div> : null}
        </div>
      ) : null}
      {resultadoAberto && chaveResultado && alvo && !buscando ? (
        <ResultadoDoSorteio key={chaveResultado} livro={alvo.livro} clube={clube.nome} organizo={organizo}
          datas={datas} ocupado={ocupado} datasValidas={datasValidas} erro={erro}
          confirmar={() => void comecar(alvo)} fechar={fecharResultado} />
      ) : null}
      {organizo && jeito === "sorteio" && sugeridos.length === 1 && !alvo && !buscando ? (
        <button type="button" onClick={() => setEscolhido(sugeridos[0].id)} className={`${botaoLeve} mt-4 w-full`}>
          escolher este livro sem sortear
        </button>
      ) : null}
      {organizo && alvo && !buscando && etapa !== "sugestoes" && (jeito !== "sorteio" || (!sorteado && sugeridos.length === 1)) ? (
        <div className="mt-5 border-t border-linha pt-4">
          {empatados.length > 1 ? (
            <div className="mb-3">
              <p className="text-[13px] text-tinta">Empate. Qual começa?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {empatados.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={alvo.id === l.id}
                    onClick={() => setEscolhido(l.id)}
                    className={`min-h-10 rounded-pill border px-3 text-[13px] font-semibold ${alvo.id === l.id ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
                  >
                    {tituloLimpo(l.livro.titulo)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <LivroEscolhido livro={alvo.livro} selo="a confirmar" />
          {jeito === "sorteio" ? <button type="button" onClick={() => setEscolhido(null)} className={`${link} mt-1 w-full`}>voltar às sugestões</button> : null}
          <div className="mt-4">{datas}</div>
          <button type="button" disabled={ocupado || !datasValidas} onClick={() => comecar()} className={`${botao} mt-3`}>
            {ocupado ? "salvando…" : jeito === "votacao" ? "fechar votação e confirmar" : "confirmar leitura"}
          </button>
        </div>
      ) : null}
      {organizo && !buscando ? (
        <div className="mt-2 flex flex-wrap gap-x-5">
          {etapa === "aberta" || etapa === "encerrada" ? (
            <button type="button" disabled={ocupado} onClick={() => abrirVotacao(false)} className={link}>
              Voltar para as sugestões
            </button>
          ) : null}
        </div>
      ) : null}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </CascaDaFase>
  );
}

// ───────── progresso (lendo e encontro) ─────────

export function MeuProgresso({ l }: { l: LivroDoClube }) {
  const { progresso, fichasDaVez, membros, eu, recarregar } = useClube();
  const livros = usePerfil((s) => s.livros);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const meu = progresso.find((p) => p.usuario_id === eu);
  const pessoal = livroPessoalDoClube(livros, l.livro);
  const total = l.livro.paginas ?? pessoal?.paginas ?? 0;
  const atual = meu?.unidade === "pagina" ? meu.numero ?? 0 : pessoal?.status === "lendo" ? paginaNaEdicao(pessoal.paginaAtual ?? 0, pessoal.paginas, total) : 0;
  const terminei = meu?.status === "terminei";
  const [pagina, setPagina] = useState(atual ? String(atual) : "");
  const [ocupado, setOcupado] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState(false);
  const [perguntarTermino, setPerguntarTermino] = useState(false);
  const naoComecei = !atual && meu?.status !== "lendo" && pessoal?.status !== "lendo" && pessoal?.status !== "lido";

  async function comecar() {
    setOcupado(true);
    setErro(false);
    try { await responderInicio(l, true); recarregar(); }
    catch { setErro(true); }
    finally { setOcupado(false); }
  }

  async function salvar(fim: boolean, termino?: Termino) {
    const n = fim ? total || Number(pagina) || 0 : paginaNaEdicao(Number(pagina), total, total);
    if (!fim && !(n > 0)) return;
    setOcupado(true);
    setErro(false);
    try {
      if (fim) await marcarProgresso(l.id, "terminei");
      else await marcarMarca(l.id, "pagina", n);
      const agora = new Date().toISOString();
      const paginas = pessoal?.paginas ?? (total || undefined);
      const naMinha = paginaNaEdicao(n, total, paginas);
      editarLivro(
        { id: pessoal?.id ?? l.livro.id, titulo: pessoal?.titulo ?? l.livro.titulo, autor: pessoal?.autor ?? l.livro.autor, capa: pessoal?.capa ?? l.livro.capa },
        fim && termino
          ? { status: "lido", ...dadosDoTermino(termino), paginaAtual: paginas ?? naMinha, paginas }
          : { status: "lendo", paginaAtual: naMinha, paginas, iniciadoEm: pessoal?.status === "lido" ? agora : pessoal?.iniciadoEm ?? agora },
      );
      setPerguntarTermino(false);
      setSalvo(true);
      setTimeout(() => setSalvo(false), 2500);
      recarregar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }

  // a ficha pode estar no clube, só na estante, ou ainda não existir
  const noClube = fichasDaVez.some((f) => f.autor === eu);
  const naEstante = !!(pessoal?.nota || pessoal?.resenha?.trim());
  const todosChegaram = membros.every((m) => progresso.some((p) => p.usuario_id === m.usuario_id && p.status === "terminei"));
  if (terminei && !todosChegaram)
    return <p className="rounded-xl bg-creme-quente px-4 py-3 text-[13px] text-cinza"><b className="font-semibold text-tinta">★ Você terminou.</b> As fichas abrem quando todo mundo terminar.</p>;
  if (terminei)
    return (
      <div className="rounded-xl bg-creme-quente px-4 py-3 text-[15px] text-tinta">
        <b className="font-semibold">Você terminou.</b> <span className="text-cinza">Todo mundo terminou.</span>
        <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} className="mt-1 block text-[13px] font-semibold text-bordo">
          {noClube ? "Ver minha ficha" : naEstante ? "Ver e editar minha ficha" : "Avaliar livro"}
        </Link>
      </div>
    );
  const pct = total && atual ? Math.min(100, Math.round((atual / total) * 100)) : null;
  if (naoComecei)
    return (
      <div className="rounded-[16px] bg-creme-quente p-4">
        <p className="text-[15px] font-semibold text-texto-post">você ainda não começou</p>
        <p className="mt-0.5 text-[13px] text-cinza">quando começar, o livro entra em lendo na sua estante.</p>
        <button type="button" disabled={ocupado} onClick={() => void comecar()} className={`${botao} mt-3`}>{ocupado ? "salvando…" : "começar a ler"}</button>
        <button type="button" disabled={ocupado} onClick={() => setPerguntarTermino(true)} className={`${link} mt-1`}>já terminei o livro</button>
        {perguntarTermino ? <PerguntaTermino titulo={tituloLimpo(l.livro.titulo)} autor={l.livro.autor} capa={l.livro.capa} anterior={pessoal} onCancelar={() => setPerguntarTermino(false)} onConfirmar={(t) => void salvar(true, t)} /> : null}
        {erro ? <p role="alert" className="text-[13px] text-erro">não deu para salvar. tente de novo.</p> : null}
      </div>
    );
  return (
    <div className="rounded-[16px] bg-creme-quente p-4">
      <div className="flex items-baseline justify-between">
        <p className="text-[13px] font-semibold text-tinta">Minha leitura</p>
        <p className="text-[12px] text-cinza">{pct !== null ? `${pct}%` : atual ? `pág. ${atual}` : meu?.status === "lendo" || pessoal?.status === "lendo" ? "no começo" : "ainda não comecei"}</p>
      </div>
      {pct !== null ? (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-linha">
          <div className="h-full rounded-full bg-bordo" style={{ width: `${pct}%` }} />
        </div>
      ) : null}
      <div className="mt-3 flex items-center gap-2">
        <label className="flex flex-1 items-center gap-2 rounded-xl border border-linha focus-within:border-bordo bg-creme px-3">
          <span className="text-[13px] text-cinza">Página</span>
          <input
            inputMode="numeric"
            value={pagina}
            onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))}
            placeholder="0"
            aria-label="Em que página você está"
            className="min-h-11 w-full bg-transparent text-[15px] font-semibold !outline-none"
          />
          {total ? <span className="flex-none text-[13px] text-cinza">de {total}</span> : null}
        </label>
        <button type="button" disabled={ocupado || !(Number(pagina) > 0)} onClick={() => salvar(false)} className="min-h-11 rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50">
          {salvo ? "Salvo" : "Salvar"}
        </button>
      </div>
      <button type="button" disabled={ocupado} onClick={() => setPerguntarTermino(true)} className={`${link} mt-1`}>
        Terminei o livro
      </button>
      {perguntarTermino ? <PerguntaTermino titulo={tituloLimpo(l.livro.titulo)} autor={l.livro.autor} capa={l.livro.capa} anterior={pessoal} onCancelar={() => setPerguntarTermino(false)} onConfirmar={(t) => void salvar(true, t)} /> : null}
      {erro ? <p role="alert" className="text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}


const isoDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ehLink = (t: string) => /^(https?:\/\/|meet\.|zoom\.|teams\.)/i.test(t.trim());

/** Marcar (ou mudar) o encontro: dia, hora e onde. Só isso. */
function MarcarEncontro({ aoFechar, editar }: { aoFechar: () => void; editar?: Encontro }) {
  const { clube, lendo, recarregar } = useClube();
  const inicio = editar ? new Date(editar.quando) : null;
  const sugestao = lendo?.prazo && lendo.prazo.slice(0, 10) >= isoDe(new Date()) ? lendo.prazo.slice(0, 10) : daquiA(14);
  const [data, setData] = useState(inicio ? isoDe(inicio) : sugestao);
  const [h, setH] = useState(inicio ? inicio.toTimeString().slice(0, 5) : "19:00");
  const [local, setLocal] = useState(editar?.local ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const campo = "mt-1 block w-full min-w-0 rounded-xl border border-linha bg-creme-quente px-3 py-3 text-[16px] outline-none focus:border-bordo";

  async function salvar() {
    setOcupado(true);
    setErro(false);
    try {
      const dados = { titulo: lendo ? `Encontro: ${tituloLimpo(lendo.livro.titulo)}` : "Encontro do clube", quando: new Date(`${data}T${h}:00`).toISOString(), local };
      if (editar) await mudarEncontro(clube.id, editar.id, dados);
      else await marcarEncontro(clube.id, dados);
      recarregar();
      aoFechar();
    } catch {
      setErro(true);
      setOcupado(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-linha bg-creme p-4">
      <p className="font-revista text-[20px] text-ameixa">{editar ? "Mudar o encontro" : "Marcar encontro"}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[3fr_2fr] sm:gap-2">
        <label>
          <span className={rotulo}>Dia</span>
          <input type="date" value={data} min={daquiA(0)} onChange={(e) => setData(e.target.value)} className={campo} />
        </label>
        <label>
          <span className={rotulo}>Hora</span>
          <input type="time" value={h} onChange={(e) => setH(e.target.value)} className={campo} />
        </label>
      </div>
      <label className="mt-3 block">
        <span className={rotulo}>Onde {local.trim() && ehLink(local) ? "· online" : ""}</span>
        <input value={local} onChange={(e) => setLocal(e.target.value.slice(0, 120))} placeholder="Lugar ou link da chamada (opcional)" className={`${campo} placeholder:text-cinza/70`} />
      </label>
      {editar ? <p className="mt-2 text-[12px] text-cinza">As confirmações de presença recomeçam.</p> : null}
      <button type="button" disabled={ocupado || !data || !h} onClick={salvar} className="mt-4 min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50">
        {ocupado ? "Salvando…" : editar ? "Salvar mudança" : "Marcar encontro"}
      </button>
      <button type="button" onClick={aoFechar} className="mt-1 min-h-11 w-full text-[15px] font-semibold text-cinza">
        Cancelar
      </button>
      {erro ? <p role="alert" className="mt-1 text-center text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

function EncerrarLeitura({ texto = "Encerrar leitura", direto = false }: { texto?: string; /** num painel só disso, já começa na pergunta */ direto?: boolean }) {
  const { lendo, progresso, recarregar } = useClube();
  /** o dia em que o clube terminou, perguntado antes de encerrar */
  const [fim, setFim] = useState<string | null>(null);
  const router = useRouter();
  const [certeza, setCerteza] = useState(direto);
  const [ocupado, setOcupado] = useState<null | "lido" | "sugestoes" | "tirar">(null);
  const [tirando, setTirando] = useState(false);
  const [erro, setErro] = useState(false);
  if (!lendo) return null;
  if (!certeza)
    return (
      <button type="button" onClick={() => setCerteza(true)} className={link}>
        {texto}
      </button>
    );
  const titulo = tituloLimpo(lendo.livro.titulo);
  async function fazer(como: "lido" | "sugestoes" | "tirar") {
    if (!lendo) return;
    setOcupado(como);
    setErro(false);
    try {
      if (como === "lido") await encerrarLeitura(lendo.id, fim ?? undefined);
      else if (como === "sugestoes") await voltarParaSugestoes(lendo.id);
      else await apagarLivroDoClube(lendo.id);
      // quem encerrou e nem começou já vê a própria estante como estava
      if (como !== "lido") void sincronizarMinhaEstante(true);
      recarregar();
      if (como === "lido") router.push(`/clubes/${lendo.clube_id}/livro/${lendo.id}?recap=1`);
    } catch {
      setErro(true);
      setOcupado(null);
    }
  }
  const opcao = "flex min-h-12 w-full flex-col items-start justify-center rounded-[16px] border border-linha bg-papel px-4 py-3 text-left disabled:opacity-50";
  return (
    <div className="mt-2 text-left text-[13px] text-tinta">
      <p className="px-1 font-semibold text-ameixa">O clube chegou a ler {titulo}?</p>
      <div className="mt-3 grid gap-2">
        {fim !== null ? (
          <div className="rounded-[16px] bg-papel p-4">
            <label className="block text-[15px] font-semibold text-ameixa">quando terminaram?
              <input type="date" value={fim} min={lendo.iniciado_em ? isoDe(new Date(lendo.iniciado_em)) : undefined} max={daquiA(0)} onChange={(e) => setFim(e.target.value)} className="mt-2 block min-h-12 w-full min-w-0 rounded-xl border border-linha bg-creme-quente px-3 text-[16px] font-normal text-texto-post" />
            </label>
            <p className="mt-2 text-[12px] text-cinza">é essa data que vale no histórico, na retrospectiva e no cartão da leitura.</p>
            <button type="button" disabled={!!ocupado || !fim || fim > daquiA(0)} onClick={() => void fazer("lido")} className={`${botao} mt-3`}>{ocupado === "lido" ? "encerrando…" : "encerrar leitura"}</button>
          </div>
        ) : (
          <button type="button" disabled={!!ocupado} onClick={() => setFim(fimDaLeitura(lendo, progresso))} className={opcao}>
            <span className="text-[15px] font-semibold text-ameixa">Sim, terminamos</span>
            <span className="text-[12px] text-cinza">vai para o histórico de lidos do clube; cada membro decide na própria estante</span>
          </button>
        )}
        <button type="button" disabled={!!ocupado} onClick={() => void fazer("sugestoes")} className={opcao}>
          <span className="text-[15px] font-semibold text-ameixa">{ocupado === "sugestoes" ? "Voltando…" : "Nem começamos · voltar para as sugestões"}</span>
          <span className="text-[12px] text-cinza">não entra nos lidos e pode ser escolhido de novo depois</span>
        </button>
        {tirando ? (
          <div className="rounded-[16px] border border-bordo/40 bg-papel px-4 py-3">
            <p>{titulo} sai do clube, sem ir para os lidos nem para as sugestões. Os comentários desta leitura também somem.</p>
            <div className="mt-2 flex gap-2">
              <button type="button" disabled={!!ocupado} onClick={() => void fazer("tirar")} className="min-h-10 rounded-pill bg-bordo px-4 font-semibold text-creme disabled:opacity-50">{ocupado === "tirar" ? "Tirando…" : "Tirar do clube"}</button>
              <button type="button" onClick={() => setTirando(false)} className="min-h-10 px-3 font-semibold text-cinza">Voltar</button>
            </div>
          </div>
        ) : (
          <button type="button" disabled={!!ocupado} onClick={() => setTirando(true)} className={opcao}>
            <span className="text-[15px] font-semibold text-ameixa">Nem começamos · tirar do clube</span>
            <span className="text-[12px] text-cinza">some de vez, sem ficar em lugar nenhum</span>
          </button>
        )}
      </div>
      {direto ? null : <button type="button" onClick={() => { setCerteza(false); setTirando(false); setFim(null); }} className="mt-1 min-h-10 px-1 font-semibold text-cinza">Cancelar</button>}
      <p className="px-1 text-[12px] text-cinza">Quem ainda não tinha começado o livro tem ele de volta na estante como estava antes.</p>
      {erro ? <p role="alert" className="mt-2 text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

// ───────── 2 · lendo ─────────

/**
 * Quem está lendo e por onde anda: uma linha por pessoa, com foto, barra e página.
 * No fechamento, a mesma lista mostra a nota que cada pessoa deu.
 */
function MembrosDaLeitura({ l, modo = "progresso" }: { l: LivroDoClube; modo?: "progresso" | "notas" }) {
  const { membros, progresso, fichasDaVez, eu } = useClube();
  const [todos, setTodos] = useState(false);
  const total = l.livro.paginas ?? 0;
  const linhas = membros
    .map((m) => {
      const p = progresso.find((x) => x.usuario_id === m.usuario_id);
      const terminou = p?.status === "terminei";
      const pagina = p?.unidade === "pagina" ? p.numero ?? 0 : 0;
      const pct = terminou ? 100 : total && pagina ? Math.min(99, Math.round((pagina / total) * 100)) : 0;
      const nota = fichasDaVez.find((f) => f.autor === m.usuario_id)?.nota ?? null;
      return { m, terminou, pagina, pct, nota, souEu: m.usuario_id === eu };
    })
    .sort((a, b) => (modo === "notas" ? Number(!!b.nota) - Number(!!a.nota) : 0) || b.pct - a.pct || Number(b.souEu) - Number(a.souEu));
  const visiveis = todos ? linhas : linhas.slice(0, 5);
  const terminaram = linhas.filter((x) => x.terminou).length;
  const comNota = linhas.filter((x) => x.nota).length;
  if (modo === "progresso")
    return (
      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className={rotulo}>quem está lendo</p>
          <p className="text-[12px] text-cinza">{terminaram} de {linhas.length} terminaram</p>
        </div>
        <div className="mt-2">
          <Pista
            corredores={linhas.map(({ m, pct, pagina, souEu }) => ({ id: m.usuario_id, pessoa: m.pessoa, nome: souEu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém", pct, pagina, souEu }))}
          />
        </div>
      </div>
    );
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between">
        <p className={rotulo}>As notas do clube</p>
        <p className="text-[12px] text-cinza">{comNota} de {linhas.length} deram nota</p>
      </div>
      <ul className="mt-2 space-y-3">
        {visiveis.map(({ m, nota, souEu }) => (
          <li key={m.usuario_id} className="flex items-center gap-3">
            <Avatar pessoa={m.pessoa} tamanho={34} />
            <div className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
              <span className={`truncate text-[13px] font-semibold ${souEu ? "text-bordo" : "text-tinta"}`}>{souEu ? "Você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "Alguém"}</span>
              <span className="flex-none text-[12px] text-cinza">{nota ? <span className="font-semibold text-bordo">{nota.toLocaleString("pt-BR")} ★</span> : "sem nota ainda"}</span>
            </div>
          </li>
        ))}
      </ul>
      {linhas.length > 5 ? (
        <button type="button" onClick={() => setTodos(!todos)} className={`${link} mt-1`}>
          {todos ? "Mostrar menos" : `Ver todas as ${linhas.length} pessoas`}
        </button>
      ) : null}
    </div>
  );
}

/** a conversa é o que liga quem lê sem se encontrar: uma carta leva até ela */
/** o que quem organiza mexe na leitura em andamento: abre pelo ⋯ do cartão do livro */
export function AjustesDaLeitura({ aoFechar }: { aoFechar: () => void }) {
  const { lendo, recarregar } = useClube();
  const [abrindo, setAbrindo] = useState<"prazo" | "capa" | "encerrar" | null>(null);
  const [erro, setErro] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (abrindo) return;
    const fora = (e: PointerEvent) => { if (!ref.current?.parentElement?.contains(e.target as Node)) aoFechar(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") aoFechar(); };
    document.addEventListener("pointerdown", fora); document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fora); document.removeEventListener("keydown", tecla); };
  }, [aoFechar, abrindo]);
  if (!lendo) return null;
  const item = "block min-h-11 w-full px-3 text-left text-[15px] text-ameixa hover:bg-creme-quente focus-visible:bg-creme-quente";
  if (abrindo === "prazo") return <PainelContextual titulo="prazo da leitura" aoFechar={aoFechar}><MudarPrazo l={lendo} aoFechar={aoFechar} /></PainelContextual>;
  if (abrindo === "encerrar") return <PainelContextual titulo="encerrar leitura" aoFechar={aoFechar}><EncerrarLeitura direto /></PainelContextual>;
  if (abrindo === "capa") return <TrocarCapa titulo={tituloLimpo(lendo.livro.titulo)} autor={lendo.livro.autor} atual={lendo.livro.capa} onFechar={aoFechar} onEscolher={async nova => { try { await trocarCapaNoClube(lendo, nova); recarregar(); aoFechar(); } catch { setErro(true); setAbrindo(null); } }} />;
  return <div ref={ref} role="group" aria-label="Opções da leitura" className="absolute right-0 top-full z-30 w-[220px] overflow-hidden rounded-xl border border-linha bg-papel py-1 shadow-lg">
    <button type="button" className={item} onClick={() => setAbrindo("prazo")}>{lendo.prazo ? "Mudar prazo" : "Colocar prazo"}</button><button type="button" className={item} onClick={() => setAbrindo("capa")}>Trocar capa</button><button type="button" className={`${item} border-t border-linha !text-bordo`} onClick={() => setAbrindo("encerrar")}>Encerrar leitura</button>{erro ? <p role="alert" className="px-3 py-2 text-xs text-erro">A capa não salvou.</p> : null}
  </div>;
}
// ───────── 3 · encontro ─────────

function linkAgenda(e: Encontro, livro?: string) {
  const f = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const fim = new Date(Date.parse(e.quando) + 2 * 3600000).toISOString();
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//the bookside//clube//PT",
    "BEGIN:VEVENT",
    `UID:${e.id}@thebookside`,
    `DTSTART:${f(e.quando)}`,
    `DTEND:${f(fim)}`,
    `SUMMARY:${e.titulo.replace(/[,;]/g, " ")}`,
    e.local ? `LOCATION:${e.local.replace(/[,;]/g, " ")}` : "",
    livro ? `DESCRIPTION:Conversa do clube sobre ${tituloLimpo(livro).replace(/[,;]/g, " ")}` : "",
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:O encontro do clube é amanhã",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}


const respostas: { id: RespostaPresenca; nome: string }[] = [
  { id: "vou", nome: "Vou" },
  { id: "talvez", nome: "Talvez" },
  { id: "nao", nome: "Não vou" },
];

/** os cartões da lateral têm todos o mesmo título */
const tituloLateral = "font-revista text-[16px] text-ameixa italic";
const cartaoLateral = "rounded-[16px] bg-creme-quente px-4 py-3";

/** Você vai? Três botões e quem já respondeu. */
function Presencas({ e, compacto }: { e: Encontro; compacto?: boolean }) {
  const { membros, eu } = useClube();
  const lista = useConsulta(() => presencasDe(e.id), [e.id]);
  const [enviando, setEnviando] = useState<RespostaPresenca | null>(null);
  const [erro, setErro] = useState(false);
  if (lista.dados === null) return null; // banco sem a tabela ainda
  const dados = lista.dados ?? [];
  const minha = dados.find((p) => p.usuario_id === eu)?.resposta;
  const pessoasDe = (r: RespostaPresenca) =>
    dados.filter((p) => p.resposta === r).map((p) => membros.find((m) => m.usuario_id === p.usuario_id)).filter((m): m is NonNullable<typeof m> => !!m);
  const vao = pessoasDe("vou");
  const talvez = pessoasDe("talvez");
  const semResposta = membros.filter((m) => !dados.some((p) => p.usuario_id === m.usuario_id)).length;
  async function responder(r: RespostaPresenca) {
    setEnviando(r);
    setErro(false);
    try {
      await responderPresenca(e.id, r);
      lista.recarregar();
    } catch {
      setErro(true);
    } finally {
      setEnviando(null);
    }
  }
  const nomes = (ms: typeof vao) => ms.map((m) => (m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || "alguém")).join(", ");
  return (
    <div className={compacto ? "mt-2" : "mt-4"}>
      <p className={compacto ? "sr-only" : "text-[13px] font-semibold text-tinta"}>Você vai?</p>
      <div role="radiogroup" aria-label="Você vai ao encontro?" className={`grid grid-cols-3 ${compacto ? "gap-2" : "mt-2 gap-2"}`}>
        {respostas.map((r) => (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={minha === r.id}
            disabled={!!enviando}
            onClick={() => responder(r.id)}
            className={`rounded-pill border font-semibold disabled:opacity-60 ${compacto ? "min-h-8 text-[12px]" : "min-h-11 text-[15px]"} ${minha === r.id ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
          >
            {enviando === r.id ? "…" : r.nome}
          </button>
        ))}
      </div>
      {vao.length || talvez.length ? (
        <div className={compacto ? "mt-2 text-[12px] text-cinza [&>p:not(:first-child)]:hidden" : "mt-3 space-y-2 text-[13px] text-cinza"}>
          {vao.length ? (
            <p className="flex items-center gap-2">
              <Avatares pessoas={vao.map((m) => m.pessoa)} max={5} tamanho={22} />
              <span>
                <b className="font-semibold text-tinta">{vao.length === 1 ? "1 vai" : `${vao.length} vão`}</b>: {nomes(vao)}
              </span>
            </p>
          ) : null}
          {talvez.length ? (
            <p>
              <b className="font-semibold text-tinta">Talvez</b>: {nomes(talvez)}
            </p>
          ) : null}
          {semResposta ? <p>{semResposta === 1 ? "1 pessoa ainda não respondeu" : `${semResposta} pessoas ainda não responderam`}</p> : null}
        </div>
      ) : (
        compacto ? null : <p className="mt-2 text-[13px] text-cinza">Ninguém respondeu ainda.</p>
      )}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para responder. Tente de novo.</p> : null}
    </div>
  );
}

/** O encontro, num cartão pequeno embaixo do livro: o livro continua sendo o principal. */
/** Sem encontro marcado: um cartão leve, separado do livro, para quem organiza marcar se quiser. */
const nomeDoMes = (d: Date) => d.toLocaleDateString("pt-BR", { month: "long" });

function SemEncontro({ lateral }: { lateral?: boolean }) {
  const { organizo, modoEncontro } = useClube();
  const [abrindo, setAbrindo] = useState(false);
  if (modoEncontro === "nunca" || (!organizo && !lateral && modoEncontro !== "sempre")) return null;
  const titulo = modoEncontro === "sempre" ? "falta marcar o dia" : "vão se encontrar?";
  const frase = organizo ? "escolham quando conversar" : "quem organiza ainda vai marcar";
  const marcar = organizo && !abrindo;
  if (lateral)
    return (
      <section id="encontro" aria-label="Encontro" className={cartaoLateral}>
        <div className="flex items-center gap-3">
          <Folhinha mes={nomeDoMes(new Date())} />
          <div className="min-w-0 flex-1">
            <p className={tituloLateral}>{titulo}</p>
            <p className="text-[12px] leading-snug text-cinza">{frase}</p>
            {marcar ? (
              <button type="button" onClick={() => setAbrindo(true)} className="mt-1 min-h-8 rounded-pill bg-bordo px-4 text-[12px] font-semibold text-creme">
                marcar
              </button>
            ) : null}
          </div>
        </div>
        {abrindo ? <MarcarEncontro aoFechar={() => setAbrindo(false)} /> : null}
      </section>
    );
  return (
    <section aria-label="Encontro" id="encontro" className="scroll-mt-24 rounded-[24px] bg-creme-quente px-4 py-5 text-center">
      <Folhinha mes={nomeDoMes(new Date())} grande />
      <p className="mt-3 font-revista text-[22px] text-ameixa italic">{titulo}</p>
      <p className="text-[13px] text-cinza">{frase}</p>
      {marcar ? (
        <button type="button" onClick={() => setAbrindo(true)} className="mt-3 min-h-11 rounded-pill bg-bordo px-6 text-[15px] font-semibold text-creme">
          marcar
        </button>
      ) : null}
      {abrindo ? <div className="text-left"><MarcarEncontro aoFechar={() => setAbrindo(false)} /></div> : null}
    </section>
  );
}

/** o próximo encontro em uma faixa só, com o "eu vou" à mão; o resto abre em detalhes */
export function EncontroEmDestaque({ e }: { e: Encontro }) {
  const { eu, lendo } = useClube();
  const lista = useConsulta(() => presencasDe(e.id), [e.id]);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(false);
  const [detalhes, setDetalhes] = useState(false);
  const vou = lista.dados?.find((p) => p.usuario_id === eu)?.resposta === "vou";
  const quantos = lista.dados?.filter((p) => p.resposta === "vou").length ?? 0;
  async function confirmar() {
    setEnviando(true);
    setErro(false);
    try {
      await responderPresenca(e.id, vou ? "talvez" : "vou");
      lista.recarregar();
    } catch {
      setErro(true);
    } finally {
      setEnviando(false);
    }
  }
  if (detalhes)
    return (
      <div className="mt-3">
        <CartaoEncontro />
        <button type="button" onClick={() => { setDetalhes(false); lista.recarregar(); }} className="mx-auto block min-h-10 px-3 text-[12px] font-semibold text-bordo">recolher ⌃</button>
      </div>
    );
  return (
    <section id="encontro" aria-label="Próximo encontro" className="faixa-encontro mt-3 scroll-mt-24 rounded-[24px] bg-[var(--club-faixa,#f7efd5)] px-4 py-4 text-ameixa">
      <div className="flex items-center gap-3">
        <button type="button" aria-expanded={false} onClick={() => setDetalhes(true)} className="min-w-0 flex-1 text-left">
          <span className="block text-[12px] font-bold text-bordo">próximo encontro ›</span>
          <span className="block font-revista text-[17px] leading-snug">{dia(e.quando, { weekday: "short", day: "numeric", month: "short" }).toLowerCase()} · {hora(e.quando)}</span>
          {quantos ? <span className="block text-[12px] opacity-70">{quantos === 1 ? "1 pessoa vai" : `${quantos} pessoas vão`}</span> : null}
        </button>
        {lista.dados === null ? null : (
          <button type="button" aria-pressed={vou} disabled={enviando} onClick={confirmar} className={`min-h-11 flex-none rounded-pill px-5 text-[15px] font-bold disabled:opacity-60 ${vou ? "border border-bordo text-bordo" : "bg-bordo text-creme"}`}>
            {enviando ? "…" : vou ? "vou ✓" : "eu vou"}
          </button>
        )}
      </div>
      <a href={linkAgenda(e, lendo?.livro.titulo)} download="encontro-do-clube.ics" className="mt-1 inline-flex min-h-9 items-center text-[13px] font-semibold text-bordo">+ adicionar ao calendário</a>
      {erro ? <p role="alert" className="mt-1 text-[13px] text-erro">Não deu para responder. Tente de novo.</p> : null}
    </section>
  );
}

export function CartaoEncontro({ lateral }: { lateral?: boolean }) {
  const { encontro, organizo, recarregar, lendo } = useClube();
  const [mudando, setMudando] = useState(false);
  if (!encontro) return <SemEncontro lateral={lateral} />;
  const web = encontro.local && ehLink(encontro.local);
  const apagar = async () => {
    await desmarcarEncontro(encontro.id).catch(() => {});
    recarregar();
  };
  if (lateral) {
    const pequeno = "min-h-7 text-[12px] font-semibold text-bordo";
    return (
      <section id="encontro" aria-label="Encontro marcado" className={cartaoLateral}>
        <p className={tituloLateral}>próximo encontro</p>
        <div className="mt-1 mb-1 flex items-center gap-3">
          <Folhinha mes={nomeDoMes(new Date(encontro.quando))} dia={new Date(encontro.quando).getDate()} />
          <p className="text-[15px] font-semibold text-tinta">
            {dia(encontro.quando, { weekday: "short" }).toLowerCase()} · {hora(encontro.quando)}
          </p>
        </div>
        {encontro.local ? (
          web ? (
            <a href={encontro.local.startsWith("http") ? encontro.local : `https://${encontro.local}`} target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-bordo underline">
              entrar na chamada
            </a>
          ) : (
            <p className="truncate text-[12px] text-cinza">{encontro.local}</p>
          )
        ) : null}
        <Presencas e={encontro} compacto />
        {organizo && mudando ? <MarcarEncontro editar={encontro} aoFechar={() => setMudando(false)} /> : null}
        <div className="mt-1 flex flex-wrap gap-x-4">
          <a href={linkAgenda(encontro, lendo?.livro.titulo)} download="encontro-do-clube.ics" className={`${pequeno} inline-flex items-center`}>+ calendário</a>
          {organizo && !mudando ? (
            <>
              <button type="button" onClick={() => setMudando(true)} className={pequeno}>mudar</button>
              <button type="button" onClick={apagar} className={pequeno}>desmarcar</button>
            </>
          ) : null}
        </div>
      </section>
    );
  }
  return (
    <section id="encontro" aria-label="Encontro marcado" className="scroll-mt-24 rounded-2xl bg-rosa-claro/60 p-4">
      <div className="flex items-start gap-3">
        <Folhinha mes={nomeDoMes(new Date(encontro.quando))} dia={new Date(encontro.quando).getDate()} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-ameixa/80">Encontro</p>
          <p className="text-[16px] font-semibold text-ameixa first-letter:uppercase">
            {dia(encontro.quando, { weekday: "short" })} · {hora(encontro.quando)}
          </p>
          {encontro.local ? (
            web ? (
              <a href={encontro.local.startsWith("http") ? encontro.local : `https://${encontro.local}`} target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-bordo underline">
                Entrar na chamada
              </a>
            ) : (
              <p className="truncate text-[13px] text-tinta">{encontro.local}</p>
            )
          ) : null}
        </div>
        <a href={linkAgenda(encontro, lendo?.livro.titulo)} download="encontro-do-clube.ics" aria-label="Adicionar ao calendário" className="min-h-10 flex-none px-1 text-[12px] font-semibold text-bordo">
          + calendário
        </a>
      </div>
      <Presencas e={encontro} />
      {organizo ? (
        mudando ? (
          <MarcarEncontro editar={encontro} aoFechar={() => setMudando(false)} />
        ) : (
          <div className="mt-2 flex flex-wrap gap-x-5">
            <button type="button" onClick={() => setMudando(true)} className={link}>
              Mudar dia ou lugar
            </button>
            <button
              type="button"
              onClick={async () => {
                await desmarcarEncontro(encontro.id).catch(() => {});
                recarregar();
              }}
              className={link}
            >
              Desmarcar
            </button>
          </div>
        )
      ) : null}
    </section>
  );
}


// ───────── 4 · fechar ─────────

export function FaseFechar() {
  const { lendo, fichasDaVez, organizo, recarregar, encontro, progresso, membros, eu } = useClube();
  const [abrindo, setAbrindo] = useState<"prazo" | null>(null);
  if (!lendo) return null;
  const terminaram = membros.filter((m) => progresso.some((p) => p.usuario_id === m.usuario_id && p.status === "terminei")).length;
  const todos = terminaram >= membros.length;
  // fechou só porque a data chegou: quem ainda está lendo continua marcando a página
  const aindaLeio = !encontro && !fichasDaVez.some((x) => x.autor === eu) && !progresso.some((p) => p.usuario_id === eu && p.status === "terminei");
  return (
    <Cartao>
      <LivroGrande l={lendo} sobre={encontro ? "O encontro passou · como foi?" : todos ? "Todo mundo terminou · como foi?" : lendo.prazo ? `O prazo era ${dia(lendo.prazo)}` : "Hora de fechar · como foi?"} />
      <MembrosDaLeitura l={lendo} modo="notas" />
      <div id="minha-acao" className="mt-4 scroll-mt-24">
        {aindaLeio ? <MeuProgresso l={lendo} /> : <FichaDoClube l={lendo} fichas={fichasDaVez} aoSalvar={recarregar} />}
      </div>
      {fichasDaVez.length ? (
        <Link href={`/clubes/${lendo.clube_id}/livro/${lendo.id}`} className={`${link} mt-2 inline-flex items-center`}>
          Ver as fichas completas
        </Link>
      ) : null}
      {abrindo === "prazo" ? <MudarPrazo l={lendo} aoFechar={() => setAbrindo(null)} /> : null}
      <div className="mt-4 border-t border-linha pt-3">
        {organizo ? (
          <div className="flex flex-wrap items-center gap-x-5">
            <EncerrarLeitura texto="Encerrar e escolher a próxima" />
            {!encontro && !todos && !abrindo ? (
              <button type="button" onClick={() => setAbrindo("prazo")} className={link}>
                Dar mais tempo
              </button>
            ) : null}
          </div>
        ) : (
          <p className="text-[13px] text-cinza">Quando quem organiza encerrar a leitura, o clube volta a escolher.</p>
        )}
      </div>
    </Cartao>
  );
}

const NOME_DO_STATUS: Record<StatusLivro, string> = { quero: "quero ler", lendo: "lendo", lido: "lidos", pausado: "pausados", abandonado: "abandonados", tenho: "meus livros" };

/** O fim da rodada é coletivo; o registro na estante é uma escolha pessoal. */
export function NotaPendente() {
  const { lidos, eu, souMembro, recarregar } = useClube();
  const livros = usePerfil((s) => s.livros);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const removerLivro = usePerfil((s) => s.removerLivro);
  const [respondidos, setRespondidos] = useState<string[]>([]);
  const [termino, setTermino] = useState<LivroDoClube | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const [notaFechada, setNotaFechada] = useState<string | null>(null);
  const chave = eu ? `bookside-encerramentos:${eu}` : null;
  useEffect(() => {
    try { setRespondidos(chave ? JSON.parse(localStorage.getItem(chave) ?? "[]") : []); }
    catch { setRespondidos([]); }
    setTermino(null);
    setNotaFechada(null);
  }, [chave]);
  const recentes = lidos.filter((l) => !l.livro.historico && Date.now() - Date.parse(l.encerrado_em ?? l.criado_em) < 30 * 86400000);
  const pendente = recentes.find((l) => !respondidos.includes(l.id) && livroPessoalDoClube(livros, l.livro)?.status !== "lido");
  const ultimo = recentes[0];
  const pessoal = ultimo && livroPessoalDoClube(livros, ultimo.livro);
  const fichas = useConsulta(() => ultimo ? fichasDe(ultimo.id) : Promise.resolve([] as Ficha[]), [ultimo?.id]);

  function guardarResposta(id: string) {
    setRespondidos(anteriores => {
      const novos = [...new Set([...anteriores, id])];
      try { if (chave) localStorage.setItem(chave, JSON.stringify(novos)); } catch { /* sessão atual */ }
      return novos;
    });
  }

  function baseDe(l: LivroDoClube) {
    const meu = livroPessoalDoClube(usePerfil.getState().livros, l.livro);
    return { meu, base: { id: meu?.id ?? l.livro.id, titulo: meu?.titulo ?? l.livro.titulo, autor: meu?.autor ?? l.livro.autor, capa: meu?.capa ?? l.livro.capa } };
  }

  async function registrar(l: LivroDoClube, t: Termino) {
    setOcupado(true);
    setErro(false);
    try {
      await marcarProgresso(l.id, "terminei");
      const { meu, base } = baseDe(l);
      editarLivro(base, { status: "lido", ...dadosDoTermino(t), paginas: meu?.paginas ?? l.livro.paginas, paginaAtual: meu?.paginas ?? l.livro.paginas });
      guardarResposta(l.id);
      recarregar();
    } catch { setErro(true); }
    finally { setOcupado(false); setTermino(null); }
  }

  /** como o livro estava antes de o clube colocar em "lendo" (nada = entrou na estante pelo clube) */
  function antesDoClube(l: LivroDoClube) {
    const meu = livroPessoalDoClube(livros, l.livro);
    if (!meu) return null;
    const virouLendo = [...(meu.historicoStatus ?? [])].reverse().find((h) => h.para === "lendo");
    return virouLendo?.de && virouLendo.de !== "lendo" ? virouLendo.de : null;
  }

  function naoComecei(l: LivroDoClube) {
    const { meu, base } = baseDe(l);
    const antes = antesDoClube(l);
    if (meu?.status !== "lendo") return guardarResposta(l.id);
    if (antes) editarLivro(base, { status: antes, ...(antes === "quero" ? { paginaAtual: 0, iniciadoEm: undefined } : {}) });
    else removerLivro(meu.id);
    guardarResposta(l.id);
  }

  function continuar(l: LivroDoClube) {
    const { meu, base } = baseDe(l);
    if (meu?.status !== "lendo") editarLivro(base, { status: "lendo", paginas: meu?.paginas ?? l.livro.paginas, iniciadoEm: meu?.iniciadoEm ?? new Date().toISOString() });
    guardarResposta(l.id);
  }

  if (!souMembro || !eu) return null;
  if (pendente) return (
    <Cartao className="bg-creme">
      <LivroGrande l={pendente} sobre="O clube encerrou a leitura" />
      <p className="mt-4 font-semibold text-ameixa">E na sua estante?</p>
      <p className="mt-1 text-[13px] text-cinza">O fim da rodada não altera seu progresso pessoal.</p>
      <div className="mt-4 grid gap-2">
        <button type="button" disabled={ocupado} onClick={() => setTermino(pendente)} className={botao}>Terminei · registrar como lido</button>
        <button type="button" disabled={ocupado} onClick={() => continuar(pendente)} className={botaoLeve}>Ainda estou lendo</button>
        <button type="button" disabled={ocupado} onClick={() => naoComecei(pendente)} className={botaoLeve}>{(() => { const antes = antesDoClube(pendente); const meu = livroPessoalDoClube(livros, pendente.livro); return meu?.status !== "lendo" ? "Nem comecei · deixar como está" : antes ? `Nem comecei · voltar para ${NOME_DO_STATUS[antes]}` : "Nem comecei · tirar da estante"; })()}</button>
        <button type="button" disabled={ocupado} onClick={() => guardarResposta(pendente.id)} className={link}>Não alterar minha estante</button>
      </div>
      {erro ? <p role="alert" className="mt-2 text-erro">Não deu para salvar. Tente de novo.</p> : null}
      {termino ? <PerguntaTermino titulo={tituloLimpo(termino.livro.titulo)} autor={termino.livro.autor} capa={termino.livro.capa} anterior={baseDe(termino).meu} onCancelar={() => setTermino(null)} onConfirmar={(t) => void registrar(termino, t)} /> : null}
    </Cartao>
  );
  if (!ultimo || pessoal?.status !== "lido" || notaFechada === ultimo.id || !fichas.dados || fichas.dados.some((f) => f.autor === eu)) return null;
  return (
    <Cartao className="bg-creme">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] text-tinta">Como foi <b className="font-semibold">{tituloLimpo(ultimo.livro.titulo)}</b>?</p>
        <button type="button" onClick={() => setNotaFechada(ultimo.id)} className="-mt-1 min-h-9 px-1 text-[13px] font-semibold text-cinza">Agora não</button>
      </div>
      <div className="mt-3"><FichaDoClube l={ultimo} fichas={fichas.dados} aoSalvar={() => fichas.recarregar()} /></div>
    </Cartao>
  );
}
