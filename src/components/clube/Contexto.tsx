"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  clube as buscarClube,
  encontrosDe,
  fichasDe,
  livrosDoClube,
  membrosDe,
  organiza,
  porPreferencia,
  progressoDe,
  sincronizarMinhaEstante,
  sorteioDoClube,
  tirarImagensDoClube,
  type Clube,
  type Encontro,
  type Ficha,
  type LivroDoClube,
  type Membro,
  type Progresso,
} from "@/lib/clubes";
import { useMeuId } from "@/lib/social";

/**
 * As fases de um ciclo de leitura do clube:
 *  escolher → lendo → encontro → fechar → (escolher de novo)
 * Tudo sai dos dados que já existem: livro da vez, encontro marcado e data.
 */
/** primeiro nome como a pessoa escreveu (com acento e maiúscula), para mostrar na tela */
export const nomeCurto = (t?: string | null) => (t ?? "").trim().split(/\s+/)[0] ?? "";

export type Fase = "escolher" | "lendo" | "encontro" | "fechar";
export const fases: { id: Fase; nome: string }[] = [
  { id: "escolher", nome: "Escolher" },
  { id: "lendo", nome: "Lendo" },
  { id: "encontro", nome: "Encontro" },
  { id: "fechar", nome: "Fechar" },
];

/** como o clube escolhe a próxima leitura */
export type Jeito = "votacao" | "moderacao" | "sorteio" | "rodizio";
export const jeitoDe = (c: Pick<Clube, "escolha">): Jeito => (c.escolha === "votacao" || c.escolha === "sorteio" || c.escolha === "rodizio" ? c.escolha : "moderacao");

/**
 * Rodízio: uma pessoa por vez escolhe o livro, numa ordem que o clube combina
 * (metas.rodizio, os ids na ordem; quem entrou depois vai para o fim). A escolha
 * de cada pessoa é a primeira sugestão na ordem de preferência dela, então dá para saber os próximos.
 */
export type Rodizio = { ordem: Membro[]; vez: Membro | null; lendo: Membro | null; escolhas: Map<string, LivroDoClube> };
export function rodizioDe(c: Pick<Clube, "metas">, membros: Membro[], livros: LivroDoClube[]): Rodizio {
  const salva = ((c.metas as { rodizio?: string[] } | null | undefined)?.rodizio ?? []).filter((id) => membros.some((m) => m.usuario_id === id));
  const resto = [...membros].filter((m) => !salva.includes(m.usuario_id)).sort((a, b) => a.entrou_em.localeCompare(b.entrou_em));
  const ordem = [...salva.map((id) => membros.find((m) => m.usuario_id === id)!), ...resto];
  const ultima = livros
    .filter((l) => l.estado !== "sugerido" && !l.livro.historico)
    .sort((a, b) => (b.iniciado_em ?? b.criado_em).localeCompare(a.iniciado_em ?? a.criado_em))[0];
  const i = ultima ? ordem.findIndex((m) => m.usuario_id === ultima.sugerido_por) : -1;
  const escolhas = new Map<string, LivroDoClube>();
  for (const l of livros.filter((x) => x.estado === "sugerido").sort(porPreferencia))
    if (l.sugerido_por && !escolhas.has(l.sugerido_por)) escolhas.set(l.sugerido_por, l);
  return {
    ordem,
    vez: ordem.length ? ordem[(i + 1) % ordem.length] : null,
    lendo: ultima?.estado === "lendo" && i >= 0 ? ordem[i] : null,
    escolhas,
  };
}
/** se o clube se encontra: sempre (encontro é fase), às vezes (opcional) ou nunca (só lê junto) */
export type ModoEncontro = "sempre" | "as_vezes" | "nunca";
export const modoEncontroDe = (c: Pick<Clube, "metas">): ModoEncontro => {
  const v = (c.metas as { encontros?: string } | null | undefined)?.encontros;
  return v === "sempre" || v === "nunca" ? v : "as_vezes";
};
/** a votação tem um momento de abrir: antes disso o clube só sugere */
export type EstadoVotacao = { aberta: boolean; desde: string | null; ate: string | null; encerrada: boolean };
export function votacaoDe(c: Pick<Clube, "metas">, sugeridos: LivroDoClube[]): EstadoVotacao {
  const v = (c.metas as { votacao?: { aberta?: boolean; desde?: string; ate?: string | null; encerrada?: boolean } | null } | null | undefined)?.votacao;
  if (v) return { aberta: !!v.aberta, desde: v.desde ?? null, ate: v.ate ?? null, encerrada: !!v.encerrada };
  // clubes de antes: se já há votos, a votação está aberta
  return { aberta: sugeridos.some((l) => l.votos.length > 0), desde: null, ate: null, encerrada: false };
}
/** muda uma chave das metas do clube sem perder as outras */
export const metasCom = (c: Pick<Clube, "metas">, chave: string, valor: unknown) => ({ ...((c.metas as Record<string, unknown> | null) ?? {}), [chave]: valor });

