import { media } from "@/lib/clubes";
import { dataDoDia, diaDaData, diaLocal } from "@/lib/datas";
import type { FormatoLivro, LivroSalvo, NotasDetalhe } from "@/lib/perfil-store";

export type Trecho = NonNullable<LivroSalvo["trechos"]>[number];
/** com que certeza a pessoa lembra quando terminou */
export type Quando = "dia" | "mes" | "ano" | "nao";

/** tudo o que a ficha sabe guardar; o resto do app só lê daqui */
export type ValoresDaFicha = {
  nota: number;
  favorito: boolean;
  sensacoes: string[];
  texto: string;
  spoiler: boolean;
  notas: Partial<NotasDetalhe>;
  personagem: string;
  trechos: Trecho[];
  quando: Quando;
  fim: string;
  inicio: string;
  formato?: FormatoLivro;
  recomendaria?: LivroSalvo["recomendaria"];
  releria?: LivroSalvo["releria"];
};

export const fichaVazia: ValoresDaFicha = {
  nota: 0,
  favorito: false,
  sensacoes: [],
  texto: "",
  spoiler: false,
  notas: {},
  personagem: "",
  trechos: [],
  quando: "nao",
  fim: "",
  inicio: "",
};

export const soComNota = (n?: Partial<NotasDetalhe>) => Object.fromEntries(Object.entries(n ?? {}).filter(([, v]) => v)) as Partial<NotasDetalhe>;

/** sem nota geral, vale a média dos aspectos (em meia estrela) */
export const notaFinal = (v: ValoresDaFicha) => v.nota || Math.round((media(Object.values(soComNota(v.notas))) ?? 0) * 2) / 2;

export const temConteudo = (v: ValoresDaFicha) =>
  !!(notaFinal(v) || v.sensacoes.length || v.texto.trim() || v.personagem.trim() || v.trechos.some((t) => t.texto.trim()) || v.recomendaria || v.releria);

export function doLivro(l: LivroSalvo): ValoresDaFicha {
  const naFicha = (l.trechos ?? []).filter((t) => t.naFicha);
  const antigo = l.citacao && !naFicha.some((t) => t.texto === l.citacao) ? [{ texto: l.citacao, naFicha: true } as Trecho] : [];
  const fim = diaDaData(l.status === "abandonado" || l.status === "pausado" ? l.paradoEm : l.lidoEm) ?? "";
  return {
    nota: l.nota ?? 0,
    favorito: !!l.amei,
    sensacoes: l.sensacoes ?? [],
    texto: l.resenha ?? "",
    spoiler: !!l.resenhaSpoiler,
    notas: soComNota(l.notas),
    personagem: l.personagem ?? "",
    trechos: [...antigo, ...naFicha],
    quando: !fim ? "nao" : l.lidoSoAno ? "ano" : l.lidoSoMes ? "mes" : "dia",
    fim,
    inicio: diaDaData(l.iniciadoEm) ?? "",
    formato: l.formato,
    recomendaria: l.recomendaria,
    releria: l.releria,
  };
}

/** o dia guardado para cada precisão (mês fica no dia 1; ano, em 1º de janeiro) */
export const fimDaFicha = (v: ValoresDaFicha) => (v.quando === "nao" || !v.fim ? undefined : v.quando === "ano" ? `${v.fim.slice(0, 4)}-01-01` : v.quando === "mes" ? `${v.fim.slice(0, 7)}-01` : v.fim);

export function erroDeDatas(v: ValoresDaFicha) {
  const hoje = diaLocal();
  const fim = fimDaFicha(v);
  if (fim && (fim > hoje || Number(fim.slice(0, 4)) < 1900)) return "Confira a data em que terminou.";
  if (v.inicio && v.inicio > hoje) return "A data de início não pode estar no futuro.";
  if (v.inicio && fim && v.quando === "dia" && v.inicio > fim) return "O início precisa ser antes do fim.";
  return null;
}

