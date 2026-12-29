"use client";

import type { LivroSalvo } from "@/lib/perfil-store";
import { concluidasNoAno } from "@/lib/leituras";
import { percentualDoLivro, registroDoLivro, rotuloDoProgresso } from "@/lib/progresso-modelo";
import { create } from "zustand";
import type { MomentoMascote } from "@/lib/artes-celebracao";

/*
 * As celebrações do app, num mecanismo só (o componente <Celebracao/> fica no
 * layout raiz). Concluir um livro — em qualquer tela — passa por
 * celebrarTermino, chamado pela própria estante (perfil-store) quando um livro
 * vira "lido" por ação da pessoa. Sincronização da nuvem não passa por aqui.
 */

export type Conquista = { tipo: "meta" | "desafio" | "clube"; titulo: string; detalhe?: string };

export type Celebracao = {
  id: number;
  tipo: "livro" | "meta" | "desafio" | "amei" | "favorito" | "lote" | "inicio" | "progresso";
  titulo: string;
  texto?: string;
  capa?: string;
  autor?: string;
  /** id do livro (avaliar e compartilhar usam o registro já salvo) */
  livroId?: string;
  /** frase editorial principal, conforme o evento */
  chamada?: string;
  /** progresso da meta do ano vigente, calculado depois de salvar */
  meta?: { lidos: number; meta: number; ano: number } | null;
  conquistas?: Conquista[];
  /** "lote": quantos livros entraram de uma vez */
  quantos?: number;
  percentual?: number;
  percentualAnterior?: number;
  marco?: number;
  desafioId?: string;
  desafioMeta?: number;
  desafioUnidade?: string;
  momento?: MomentoMascote;
  variante?: number;
};

/** o livro que acabou de ser guardado, enquanto a comemoração não abre */
export type Cortina = { id: string; titulo: string; autor: string; capa?: string };

type Estado = {
  atual: Celebracao | null;
  cortina: Cortina | null;
  pendentes: Celebracao[];
  celebrar: (c: Omit<Celebracao, "id">) => void;
  fechar: () => void;
};

let sequencia = 0;
const variantes = new Map<string, number>();
export const useCelebracao = create<Estado>((set) => ({
  atual: null,
  cortina: null,
  pendentes: [],
  celebrar: (c) => set((s) => {
    const chave = c.momento ?? c.tipo;
    const variante = variantes.get(chave) ?? 0;
    variantes.set(chave, variante + 1);
    const evento = { ...c, id: ++sequencia, variante };
    return s.atual ? { pendentes: [...s.pendentes, evento] } : { atual: evento, cortina: null };
  }),
  fechar: () => set((s) => ({
    atual: s.pendentes[0] ?? null,
    pendentes: s.pendentes.slice(1),
  })),
}));

let cortinaAberta: ReturnType<typeof setTimeout> | undefined;
/** segura a tela com as cores da capa até a comemoração chegar (ou desiste: nem toda leitura guardada comemora) */
export function abrirCortina(livro: Cortina) {
  if (pausadas) return;
  clearTimeout(cortinaAberta);
  useCelebracao.setState({ cortina: livro });
  cortinaAberta = setTimeout(() => useCelebracao.setState({ cortina: null }), 1200);
}

// o mesmo evento nunca abre duas celebrações (ex.: duas telas reagindo à mesma conclusão)
const recentes = new Map<string, number>();
export const celebrar = (c: Omit<Celebracao, "id">) => {
  const chave = `${c.tipo}|${c.livroId ?? c.desafioId ?? c.titulo}${c.tipo === "progresso" ? `|${c.texto}|${c.percentual}` : ""}`;
  const agora = Date.now();
  if (agora - (recentes.get(chave) ?? -Infinity) < 8000) return;
  for (const [k, em] of recentes) if (agora - em >= 8000) recentes.delete(k);
  recentes.set(chave, agora);
  useCelebracao.getState().celebrar(c);
};

type LivroLido = { id: string; titulo: string; autor?: string; capa?: string; lidoEm?: string; lidoSoAno?: boolean };
type EstadoEstante = { livros: LivroSalvo[]; meta: number | null };

// conclusões que chegam juntas (importação, cadastro em lote) viram uma celebração coletiva
let fila: { livro: LivroLido; estado: EstadoEstante; releitura: boolean; coletivo?: boolean }[] = [];
let espera: ReturnType<typeof setTimeout> | undefined;

/**
 * Terminei um livro. Chamar DEPOIS de salvar. A meta só aparece quando a
 * leitura tem data no ano vigente (sem data ou de outro ano não conta).
 */
let pausadas = false;
/** anos em que a meta já ganhou a própria comemoração: o selo dela não abre uma segunda janela */
export const metasComemoradas = new Set<number>();