/** as fases que aparecem: o encontro só entra quando é fase do clube ou quando há um marcado */
export const fasesVisiveis = (modo: ModoEncontro, temEncontro: boolean) => (modo === "sempre" || temEncontro ? fases : fases.filter((f) => f.id !== "encontro"));

/** como o jeito é guardado no banco (coluna clubes.escolha) */
export const escolhaDoJeito = (j: Jeito) => (j === "moderacao" ? "moderadora" : j);

export function faseDo(lendo: LivroDoClube | null, encontros: Encontro[], agora = Date.now()): { fase: Fase; encontro: Encontro | null } {
  if (!lendo) return { fase: "escolher", encontro: null };
  const desde = Date.parse(lendo.iniciado_em ?? lendo.criado_em);
  const daLeitura = encontros
    .filter((e) => Date.parse(e.quando) >= desde - 86400000)
    .sort((a, b) => Date.parse(a.quando) - Date.parse(b.quando));
  const proximo = daLeitura.find((e) => Date.parse(e.quando) + 3 * 3600000 > agora) ?? null;
  if (proximo) return { fase: "encontro", encontro: proximo };
  const passado = daLeitura.filter((e) => Date.parse(e.quando) + 3 * 3600000 <= agora).pop() ?? null;
  if (passado) return { fase: "fechar", encontro: passado };
  return { fase: "lendo", encontro: null };
}

/** com quantos dias de antecedência o encontro marcado vira a fase do clube */
const DIAS_ANTES_DO_ENCONTRO = 3;

type Valor = {
  clube: Clube;
  membros: Membro[];
  livros: LivroDoClube[];
  encontros: Encontro[];
  lendo: LivroDoClube | null;
  sugeridos: LivroDoClube[];
  lidos: LivroDoClube[];
  progresso: Progresso[];
  fichasDaVez: Ficha[];
  fase: Fase;
  encontro: Encontro | null;
  jeito: Jeito;
  rodizio: Rodizio;
  modoEncontro: ModoEncontro;
  votacao: EstadoVotacao;
  fasesDoClube: { id: Fase; nome: string }[];
  eu: string | null;
  organizo: boolean;
  souMembro: boolean;
  recarregar: () => void;
};

const Ctx = createContext<Valor | null>(null);

export function useClube() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useClube fora do clube");
  return v;
}

type Dados = { clube: Clube | null; membros: Membro[]; livros: LivroDoClube[]; encontros: Encontro[]; progresso: Progresso[]; fichasDaVez: Ficha[] };

