import type { Dados } from "@/components/clube/Conquistas";
import type { Conversa } from "@/components/clube/dadosDasConquistas";
import type { PremioId } from "@/components/clube/retrato";
import type { LivroDoClube, Membro } from "@/lib/clubes";
import type { Pais } from "@/lib/nacionalidade";

export type Grupo = "leituras" | "a gente" | "volta ao mundo";
export type SeloDoClube = {
  id: string;
  grupo: Grupo;
  nome: string;
  como: string;
  /** o que vai no meio do carimbo: um texto curto ou um dos desenhos */
  centro: string;
  desenho?: PremioId;
  cor: string;
  valor: number;
  meta: number;
  ganhou: boolean;
  /** quando o clube conquistou */
  quando?: string;
};

const VERDE = "var(--color-bordo)";
const TIJOLO = "#c9785a";
const AZUL = "#8297d1";
const ROSA = "#c9788d";
const OURO = "#c19a45";

const CONTINENTES: Record<string, string> = Object.fromEntries(
  Object.entries({
    américa: "AR BO BR CA CL CO CR CU DO EC GT HN HT JM MX NI PA PE PR PY SV US UY VE",
    europa: "AT BE BG BY CH CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LT LU LV NL NO PL PT RO RS RU SE SI SK UA",
    ásia: "AF AM CN GE ID IL IN IQ IR JP KR LB MY PH PK PS SA SG SY TH TR TW VN",
    áfrica: "AO CD CI CM CV DZ EG ET GH KE LY MA MG MZ NG RW SD SN SO TN TZ UG ZA ZW",
    oceania: "AU NZ",
  }).flatMap(([continente, codigos]) => codigos.split(" ").map((c) => [c, continente])),
);

const fim = (l: LivroDoClube) => l.encerrado_em ?? l.criado_em;
/** dias entre começar e encerrar; livro do histórico não tem data de verdade */
export function diasDeLeitura(l: LivroDoClube) {
  if (l.livro.historico || !l.iniciado_em || !l.encerrado_em) return null;
  return Math.max(1, Math.round((Date.parse(l.encerrado_em) - Date.parse(l.iniciado_em)) / 86400000));
}

