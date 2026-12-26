import { chaveTitulo } from "@/lib/chave-titulo";
import { edicoesDiferentes } from "@/lib/identidade-livro";
import type { LivroSalvo } from "@/lib/perfil-store";

function chave(livro: LivroSalvo) {
  const autor = chaveTitulo(livro.autor);
  const titulo = chaveTitulo(livro.titulo);
  return autor && autor !== "autoria desconhecida" && titulo ? `${titulo}|${autor}` : null;
}

export function livrosDuplicados(livros: LivroSalvo[]) {
  const grupos = new Map<string, LivroSalvo[]>();
  for (const livro of livros) {
    const id = chave(livro);
    if (!id) continue;
    const grupo = grupos.get(id);
    if (grupo) grupo.push(livro);
    else grupos.set(id, [livro]);
  }
  return [...grupos.values()].map(grupo => grupo.filter(l => grupo.some(outro => l.id !== outro.id && !edicoesDiferentes(l, outro)))).filter(grupo => grupo.length > 1);
}

function unir<T>(...listas: (T[] | undefined)[]) {
  const elementos = listas.flatMap((lista) => lista ?? []);
  return elementos.length ? [...new Map(elementos.map((item) => [JSON.stringify(item), item])).values()] : undefined;
}

const camposPessoais = [
  "formato", "paginaAtual", "lidoEm", "lidoSoAno", "lidoSoMes", "iniciadoEm",
  "nota", "reacao", "paradoEm", "notas", "resenha", "resenhaSpoiler", "anotacao",
  "personagem", "recomendaria", "releria", "citacao", "classificacao",
] as const satisfies readonly (keyof LivroSalvo)[];

const semLeitura = (l: LivroSalvo) => l.status === "quero" || l.status === "tenho";

/** Se as fichas discordam, preserva ambas para revisão da leitora. */
export function unirFichas(primeiro: LivroSalvo, segundo: LivroSalvo): LivroSalvo | undefined {
  if (edicoesDiferentes(primeiro, segundo) || !chave(primeiro) || chave(primeiro) !== chave(segundo) || primeiro.id === segundo.id) return;
  const preenchido = (valor: unknown) => valor !== undefined && valor !== null && valor !== "";
  if (camposPessoais.some((campo) => preenchido(primeiro[campo]) && preenchido(segundo[campo])
    && JSON.stringify(primeiro[campo]) !== JSON.stringify(segundo[campo]))) return;
  if (primeiro.lidoEm && segundo.lidoEm && (!!primeiro.lidoSoAno !== !!segundo.lidoSoAno || !!primeiro.lidoSoMes !== !!segundo.lidoSoMes)) return;
  if (primeiro.status && segundo.status && primeiro.status !== segundo.status
    && !semLeitura(primeiro) && !semLeitura(segundo)) return;
  if (primeiro.capaEscolhida && segundo.capaEscolhida && primeiro.capa !== segundo.capa) return;
  const principal = Object.fromEntries(Object.entries(primeiro).filter(([, valor]) => preenchido(valor))) as LivroSalvo;
  return {
    ...segundo,
    ...principal,
    status: primeiro.status === "tenho" || (primeiro.status === "quero" && segundo.status !== "tenho") ? segundo.status ?? primeiro.status : primeiro.status ?? segundo.status,
    capa: segundo.capaEscolhida ? segundo.capa : primeiro.capa || segundo.capa,
    capaEscolhida: primeiro.capaEscolhida || segundo.capaEscolhida,
    amei: primeiro.amei || segundo.amei,
    resenhaSpoiler: primeiro.resenhaSpoiler || segundo.resenhaSpoiler,
    trechos: unir(primeiro.trechos, segundo.trechos),
    sessoes: unir(primeiro.sessoes, segundo.sessoes),
    releituras: unir(primeiro.releituras, segundo.releituras),
    diasLeitura: unir(primeiro.diasLeitura, segundo.diasLeitura)?.sort(),
    estantes: unir(primeiro.estantes, segundo.estantes),
    categorias: unir(primeiro.categorias, segundo.categorias),
    sensacoes: unir(primeiro.sensacoes, segundo.sensacoes),
    naoAplica: unir(primeiro.naoAplica, segundo.naoAplica),
    idsAlternativos: unir(primeiro.idsAlternativos, segundo.idsAlternativos, [segundo.id]),
    atualizadoEm: new Date().toISOString(),
  };
}
