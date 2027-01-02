"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { EstrelasEscolha } from "@/components/marginalia/Estrelas";
import { TelaViva } from "@/components/termino/TelaViva";
import css from "@/components/termino/TelaViva.module.css";
import { abrirCortina } from "@/lib/celebrar";
import { dataDoDia, diaDaData, diaLocal, ontem } from "@/lib/datas";
import { formatos } from "@/lib/formatos";
import { retratoDaConclusao } from "@/lib/leituras";
import type { FormatoLivro, LivroSalvo } from "@/lib/perfil-store";

/** o que a pessoa responde ao registrar uma leitura concluída */
export type Termino = {
  /** ISO; sem data = a pessoa não lembra (ou não quer dizer) quando terminou */
  lidoEm?: string;
  /** a pessoa sabe só o ano (conta no ano, não nos meses) */
  lidoSoAno?: boolean;
  /** a pessoa sabe mês e ano (conta no mês e no ano, não em dias) */
  lidoSoMes?: boolean;
  nota?: number;
  formato?: FormatoLivro;
  iniciadoEm?: string;
  /** é uma nova leitura de um livro já lido: a anterior vai para o histórico */
  releituras?: LivroSalvo["releituras"];
  /** só vem quando a pessoa mexe em quem vê */
  oculto?: boolean;
};

/** o que vai para o livro da estante a partir da resposta (nada é inventado) */
export function dadosDoTermino(t: Termino): Partial<LivroSalvo> {
  return {
    lidoEm: t.lidoEm,
    lidoSoAno: t.lidoSoAno || undefined,
    lidoSoMes: t.lidoSoMes || undefined,
    ...(t.oculto === undefined ? {} : { oculto: t.oculto }),
    ...(t.nota ? { nota: t.nota } : {}),
    ...(t.formato ? { formato: t.formato } : {}),
    ...(t.iniciadoEm ? { iniciadoEm: t.iniciadoEm } : {}),
    ...(t.releituras ? { releituras: t.releituras, iniciadoEm: t.iniciadoEm, nota: t.nota } : {}),
  };
}

type Precisao = "hoje" | "ontem" | "dia" | "mes" | "ano" | "nenhuma";
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const OPCOES: [Precisao, string][] = [["hoje", "hoje"], ["ontem", "ontem"], ["dia", "outro dia"], ["mes", "mês e ano"], ["ano", "só o ano"], ["nenhuma", "não lembro"]];
/** o tempo de ver a estrela acender (e de corrigir um toque errado) antes de guardar */
const RESPIRO = 750;

/**
 * Terminou o livro: a capa, as estrelas e pronto. Tocar na nota já guarda e abre a comemoração;
 * a data e o formato ficam em duas pílulas, para quem quiser mudar. É a mesma em todo o app.
 */