export function ClubeProvedor({ id, children }: { id: string; children: ReactNode }) {
  const eu = useMeuId();
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState(false);
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const [c, membros, livros, encontros] = await Promise.all([
          buscarClube(id),
          membrosDe(id),
          livrosDoClube(id),
          encontrosDe(id).catch(() => [] as Encontro[]),
        ]);
        const lendo = livros.find((l) => l.estado === "lendo") ?? null;
        const [progresso, fichasDaVez] = lendo
          ? await Promise.all([progressoDe(lendo.id).catch(() => [] as Progresso[]), fichasDe(lendo.id).catch(() => [] as Ficha[])])
          : [[] as Progresso[], [] as Ficha[]];
        if (vivo) {
          setDados({ clube: c, membros, livros, encontros, progresso, fichasDaVez });
          setErro(false);
        }
      } catch {
        if (vivo) setErro(true);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [id, versao]);

  // Enquanto a escolha por sorteio está aberta, todos os membros recebem a mesma rodada.
  const acompanhandoSorteio = dados?.clube?.escolha === "sorteio" && !dados.livros.some(l => l.estado === "lendo");
  const sorteioVisto = JSON.stringify((dados?.clube?.metas as { sorteioAtual?: unknown } | null | undefined)?.sorteioAtual ?? null);
  useEffect(() => {
    if (!acompanhandoSorteio || !eu) return;
    let vivo = true;
    let voltas = 0;
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      // a cada 21 s vem tudo (sugestões novas, quem entrou); entre uma e outra, só pergunta se a roleta girou
      if (++voltas % 7 === 0) return recarregar();
      sorteioDoClube(id).then((s) => { if (vivo && JSON.stringify(s) !== sorteioVisto) recarregar(); }, () => {});
    }, 3000);
    return () => { vivo = false; clearInterval(timer); };
  }, [acompanhandoSorteio, eu, id, recarregar, sorteioVisto]);
  const lendoId = dados?.livros.find((l) => l.estado === "lendo")?.id;
  const membroLocal = !!dados?.membros.some((m) => m.usuario_id === eu);
  useEffect(() => { if (lendoId && membroLocal) void sincronizarMinhaEstante(true); }, [lendoId, membroLocal]);

  const valor = useMemo<Valor | null>(() => {
    if (!dados?.clube) return null;
    const { clube, membros, livros, encontros } = dados;
    const lendo = livros.find((l) => l.estado === "lendo") ?? null;
    const lidos = livros
      .filter((l) => l.estado === "lido")
      .sort((a, b) => Date.parse(b.encerrado_em ?? b.criado_em) - Date.parse(a.encerrado_em ?? a.criado_em));
    const sugeridos = livros
      .filter((l) => l.estado === "sugerido")
      .sort((a, b) => b.votos.length - a.votos.length || Date.parse(a.criado_em) - Date.parse(b.criado_em));
    const papel = membros.find((m) => m.usuario_id === eu)?.papel;
    const modoEncontro = modoEncontroDe(clube);
    const base = faseDo(lendo, modoEncontro === "nunca" ? [] : encontros);
    let fase = base.fase;
    const encontro = base.encontro;
    if (lendo && (fase === "lendo" || fase === "encontro")) {
      const hoje = new Date();
      const prazoPassou = !!lendo.prazo && lendo.prazo.slice(0, 10) < `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
      const doClube = dados.progresso.filter((p) => membros.some((m) => m.usuario_id === p.usuario_id));
      const todosTerminaram = membros.length > 0 && doClube.filter((p) => p.status === "terminei").length >= membros.length;
      if (encontro) {
        // marcar a data não tira o clube da leitura: o encontro vira a fase quando está perto ou quando todo mundo terminou
        const perto = Date.parse(encontro.quando) - hoje.getTime() <= DIAS_ANTES_DO_ENCONTRO * 86400000;
        fase = perto || todosTerminaram ? "encontro" : "lendo";
      } else if (modoEncontro !== "sempre" && (prazoPassou || todosTerminaram)) {
        // sem encontro, a leitura vai para "fechar" quando o prazo passa ou todo mundo termina
        fase = "fechar";
      }
    }
    return {
      ...dados,
      clube,
      lendo,
      lidos,
      sugeridos,
      fase,
      encontro,
      jeito: jeitoDe(clube),
      rodizio: rodizioDe(clube, membros, livros),
      modoEncontro,
      votacao: votacaoDe(clube, sugeridos),
      fasesDoClube: fasesVisiveis(modoEncontro, !!encontro),
      eu,
      organizo: organiza(papel) || clube.criado_por === eu,
      souMembro: !!papel,
      recarregar,
    };
  }, [dados, eu, recarregar]);

  // imagens antigas embutidas saem para o Storage quando quem organiza abre o clube
  useEffect(() => {
    if (valor?.organizo) void tirarImagensDoClube(valor.clube).catch(() => {});
  }, [valor?.organizo, valor?.clube]);

  if (erro && !dados)
    return (
      <div className="px-6 py-16 text-center">
        <p className="font-revista text-2xl text-ameixa">Não deu para abrir o clube</p>
        <p className="mt-2 text-sm text-cinza">Confira sua conexão e tente de novo.</p>
        <button type="button" onClick={recarregar} className="mt-5 min-h-11 rounded-pill bg-bordo px-6 text-sm font-semibold text-creme">
          Tentar de novo
        </button>
      </div>
    );
  if (!dados) return <Carregamento painel texto="abrindo o clube…" forma="inicio" className="min-h-[60vh]"/>;
  if (!valor)
    return (
      <div className="px-6 py-16 text-center">
        <p className="font-revista text-2xl text-ameixa">Clube não encontrado</p>
        <p className="mt-2 text-sm text-cinza">Talvez o link esteja errado ou você não faça mais parte dele.</p>
      </div>
    );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
