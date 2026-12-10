"use client";

import { useClube } from "@/components/clube/Contexto";
import { Selo } from "@/components/desafios/Selo";
import { fichasDoClube, progressoDoClube, type Ficha, type LivroDoClube, type Membro, type Progresso } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

/**
 * Ranking e selos do clube. Tudo sai só dos dados do clube (leituras, progresso,
 * fichas e encontros), sem baixar a estante de ninguém.
 */

export type Dados = { progresso: Progresso[]; fichas: Ficha[] };

export function useDadosDoClube() {
  const { livros } = useClube();
  const ids = livros.filter((l) => l.estado !== "sugerido").map((l) => l.id);
  const chave = ids.join();
  const progresso = useConsulta(() => progressoDoClube(ids), [chave]);
  const fichas = useConsulta(() => fichasDoClube(ids), [chave]);
  const dados: Dados | null = progresso.dados && fichas.dados ? { progresso: progresso.dados, fichas: fichas.dados } : null;
  return dados;
}

export type LinhaRanking = { m: Membro; leituras: number; emDia: number; fichas: number; paginas: number; media: number | null; pontos: number; posicao: number };

export const anoDe = (l: LivroDoClube) => new Date(l.encerrado_em ?? l.iniciado_em ?? l.criado_em).getFullYear();

/** pontos: 3 por leitura terminada, +1 se terminou no prazo, 2 por ficha deixada */
export function ranking(membros: Membro[], livros: LivroDoClube[], d: Dados, ano: number | null): LinhaRanking[] {
  const doPeriodo = new Map(livros.filter((l) => l.estado !== "sugerido" && (ano === null || anoDe(l) === ano)).map((l) => [l.id, l]));
  const linhas = membros.map((m) => {
    const minhas = d.progresso.filter((p) => p.usuario_id === m.usuario_id && p.status === "terminei" && doPeriodo.has(p.clube_livro_id));
    const emDia = minhas.filter((p) => {
      const prazo = doPeriodo.get(p.clube_livro_id)?.prazo;
      return prazo && p.atualizado_em.slice(0, 10) <= prazo.slice(0, 10);
    }).length;
    const minhasFichas = d.fichas.filter((f) => f.autor === m.usuario_id && doPeriodo.has(f.clube_livro_id));
    const fichas = minhasFichas.length;
    const paginas = minhas.reduce((t, p) => t + (doPeriodo.get(p.clube_livro_id)?.livro.paginas ?? 0), 0);
    const notas = minhasFichas.map((f) => f.nota).filter((n): n is number => !!n);
    const media = notas.length >= 2 ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
    return { m, leituras: minhas.length, emDia, fichas, paginas, media, pontos: minhas.length * 3 + emDia + fichas * 2, posicao: 0 };
  });
  linhas.sort((a, b) => b.pontos - a.pontos || b.leituras - a.leituras || a.m.entrou_em.localeCompare(b.m.entrou_em));
  let anterior = -1;
  let pos = 0;
  linhas.forEach((l, i) => {
    if (l.pontos !== anterior) pos = i + 1;
    anterior = l.pontos;
    l.posicao = pos;
  });
  return linhas;
}

export type SeloDoClube = {
  id: string;
  nome: string;
  como: string;
  tipo: "livros" | "paginas" | "pilha" | "bingo" | "minutos" | "dias";
  numero?: number;
  rotulo: string;
  cor: string;
  valor: number;
  meta: number;
};

/** os selos coletivos: o que o clube conquista junto */
export function selos(clube: { criado_em: string }, membros: Membro[], livros: LivroDoClube[], encontros: { quando: string }[], d: Dados): SeloDoClube[] {
  const lidos = livros.filter((l) => l.estado === "lido");
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const passados = encontros.filter((e) => Date.parse(e.quando) <= Date.now()).length;
  const todosTerminaram = lidos.some((l) => membros.length > 1 && d.progresso.filter((p) => p.clube_livro_id === l.id && p.status === "terminei").length >= membros.length);
  const todasAsNotas = lidos.some((l) => membros.length > 1 && new Set(d.fichas.filter((f) => f.clube_livro_id === l.id && f.nota).map((f) => f.autor)).size >= membros.length);
  const dias = Math.floor((Date.now() - Date.parse(clube.criado_em)) / 86400000);
  return [
    { id: "l1", nome: "Primeira leitura", como: "Terminar o primeiro livro juntos", tipo: "livros", numero: 1, rotulo: "juntos", cor: "#B8785F", valor: lidos.length, meta: 1 },
    { id: "l5", nome: "Cinco livros", como: "Terminar 5 livros juntos", tipo: "livros", numero: 5, rotulo: "juntos", cor: "#692536", valor: lidos.length, meta: 5 },
    { id: "l10", nome: "Dez livros", como: "Terminar 10 livros juntos", tipo: "livros", numero: 10, rotulo: "juntos", cor: "#59634F", valor: lidos.length, meta: 10 },
    { id: "p1k", nome: "Mil páginas", como: "Somar mil páginas lidas juntos", tipo: "paginas", rotulo: "mil páginas", cor: "#788B96", valor: paginas, meta: 1000 },
    { id: "p5k", nome: "Cinco mil páginas", como: "Somar 5 mil páginas lidas juntos", tipo: "paginas", rotulo: "5 mil páginas", cor: "#692536", valor: paginas, meta: 5000 },
    { id: "todos", nome: "Ninguém ficou para trás", como: "Uma leitura em que todo mundo terminou", tipo: "bingo", rotulo: "todo mundo leu", cor: "#59634F", valor: todosTerminaram ? 1 : 0, meta: 1 },
    { id: "notas", nome: "Todas as notas", como: "Uma leitura em que todo mundo deu nota", tipo: "pilha", rotulo: "todas as notas", cor: "#C6AA70", valor: todasAsNotas ? 1 : 0, meta: 1 },
    { id: "e1", nome: "Primeiro encontro", como: "Fazer o primeiro encontro", tipo: "dias", rotulo: "encontro", cor: "#D3A6A8", valor: passados, meta: 1 },
    { id: "e5", nome: "Cinco encontros", como: "Fazer 5 encontros", tipo: "dias", rotulo: "5 encontros", cor: "#B8785F", valor: passados, meta: 5 },
    { id: "ano", nome: "Um ano de clube", como: "Completar um ano juntos", tipo: "minutos", rotulo: "1 ano de clube", cor: "#692536", valor: dias, meta: 365 },
  ];
}


export function GradeSelos({ lista, compacta }: { lista: SeloDoClube[]; compacta?: boolean }) {
  return (
    <ul className={compacta ? "flex gap-3 overflow-x-auto pb-2" : "grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5"}>
      {lista.map((s) => {
        const ganhou = s.valor >= s.meta;
        return (
          <li key={s.id} className={`flex flex-col items-center text-center ${compacta ? "w-[84px] flex-none" : ""}`}>
            <span className={ganhou ? "" : "opacity-45 grayscale"}>
              <Selo tipo={s.tipo} numero={s.numero} rotulo={s.rotulo} cor={s.cor} estado={ganhou ? "concluido" : "encerrado"} tamanho={compacta ? 60 : 72} />
            </span>
            <span className="mt-1.5 text-[12px] leading-tight font-semibold text-tinta">{s.nome}</span>
            {!compacta ? (
              <span className="mt-0.5 text-[11px] leading-snug text-cinza">
                {ganhou ? "Conquistado" : s.meta > 1 ? `${Math.min(s.valor, s.meta).toLocaleString("pt-BR")} de ${s.meta.toLocaleString("pt-BR")}` : s.como}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