/** durante uma importação em segundo plano, as conclusões não viram celebração (o resumo aparece no fim) */
export function pausarCelebracoes(sim: boolean) {
  pausadas = sim;
}

export function celebrarTermino(livro: LivroLido, estado: EstadoEstante, opcoes: { releitura?: boolean; coletivo?: boolean } = {}) {
  if (pausadas) return;
  fila.push({ livro, estado, releitura: !!opcoes.releitura, coletivo: opcoes.coletivo });
  clearTimeout(espera);
  espera = setTimeout(() => {
    const itens = fila;
    fila = [];
    if (itens.length > 2) {
      celebrar({ tipo: "lote", titulo: `${itens.length} livros na estante`, chamada: "Livros registrados", quantos: itens.length, texto: "Registrados como lidos, com as datas que você informou." });
      return;
    }
    for (const { livro: l, estado: e, releitura, coletivo } of itens) {
      const ano = new Date().getFullYear();
      const desteAno = !!l.lidoEm && l.lidoEm.startsWith(String(ano));
      const lidosNoAno = concluidasNoAno(e.livros, ano).length;
      const totalLidos = e.livros.filter((x) => x.status === "lido").length;
      const meta = desteAno && e.meta ? { lidos: lidosNoAno, meta: e.meta, ano } : null;
      const bateu = !!meta && meta.lidos === meta.meta;
      const chamada = bateu ? "Meta alcançada" : releitura ? "Releitura concluída" : totalLidos === 1 ? "Primeira leitura concluída" : "Leitura concluída";
      if (bateu) metasComemoradas.add(ano);
      celebrar({
        tipo: bateu ? "meta" : "livro",
        momento: coletivo && !bateu ? "coletivo" : undefined,
        titulo: l.titulo,
        autor: l.autor,
        capa: l.capa ?? "",
        livroId: l.id,
        chamada,
        meta,
        conquistas: bateu ? [{ tipo: "meta", titulo: "Selo Promessa cumprida", detalhe: `meta de ${ano}` }] : [],
        texto: coletivo ? "você terminou a leitura compartilhada. as outras pessoas continuam no ritmo delas." : !l.lidoEm ? "registrado nos lidos, sem data" : !desteAno ? `lido em ${l.lidoEm.slice(0, 4)}` : undefined,
      });
    }
  }, 350);
}

/** Microcelebrações apenas em ações locais, nunca na hidratação/importação. */
export function celebrarAndamento(antigo: LivroSalvo | undefined, novo: LivroSalvo) {
  if (pausadas || novo.status !== "lendo") return;
  const inicio = antigo?.status !== "lendo" && antigo?.status !== "pausado";
  const antes = antigo && registroDoLivro(antigo);
  const depois = registroDoLivro(novo);
  const avanco = antigo && (novo.unidadeProgresso === "percentual"
    ? antigo.unidadeProgresso === "percentual" && (novo.percentualAtual ?? 0) > (antigo.percentualAtual ?? 0)
    : antes && antigo.unidadeProgresso !== "percentual" && antes.unidade === depois.unidade && depois.valor > antes.valor);
  if (!inicio && !avanco) return;
  const pct = percentualDoLivro(novo);
  const anterior = antigo ? percentualDoLivro(antigo) : null;
  const comparar = !inicio && antigo && (novo.unidadeProgresso === "percentual"
    ? antigo.unidadeProgresso === "percentual"
    : antigo.unidadeProgresso !== "percentual" && antes?.unidade === depois.unidade && antes?.total === depois.total);
  const marco = comparar && anterior !== null && pct !== null
    ? [75, 50, 25].find(m => anterior < m && pct >= m) : undefined;
  const delta = !inicio && avanco && antes ? (novo.unidadeProgresso === "percentual" ? (novo.percentualAtual ?? 0) - (antigo?.percentualAtual ?? 0) : depois.valor - antes.valor) : 0;
  const unidade = novo.unidadeProgresso === "percentual" ? "p.p." : depois.unidade === "pagina" ? (delta === 1 ? "página" : "páginas") : depois.unidade === "capitulo" ? (delta === 1 ? "capítulo" : "capítulos") : (delta === 1 ? "minuto" : "minutos");
  celebrar({ tipo: inicio ? "inicio" : "progresso", titulo: novo.titulo,
    chamada: inicio ? "nova leitura!" : delta > 0 ? `+${delta} ${unidade}` : "progresso registrado!",
    texto: inicio ? "Boa leitura!" : rotuloDoProgresso(novo),
    percentual: pct ?? undefined, percentualAnterior: comparar ? anterior ?? undefined : undefined, marco, livroId: novo.id });
}
