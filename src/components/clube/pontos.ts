import type { Ficha, LivroDoClube, Membro, Progresso } from "@/lib/clubes";
import { chaveTitulo } from "@/lib/chave-titulo";
import type { LivroSalvo } from "@/lib/perfil-store";

/* Os pontos do ranking: o que acontece no clube e o que cada uma lê por fora, dentro do período. */

export type Periodo = "semana" | "mes" | "ano";
type Feito = { autor: string; criado_em: string };

export type Fontes = {
  recados: Feito[];
  respostas: Feito[];
  reacoes: Feito[];
  presencas: Feito[];
  votos: Feito[];
  /** a estante pública de cada uma */
  estantes: Map<string, LivroSalvo[]>;
};

export type Placar = {
  id: string;
  pontos: number;
  posicao: number;
  dias: number;
  recados: number;
  reacoes: number;
  terminou: number;
  notas: number;
  resenhas: number;
  sugestoes: number;
  encontros: number;
  votos: number;
  sequencia: number;
  calhamacos: number;
};

export const REGRAS: { titulo: string; itens: [string, number, string?][] }[] = [
  {
    titulo: "no clube",
    itens: [
      ["terminar o livro do clube", 50],
      ["dar a nota do livro", 15],
      ["escrever a resenha", 10],
      ["confirmar que vai ao encontro", 10],
      ["sugerir um livro", 10],
      ["mandar um recado", 5, "até 5 por dia"],
      ["votar na próxima leitura", 5, "até 5 por dia"],
      ["responder um recado", 3, "até 5 por dia"],
      ["reagir a um recado", 1, "até 10 por dia"],
    ],
  },
  {
    titulo: "fora do clube",
    itens: [
      ["cada dia lendo", 5],
      ["terminar outro livro", 20],
      ["dar nota a um livro", 5],
      ["escrever resenha", 5],
    ],
  },
  {
    titulo: "bônus",
    itens: [
      ["3 dias seguidos lendo", 10],
      ["7 dias seguidos lendo", 25],
      ["terminar um livro de 500 páginas ou mais", 15],
    ],
  },
];

/** o dia no fuso do aparelho (AAAA-MM-DD) */
export const diaDe = (v: string) => (v.length === 10 ? v : new Date(v).toLocaleDateString("sv-SE"));

export function inicioDo(periodo: Periodo, hoje = new Date()) {
  const d = new Date(hoje.getFullYear(), periodo === "ano" ? 0 : hoje.getMonth(), periodo === "semana" ? hoje.getDate() - ((hoje.getDay() + 6) % 7) : 1);
  return d.toLocaleDateString("sv-SE");
}

export function calcularPlacar(o: { periodo: Periodo; membros: Membro[]; livros: LivroDoClube[]; progresso: Progresso[]; fichas: Ficha[]; fontes: Fontes }): Placar[] {
  const ini = inicioDo(o.periodo);
  const hoje = new Date().toLocaleDateString("sv-SE");
  const vale = (v?: string | null) => {
    if (!v) return false;
    const d = diaDe(v);
    return d >= ini && d <= hoje;
  };
  const porId = new Map(o.livros.map((l) => [l.id, l]));
  const doClube = new Set(o.livros.filter((l) => l.estado !== "sugerido").map((l) => chaveTitulo(l.livro.titulo)));

  const linhas = o.membros.map(({ usuario_id: id }): Placar => {
    const p: Placar = { id, pontos: 0, posicao: 0, dias: 0, recados: 0, reacoes: 0, terminou: 0, notas: 0, resenhas: 0, sugestoes: 0, encontros: 0, votos: 0, sequencia: 0, calhamacos: 0 };
    /** soma o que é dela no período, com o teto por dia */
    const contar = (lista: Feito[], vale_: number, teto = Infinity) => {
      const porDia = new Map<string, number>();
      let total = 0;
      for (const f of lista) {
        if (f.autor !== id || !vale(f.criado_em)) continue;
        total++;
        const dia = diaDe(f.criado_em);
        const n = (porDia.get(dia) ?? 0) + 1;
        porDia.set(dia, n);
        if (n <= teto) p.pontos += vale_;
      }
      return total;
    };
    p.recados = contar(o.fontes.recados, 5, 5) + contar(o.fontes.respostas, 3, 5);
    p.reacoes = contar(o.fontes.reacoes, 1, 10);
    p.encontros = contar(o.fontes.presencas, 10);
    p.votos = contar(o.fontes.votos, 5, 5);

    const terminar = (pontos: number, paginas?: number) => {
      p.terminou++;
      p.pontos += pontos;
      if ((paginas ?? 0) >= 500) {
        p.calhamacos++;
        p.pontos += 15;
      }
    };
    for (const pr of o.progresso) {
      const l = porId.get(pr.clube_livro_id);
      if (pr.usuario_id === id && pr.status === "terminei" && l && !l.livro.historico && vale(pr.atualizado_em)) terminar(50, l.livro.paginas);
    }
    for (const f of o.fichas) {
      if (f.autor !== id || !vale(f.criado_em)) continue;
      if (f.nota) {
        p.notas++;
        p.pontos += 15;
      }
      if (f.texto?.trim()) {
        p.resenhas++;
        p.pontos += 10;
      }
    }
    for (const l of o.livros) {
      if (l.sugerido_por === id && !l.livro.historico && vale(l.criado_em)) {
        p.sugestoes++;
        p.pontos += 10;
      }
    }

    const estante = o.fontes.estantes.get(id) ?? [];
    for (const l of estante) {
      if (doClube.has(chaveTitulo(l.titulo))) continue;
      if (l.status === "lido" && !l.lidoSoAno && !l.lidoSoMes && vale(l.lidoEm)) terminar(20, l.paginas);
      if (!vale(l.fichaEm)) continue;
      if (l.nota) {
        p.notas++;
        p.pontos += 5;
      }
      if (l.resenha?.trim()) {
        p.resenhas++;
        p.pontos += 5;
      }
    }

    // dias lendo (de qualquer livro) e o bônus de cada sequência
    const dias = [...new Set(estante.flatMap((l) => l.diasLeitura ?? []))].sort();
    let seguidos = 0;
    let anterior = 0;
    for (const d of dias) {
      const t = Date.parse(d);
      seguidos = t - anterior === 86400000 ? seguidos + 1 : 1;
      anterior = t;
      if (!vale(d)) continue;
      p.dias++;
      p.pontos += 5;
      p.sequencia = Math.max(p.sequencia, seguidos);
      if (seguidos === 3) p.pontos += 10;
      if (seguidos === 7) p.pontos += 25;
    }
    return p;
  });

  linhas.sort((a, b) => b.pontos - a.pontos);
  linhas.forEach((l, i) => (l.posicao = i && linhas[i - 1].pontos === l.pontos ? linhas[i - 1].posicao : i + 1));
  return linhas;
}
