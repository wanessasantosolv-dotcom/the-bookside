import capas from "@/data/capas-curadorias.json";
import { CAPAS_LOCAIS } from "@/data/capas-locais";
import { chaveTitulo } from "@/lib/chave-titulo";
import { corDoLivro } from "@/lib/cores";
import { CURADORIAS, type Curadoria } from "@/lib/curadorias";
import type { LivroCatalogo } from "@/lib/dados";
import { sementesPrateleiras } from "@/lib/sementes-prateleiras";

type Obra = Curadoria["sementes"][number];

const LIMITE = 10;
const edicoes: Record<string, { id?: string; capa: string }> = capas;

export function livroDaObra(obra: Obra): LivroCatalogo {
  const chave = `${chaveTitulo(obra.titulo)}|${chaveTitulo(obra.autor)}`;
  const edicao = edicoes[chave];
  const slug = chave.replaceAll(" ", "-").replace("|", "--");
  const id = edicao?.id ?? `curadoria-${slug}`;
  // capa guardada no app tem prioridade: aparece sem esperar a internet
  const local = CAPAS_LOCAIS.has(slug) ? { capa: `/capas-semana/${slug}.webp` } : undefined;
  return { ...obra, ...edicao, ...local, id, cor: corDoLivro(id) };
}

const tematicos = new Map<string, LivroCatalogo>();
for (const obras of [...CURADORIAS.map((curadoria) => curadoria.sementes), ...Object.values(sementesPrateleiras)]) {
  for (const obra of obras) {
    const livro = livroDaObra(obra);
    if (!tematicos.has(livro.id)) tematicos.set(livro.id, livro);
  }
}

export function livroDeCuradoria(id: string) {
  return tematicos.get(id);
}

export function livrosDaCuradoria(obras: readonly Obra[], excluidos: ReadonlySet<string> = new Set()) {
  const titulos = new Set(excluidos);
  const ids = new Set<string>();
  const livros: LivroCatalogo[] = [];
  for (const obra of obras) {
    const titulo = chaveTitulo(obra.titulo);
    if (titulos.has(titulo)) continue;
    const livro = livroDaObra(obra);
    if (ids.has(livro.id)) continue;
    titulos.add(titulo);
    ids.add(livro.id);
    livros.push(livro);
    if (livros.length === LIMITE) break;
  }
  return livros;
}

/** Vitrine local: embaralha a curadoria já cadastrada, sem consumir APIs. */
export function vitrineDaCuradoria(excluidos: ReadonlySet<string>, limite = 36): LivroCatalogo[] {
  const pool = [...tematicos.values()].filter(l => !!l.capa && !excluidos.has(chaveTitulo(l.titulo)));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const vistos = new Set(excluidos);
  return pool.filter(l => {
    const chave = chaveTitulo(l.titulo);
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  }).slice(0, limite);
}