export function PerguntaTermino({
  titulo,
  autor,
  capa,
  inicial: dataInicial,
  notaInicial,
  formatoInicial,
  anterior,
  onConfirmar,
  onCancelar,
}: {
  titulo: string;
  autor?: string;
  capa?: string;
  /** data já salva (ISO), se o livro já tinha sido lido antes */
  inicial?: string;
  notaInicial?: number;
  formatoInicial?: FormatoLivro;
  /** o registro atual do livro na estante (reaproveita início; permite releitura) */
  anterior?: LivroSalvo;
  onConfirmar: (t: Termino) => void;
  onCancelar: () => void;
}) {
  const hoje = diaLocal();
  const anoHoje = Number(hoje.slice(0, 4));
  const jaLido = anterior?.status === "lido";
  const inicial = jaLido ? anterior.lidoEm : dataInicial;
  const [precisao, setPrecisao] = useState<Precisao>(inicial ? (anterior?.lidoSoAno ? "ano" : anterior?.lidoSoMes ? "mes" : "dia") : jaLido ? "nenhuma" : "hoje");
  const [dia, setDia] = useState(diaDaData(inicial) ?? hoje);
  const [mes, setMes] = useState(() => Number((diaDaData(inicial) ?? hoje).slice(5, 7)));
  const [ano, setAno] = useState(() => Number((diaDaData(inicial) ?? hoje).slice(0, 4)));
  const [nota, setNota] = useState(anterior?.nota ?? notaInicial ?? 0);
  const [formato, setFormato] = useState<FormatoLivro | undefined>(formatoInicial ?? anterior?.formato);
  const [inicio, setInicio] = useState(diaDaData(anterior?.status === "lendo" ? anterior.iniciadoEm : undefined) ?? "");
  const [releitura, setReleitura] = useState(false);
  const [oculto, setOculto] = useState(!!anterior?.oculto);
  const [painel, setPainel] = useState<"data" | "formato" | null>(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const teclado = useRef(false);
  const livro = { id: anterior?.id ?? titulo, titulo, autor: autor ?? "", capa };
  useEffect(() => () => clearTimeout(espera.current), []);

  function recusar(motivo: string) {
    setPainel("data");
    setErro(motivo);
  }
  function abrir(qual: "data" | "formato") {
    clearTimeout(espera.current);
    setPainel((p) => (p === qual ? null : qual));
  }
  function darNota(n: number) {
    setNota(n);
    clearTimeout(espera.current);
    // quem corrige um livro já lido, mexe na data ou escolhe pelo teclado guarda no botão
    if (!jaLido && !painel && !teclado.current) espera.current = setTimeout(() => confirmar(n), RESPIRO);
  }

  /** o fim escolhido, como dia (AAAA-MM-DD) para comparar com o início */
  const fimDia = precisao === "hoje" ? hoje : precisao === "ontem" ? ontem() : precisao === "dia" ? dia : precisao === "mes" ? `${ano}-${String(mes).padStart(2, "0")}-01` : precisao === "ano" ? `${ano}-01-01` : null;

  function confirmar(notaDada = nota) {
    clearTimeout(espera.current);
    if (enviando) return;
    if (precisao === "dia" && !dia) return recusar("Escolha a data em que terminou.");
    if (fimDia && fimDia > hoje) return recusar("A data de conclusão não pode estar no futuro.");
    if ((precisao === "mes" || precisao === "ano") && (ano < 1900 || ano > anoHoje)) return recusar(`Informe um ano entre 1900 e ${anoHoje}.`);
    if (inicio && inicio > hoje) return recusar("A data de início não pode estar no futuro.");
    if (inicio && fimDia && precisao !== "mes" && precisao !== "ano" && inicio > fimDia) return recusar("O início precisa ser antes da conclusão.");
    setErro("");
    setEnviando(true);
    // correção de um livro já lido não comemora
    if (!jaLido || releitura) abrirCortina(livro);
    const lidoEm =
      precisao === "nenhuma"
        ? undefined
        : precisao === "ano"
          ? new Date(`${ano}-01-01T12:00:00`).toISOString()
          : precisao === "mes"
            ? new Date(`${ano}-${String(mes).padStart(2, "0")}-01T12:00:00`).toISOString()
            : dataDoDia(fimDia!);
    onConfirmar({
      lidoEm,
      lidoSoAno: precisao === "ano",
      lidoSoMes: precisao === "mes",
      nota: notaDada || undefined,
      formato,
      oculto: oculto === !!anterior?.oculto ? undefined : oculto,
      iniciadoEm: inicio ? dataDoDia(inicio) : undefined,
      // releitura: a leitura anterior vai para o histórico, sem apagar nota nem datas
      releituras:
        jaLido && releitura
          ? [...(anterior!.releituras ?? []), retratoDaConclusao(anterior!)]
          : undefined,
    });
  }

  const nomeDaData =
    precisao === "hoje" ? "hoje" : precisao === "ontem" ? "ontem" : precisao === "nenhuma" ? "não lembro quando" : precisao === "ano" ? String(ano)
      : precisao === "mes" ? `${MESES[mes - 1].slice(0, 3)} de ${ano}`
        : dia ? new Date(`${dia}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short", ...(dia.startsWith(String(anoHoje)) ? {} : { year: "numeric" }) }).replace(/\./g, "") : "que dia?";
  const f = formatos.find((x) => x.id === formato);
  const campo = `${css.campo} h-11 min-w-0 rounded-full px-4 text-[16px]`;
  const pilula = (on: boolean, nome: string, aoTocar: () => void, icone?: string) => (
    <button key={nome} type="button" aria-pressed={on} onClick={aoTocar} className={`${css.veu} flex min-h-11 items-center gap-2 rounded-full px-4 text-[13px] font-semibold`}>{icone ? <Icone d={icone} /> : null}{nome}</button>
  );

  return (
    <TelaViva entra livro={livro} rotulo={`terminei ${titulo}`} aoFechar={onCancelar}>
      <div className="my-auto flex flex-col items-center py-4 text-center">
        <CapaAuto livro={livro} className={`${painel ? "w-20" : "w-[clamp(80px,calc(30dvh-72px),160px)]"} !shadow-[0_20px_34px_-16px_rgba(20,0,10,.75)] transition-[width] duration-200 motion-reduce:transition-none [&>span:last-child]:hidden`} />
        <h2 className="mt-5 line-clamp-3 max-w-[340px] text-[28px] leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">{titulo}</h2>
        {autor ? <p className="mt-1 max-w-[340px] truncate text-[15px]">{autor}</p> : null}
        <div className={`${css.estrelas} mt-6`} onKeyDownCapture={() => { teclado.current = true; }} onPointerDownCapture={() => { teclado.current = false; }}>
          <EstrelasEscolha valor={nota} onMudar={darNota} rotulo="Sua nota" tamanho={44} />
        </div>
        <p className="mt-2 min-h-6 text-[13px]">{nota ? `${nota.toLocaleString("pt-BR")} de 5` : "que nota ele merece?"}</p>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" aria-expanded={painel === "data"} onClick={() => abrir("data")} className={`${css.veu} flex min-h-11 items-center gap-2 rounded-full px-4 text-[13px] font-semibold`}><Icone d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4" />{nomeDaData}<Seta /></button>
          <button type="button" aria-expanded={painel === "formato"} onClick={() => abrir("formato")} className={`${css.veu} flex min-h-11 items-center gap-2 rounded-full px-4 text-[13px] font-semibold`}>{f ? <Icone d={f.icone} /> : null}{f?.nome ?? "como leu?"}<Seta /></button>
          <button type="button" aria-pressed={oculto} onClick={() => { clearTimeout(espera.current); setOculto(!oculto); }} className={`${css.veu} flex min-h-11 items-center gap-2 rounded-full px-4 text-[13px] font-semibold`}><Icone d={oculto ? "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" : "M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"} />{oculto ? "só eu vejo" : "todos veem"}</button>
          {jaLido ? pilula(releitura, "é uma releitura", () => {
            const nova = !releitura;
            setReleitura(nova);
            setPrecisao(nova ? "hoje" : inicial ? anterior?.lidoSoAno ? "ano" : anterior?.lidoSoMes ? "mes" : "dia" : "nenhuma");
            setNota(nova ? 0 : anterior?.nota ?? 0);
            setInicio("");
          }) : null}
        </div>

        {painel === "formato" ? (
          <div role="group" aria-label="como você leu" className="mt-4 flex flex-wrap justify-center gap-2">
            {formatos.map((x) => pilula(formato === x.id, x.nome, () => { setFormato(formato === x.id ? undefined : x.id); setPainel(null); }, x.icone))}
          </div>
        ) : null}
        {painel === "data" ? (
          <div className="mt-4 w-full max-w-[360px]">
            <div role="group" aria-label="quando você terminou" className="flex flex-wrap justify-center gap-2">
              {OPCOES.map(([id, nome]) => pilula(precisao === id, nome, () => { setPrecisao(id); setErro(""); }))}
            </div>
            <div className="mt-3 flex justify-center gap-2">
              {precisao === "dia" ? <input type="date" value={dia} max={hoje} onChange={(e) => setDia(e.target.value)} aria-label="data de conclusão" className={`${campo} w-48 appearance-none`} /> : null}
              {precisao === "mes" ? (
                <select value={mes} onChange={(e) => setMes(Number(e.target.value))} aria-label="mês" className={campo}>
                  {MESES.map((m, i) => <option key={m} value={i + 1} disabled={ano === anoHoje && i + 1 > Number(hoje.slice(5, 7))}>{m}</option>)}
                </select>
              ) : null}
              {precisao === "mes" || precisao === "ano" ? <input type="number" inputMode="numeric" min={1900} max={anoHoje} defaultValue={ano} onChange={(e) => setAno(Number(e.target.value))} aria-label="ano" className={`${campo} w-24 text-center`} /> : null}
            </div>
            {precisao === "nenhuma" ? <p className="text-[13px] leading-snug">entra nos seus lidos, sem contar em nenhum mês nem na meta.</p> : null}
            <label className="mt-3 flex items-center justify-center gap-3 text-[13px]">comecei em<input type="date" value={inicio} max={fimDia && precisao !== "mes" && precisao !== "ano" ? fimDia : hoje} onChange={(e) => setInicio(e.target.value)} className={`${campo} w-44 appearance-none`} /></label>
          </div>
        ) : null}
        {erro ? <p role="alert" className="mt-3 text-[13px] font-semibold">{erro}</p> : null}
        {releitura ? <p className="mt-3 max-w-[320px] text-[13px] leading-snug">a leitura anterior{anterior?.lidoEm ? ` (${new Date(anterior.lidoEm).getFullYear()})` : ""} fica guardada no histórico, com nota e datas.</p> : null}
      </div>
      <button type="button" data-foco onClick={() => confirmar()} disabled={enviando} className={`${nota || painel || jaLido ? css.cheio : ""} min-h-13 w-full flex-none rounded-full text-[15px] font-semibold disabled:opacity-60`}>
        {enviando ? "guardando…" : jaLido && !releitura ? "atualizar leitura" : nota ? "guardar" : "guardar sem nota"}
      </button>
    </TelaViva>
  );
}

function Icone({ d }: { d: string }): ReactNode {
  return <svg aria-hidden className="size-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}
function Seta(): ReactNode {
  return <svg aria-hidden className="size-3 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>;
}