/** os campos da estante a partir da ficha (trechos que saíram da ficha continuam nas anotações) */
export function paraLivro(v: ValoresDaFicha, atual: LivroSalvo | undefined, inicial: ValoresDaFicha): Partial<LivroSalvo> {
  const daFicha = v.trechos.filter((t) => t.texto.trim()).map((t) => ({ ...t, texto: t.texto.trim(), naFicha: true, origem: t.origem ?? ("app" as const) }));
  const textos = new Set([...daFicha, ...inicial.trechos].map((t) => t.texto.trim()));
  const tirados = (atual?.trechos ?? []).filter((t) => t.naFicha && !daFicha.some((x) => x.texto === t.texto.trim())).map((t) => ({ ...t, naFicha: undefined }));
  const outros = (atual?.trechos ?? []).filter((t) => !t.naFicha && !textos.has(t.texto.trim()));
  const notas = soComNota(v.notas);
  const trechos = [...outros, ...tirados, ...daFicha];
  const fim = fimDaFicha(v);
  const parado = atual?.status === "abandonado" || atual?.status === "pausado";
  const mudouFim = v.quando !== inicial.quando || v.fim !== inicial.fim;
  return {
    nota: notaFinal(v) || undefined,
    amei: v.favorito || undefined,
    sensacoes: v.sensacoes.length ? v.sensacoes : undefined,
    resenha: v.texto.trim() || undefined,
    resenhaSpoiler: (v.texto.trim() && v.spoiler) || undefined,
    notas: Object.keys(notas).length ? { personagens: 0, plot: 0, escrita: 0, final: 0, ...notas } : undefined,
    naoAplica: atual?.naoAplica?.filter((c) => !notas[c]),
    personagem: v.personagem.trim() || undefined,
    citacao: daFicha[0]?.texto,
    trechos: trechos.length ? trechos : undefined,
    formato: v.formato,
    recomendaria: v.recomendaria,
    releria: v.releria,
    // sem mexer na data, ela continua exatamente como estava
    ...(v.inicio !== inicial.inicio ? { iniciadoEm: v.inicio ? dataDoDia(v.inicio) : undefined } : {}),
    ...(mudouFim
      ? parado
        ? { paradoEm: fim ? dataDoDia(fim) : undefined }
        : { lidoEm: fim ? dataDoDia(fim) : undefined, lidoSoAno: v.quando === "ano" || undefined, lidoSoMes: v.quando === "mes" || undefined }
      : {}),
  };
}

// ───────── rascunho neste aparelho ─────────

const CHAVE = (id: string) => `bookside-ficha-${id}`;
const CHAVE_ANTIGA = (id: string) => `bookside-marginalia-${id}`;

export function lerRascunho(id: string, base: ValoresDaFicha): ValoresDaFicha | null {
  try {
    const novo = localStorage.getItem(CHAVE(id));
    if (novo) return { ...base, ...(JSON.parse(novo) as Partial<ValoresDaFicha>) };
    const antigo = localStorage.getItem(CHAVE_ANTIGA(id));
    if (!antigo) return null;
    // rascunho da ficha de antes: os mesmos dados, com outros nomes
    const r = JSON.parse(antigo) as Partial<ValoresDaFicha> & { resenha?: string; soAno?: boolean; ano?: number };
    return {
      ...base,
      nota: r.nota ?? base.nota,
      notas: soComNota(r.notas ?? base.notas),
      sensacoes: r.sensacoes ?? base.sensacoes,
      texto: r.resenha ?? base.texto,
      spoiler: r.spoiler ?? base.spoiler,
      personagem: r.personagem ?? base.personagem,
      trechos: r.trechos ?? base.trechos,
      inicio: r.inicio ?? base.inicio,
      formato: r.formato ?? base.formato,
      recomendaria: r.recomendaria ?? base.recomendaria,
      releria: r.releria ?? base.releria,
      ...(r.soAno && r.ano ? { quando: "ano" as const, fim: `${r.ano}-01-01` } : r.fim && r.fim !== base.fim ? { quando: "dia" as const, fim: r.fim } : {}),
    };
  } catch {
    return null;
  }
}
export function guardarRascunho(id: string, v: ValoresDaFicha) {
  try {
    localStorage.setItem(CHAVE(id), JSON.stringify(v));
    localStorage.removeItem(CHAVE_ANTIGA(id));
  } catch {
    /* sem storage: só não há rascunho */
  }
}
export function apagarRascunho(id: string) {
  try {
    localStorage.removeItem(CHAVE(id));
    localStorage.removeItem(CHAVE_ANTIGA(id));
  } catch {
    /* nada */
  }
}