export function calcularSelos(o: {
  clube: { criado_em: string };
  membros: Membro[];
  livros: LivroDoClube[];
  encontros: { quando: string }[];
  d: Dados;
  notas: Map<string, Map<string, number>>;
  paises: Map<string, Pais>;
  conversa: Conversa | null;
}): SeloDoClube[] {
  const lidos = o.livros.filter((l) => l.estado === "lido").sort((a, b) => fim(a).localeCompare(fim(b)));
  const juntas = o.membros.length > 1;
  const passados = o.encontros.map((e) => e.quando).filter((q) => Date.parse(q) <= Date.now()).sort();
  const recados = [...(o.conversa?.recados ?? [])].sort((a, b) => a.criado_em.localeCompare(b.criado_em));
  const selo = (s: Omit<SeloDoClube, "ganhou">): SeloDoClube => {
    const ganhou = s.valor >= s.meta;
    return { ...s, ganhou, quando: ganhou ? s.quando : undefined };
  };
  /** um selo que vem do primeiro livro lido que cumpre a condição */
  const doLivro = (base: Omit<SeloDoClube, "ganhou" | "valor" | "meta" | "quando">, serve: (l: LivroDoClube) => boolean) => {
    const achado = lidos.find(serve);
    return selo({ ...base, valor: achado ? 1 : 0, meta: 1, quando: achado && fim(achado) });
  };
  const livros = (n: number, nome: string, cor: string) =>
    selo({ id: `l${n}`, grupo: "leituras", nome, como: n === 1 ? "terminar o primeiro livro juntas" : `terminar ${n} livros juntas`, centro: String(n), cor, valor: lidos.length, meta: n, quando: lidos[n - 1] && fim(lidos[n - 1]) });

  let soma = 0;
  const cruzou = new Map<number, string>();
  for (const l of lidos) {
    soma += l.livro.paginas ?? 0;
    for (const m of [1000, 5000]) if (soma >= m && !cruzou.has(m)) cruzou.set(m, fim(l));
  }

  // países na ordem em que o clube chegou neles
  const paises: string[] = [];
  const continentes: string[] = [];
  let quandoPaises: string | undefined;
  let quandoContinentes: string | undefined;
  for (const l of lidos) {
    const p = o.paises.get(l.id);
    if (!p) continue;
    const codigo = p.codigo ?? p.nome;
    if (!paises.includes(codigo)) paises.push(codigo);
    const c = CONTINENTES[codigo];
    if (c && !continentes.includes(c)) continentes.push(c);
    if (paises.length === 5) quandoPaises ??= fim(l);
    if (continentes.length === 3) quandoContinentes ??= fim(l);
  }

  return [
    livros(1, "primeira leitura", VERDE),
    livros(5, "cinco livros", TIJOLO),
    livros(10, "dez livros", VERDE),
    livros(25, "vinte e cinco", OURO),
    selo({ id: "p1k", grupo: "leituras", nome: "mil páginas", como: "somar mil páginas juntas", centro: "1k", cor: AZUL, valor: soma, meta: 1000, quando: cruzou.get(1000) }),
    selo({ id: "p5k", grupo: "leituras", nome: "cinco mil páginas", como: "somar 5 mil páginas juntas", centro: "5k", cor: ROSA, valor: soma, meta: 5000, quando: cruzou.get(5000) }),
    doLivro({ id: "calhamaco", grupo: "leituras", nome: "calhamaço", como: "um livro de 500 páginas ou mais", centro: "", desenho: "traca", cor: TIJOLO }, (l) => (l.livro.paginas ?? 0) >= 500),
    doLivro({ id: "maratona", grupo: "leituras", nome: "maratona", como: "um livro em até 10 dias", centro: "", desenho: "foguete", cor: AZUL }, (l) => (diasDeLeitura(l) ?? 99) <= 10),

    doLivro({ id: "todos", grupo: "a gente", nome: "todo mundo leu", como: "uma leitura que todas terminaram", centro: "100%", cor: ROSA }, (l) => juntas && o.d.progresso.filter((p) => p.clube_livro_id === l.id && p.status === "terminei").length >= o.membros.length),
    doLivro({ id: "notas", grupo: "a gente", nome: "todas as notas", como: "um livro com a nota de todas", centro: "★", cor: OURO }, (l) => juntas && (o.notas.get(l.id)?.size ?? 0) >= o.membros.length),
    doLivro({ id: "unanimidade", grupo: "a gente", nome: "unanimidade", como: "todas darem 5 estrelas", centro: "5★", cor: ROSA }, (l) => {
      const n = [...(o.notas.get(l.id)?.values() ?? [])];
      return juntas && n.length >= o.membros.length && n.every((x) => x >= 5);
    }),
    doLivro({ id: "briga", grupo: "a gente", nome: "opiniões fortes", como: "um livro com 2 estrelas de diferença", centro: "≠", cor: TIJOLO }, (l) => {
      const n = [...(o.notas.get(l.id)?.values() ?? [])];
      return n.length > 1 && Math.max(...n) - Math.min(...n) >= 2;
    }),
    selo({ id: "recados", grupo: "a gente", nome: "100 recados", como: "trocar 100 recados", centro: "", desenho: "matraca", cor: AZUL, valor: recados.length, meta: 100, quando: recados[99]?.criado_em }),
    selo({ id: "e1", grupo: "a gente", nome: "primeiro encontro", como: "fazer o primeiro encontro", centro: "1º", cor: VERDE, valor: passados.length, meta: 1, quando: passados[0] }),
    selo({ id: "e5", grupo: "a gente", nome: "cinco encontros", como: "fazer 5 encontros", centro: "5º", cor: TIJOLO, valor: passados.length, meta: 5, quando: passados[4] }),
    selo({ id: "ano", grupo: "a gente", nome: "um ano de clube", como: "completar um ano juntas", centro: "1 ano", cor: VERDE, valor: Math.floor((Date.now() - Date.parse(o.clube.criado_em)) / 86400000), meta: 365, quando: new Date(Date.parse(o.clube.criado_em) + 365 * 86400000).toISOString() }),

    doLivro({ id: "br", grupo: "volta ao mundo", nome: "daqui", como: "ler quem escreve no Brasil", centro: "BR", cor: VERDE }, (l) => o.paises.get(l.id)?.codigo === "BR"),
    selo({ id: "paises5", grupo: "volta ao mundo", nome: "cinco países", como: "autoria de 5 países", centro: "5", cor: TIJOLO, valor: paises.length, meta: 5, quando: quandoPaises }),
    selo({ id: "continentes", grupo: "volta ao mundo", nome: "três continentes", como: "autoria de 3 continentes", centro: "3", cor: OURO, valor: continentes.length, meta: 3, quando: quandoContinentes }),
  ];
}

/** os ganhos do mais novo para o mais antigo, e os que faltam do mais perto para o mais longe */
export function emOrdemDeSelos(lista: SeloDoClube[]) {
  const ganhos = lista.filter((s) => s.ganhou).sort((a, b) => (b.quando ?? "").localeCompare(a.quando ?? ""));
  const faltam = lista.filter((s) => !s.ganhou).sort((a, b) => b.valor / b.meta - a.valor / a.meta);
  return { ganhos, faltam };
}
