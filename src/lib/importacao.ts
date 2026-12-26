"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { buscarLivros, procurarCapaAFundo, type LivroBusca } from "@/lib/catalogo";
import { identificadorDeBusca, isbnCanonico } from "@/lib/catalogo-identificadores";
import { pausarCelebracoes } from "@/lib/celebrar";
import { isbnConfere } from "@/lib/isbn-confere";
import { capaIndisponivel } from "@/lib/validar-capa";
import { urlCapaCache } from "@/components/CapaLivro";
import { acharLivro, normalizar, pontuar, type EstanteImport, type ItemImport } from "@/lib/importar";
import { usePerfil, type LivroSalvo, type StatusLivro } from "@/lib/perfil-store";
import { semPublicar } from "@/lib/social";

/*
 * Importação de livros em segundo plano.
 * 1. o arquivo vira uma fila (com a estante de origem de cada livro);
 * 2. a fila é buscada em lotes enquanto o app está aberto, em qualquer tela;
 *    o que é encontrado com segurança já entra na estante;
 * 3. o que ficou em dúvida ou não foi encontrado espera a revisão da pessoa;
 * 4. tudo o que a importação mudou pode ser desfeito.
 * Fechar a aba pausa; ao voltar, continua de onde parou (a fila fica salva neste aparelho).
 */

export type EstadoItem = "fila" | "importado" | "mantido" | "revisar" | "nao-achado" | "ignorado";

export type ItemFila = {
  chave: string;
  item: ItemImport;
  estado: EstadoItem;
  /** opções para a revisão (só nos itens em dúvida ou não encontrados) */
  opcoes?: LivroBusca[];
  /** o livro foi achado com segurança (é a primeira opção), mas não tem capa que abra */
  semCapa?: boolean;
  /** a busca de capa falhou em alguma fonte: vale procurar de novo depois */
  buscaIncompleta?: boolean;
  /** o livro na estante depois de importado */
  livroId?: string;
};

export type Importacao = {
  id: string;
  origem: string;
  arquivo?: string;
  /** a conta que começou a importação: outra conta neste aparelho não continua a fila */
  dono: string | null;
  criadaEm: string;
  duplicados: "manter" | "atualizar";
  itens: ItemFila[];
  /** como cada livro estava antes (null = não existia), para desfazer */
  antes: { id: string; livro: LivroSalvo | null }[];
  situacao: "importando" | "concluida" | "desfeita";
  /** a pessoa parou no meio: o que não foi buscado continua em "fila", para retomar */
  interrompida?: boolean;
  /** o aviso de conclusão já foi fechado */
  avisoFechado?: boolean;
};

type Estado = {
  atual: Importacao | null;
  iniciar: (dados: Pick<Importacao, "origem" | "arquivo" | "duplicados"> & { itens: ItemImport[] }) => void;
  mudarItem: (chave: string, dados: Partial<ItemFila>) => void;
  guardarAntes: (id: string, livro: LivroSalvo | null) => void;
  concluir: () => void;
  interromper: () => void;
  retomar: () => void;
  /** volta para a fila os itens escolhidos (ex.: os não achados quando o catálogo estava fora) */
  buscarDeNovo: (chaves: string[]) => void;
  fecharAviso: () => void;
  descartar: () => void;
  desfazer: () => void;
};

export const ESTANTES: { id: EstanteImport; nome: string }[] = [
  { id: "lido", nome: "Lidos" },
  { id: "quero", nome: "Quero ler" },
  { id: "lendo", nome: "Lendo" },
  { id: "abandonado", nome: "Abandonados" },
  { id: "tenho", nome: "Só tenho" },
];

export const estanteDe = (i: ItemImport): EstanteImport => (i.reacao === "abandonei" ? "abandonado" : (i.estante ?? "lido"));

export const useImportacao = create<Estado>()(
  persist(
    (set, get) => ({
      atual: null,
      iniciar: ({ itens, ...dados }) =>
        set({
          atual: {
            ...dados,
            id: Date.now().toString(36),
            dono: usePerfil.getState().email,
            criadaEm: new Date().toISOString(),
            itens: itens.map((item, i) => ({ chave: `${i}-${normalizar(item.titulo).slice(0, 40)}`, item, estado: "fila" })),
            antes: [],
            situacao: "importando",
          },
        }),
      mudarItem: (chave, dados) =>
        set((s) => (s.atual ? { atual: { ...s.atual, itens: s.atual.itens.map((x) => (x.chave === chave ? { ...x, ...dados } : x)) } } : s)),
      guardarAntes: (id, livro) =>
        set((s) => {
          if (!s.atual || s.atual.antes.some((a) => a.id === id)) return s;
          return { atual: { ...s.atual, antes: [...s.atual.antes, { id, livro }] } };
        }),
      concluir: () => set((s) => (s.atual ? { atual: { ...s.atual, situacao: "concluida" } } : s)),
      interromper: () => set((s) => (s.atual?.situacao === "importando" ? { atual: { ...s.atual, situacao: "concluida", interrompida: true } } : s)),
      retomar: () => set((s) => (s.atual?.interrompida ? { atual: { ...s.atual, situacao: "importando", interrompida: false, avisoFechado: false } } : s)),
      buscarDeNovo: (chaves) =>
        set((s) => (s.atual ? { atual: { ...s.atual, situacao: "importando", interrompida: false, itens: s.atual.itens.map((x) => (chaves.includes(x.chave) ? { ...x, estado: "fila", opcoes: undefined, semCapa: undefined } : x)) } } : s)),
      fecharAviso: () => set((s) => (s.atual ? { atual: { ...s.atual, avisoFechado: true } } : s)),
      descartar: () => set({ atual: null }),
      desfazer: () => {
        const imp = get().atual;
        if (!imp) return;
        const perfil = usePerfil.getState();
        const antes = new Map(imp.antes.map((a) => [a.id, a.livro]));
        semPublicar(() => {
          // o que já existia volta ao que era; o que a importação criou sai pelo caminho normal de remoção
          perfil.atualizar({ livros: perfil.livros.map((l) => (antes.get(l.id) ? antes.get(l.id)! : l)) });
          for (const [id, livro] of antes) if (!livro) usePerfil.getState().removerLivro(id);
        });
        set({ atual: { ...imp, situacao: "desfeita", itens: imp.itens.map((x) => ({ ...x, estado: x.estado === "fila" ? "ignorado" : x.estado })) } });
      },
    }),
    {
      name: "bookside-importacao",
      version: 2,
      migrate: (salvo) => {
        const s = salvo as { atual: Importacao | null };
        const imp = s.atual;
        if (!imp || imp.situacao !== "concluida" || imp.interrompida || !imp.itens.some((x) => x.semCapa && x.estado === "revisar")) return s;
        return { ...s, atual: { ...imp, situacao: "importando" as const, itens: imp.itens.map((x) => (x.semCapa && x.estado === "revisar" ? { ...x, estado: "fila" as const, semCapa: undefined, opcoes: undefined } : x)) } };
      },
      // as opções de busca são grandes: só ficam guardadas nos itens que esperam revisão
      partialize: (s) => ({
        atual: s.atual && {
          ...s.atual,
          itens: s.atual.itens.map((x) => (x.estado === "revisar" || x.estado === "nao-achado" ? x : { ...x, opcoes: undefined })),
        },
      }),
    },
  ),
);

export function resumo(imp: Importacao | null) {
  const c = { total: 0, fila: 0, importado: 0, mantido: 0, revisar: 0, naoAchado: 0, ignorado: 0 };
  for (const x of imp?.itens ?? []) {
    c.total++;
    if (x.estado === "fila") c.fila++;
    else if (x.estado === "importado") c.importado++;
    else if (x.estado === "mantido") c.mantido++;
    else if (x.estado === "revisar") c.revisar++;
    else if (x.estado === "nao-achado") c.naoAchado++;
    else c.ignorado++;
  }
  const feitos = c.total - c.fila;
  return { ...c, feitos, pct: c.total ? Math.round((feitos / c.total) * 100) : 0 };
}

// ───────── busca ─────────

/** o livro pedido foi achado com segurança? (ISBN igual, ou título e autoria batendo) */
export async function buscarItem(item: ItemImport): Promise<{ certo?: LivroBusca; opcoes: LivroBusca[] }> {
  const ident = identificadorDeBusca(item.isbn ?? item.asin ?? "");
  if (ident) {
    const porIsbn = await buscarLivros(ident.valor).catch(() => [] as LivroBusca[]);
    const igual = porIsbn.find((l) => ident.tipo === "asin" ? l.asin?.toUpperCase() === ident.valor : !!l.isbn && isbnCanonico(l.isbn) === isbnCanonico(ident.valor));
    // o ISBN do arquivo pode estar errado: só vale se o título conferir
    if (igual && isbnConfere(item, igual)) return { certo: igual, opcoes: [igual] };
  }
  const opcoes = await acharLivro(item);
  const melhor = opcoes[0];
  if (!melhor) return { opcoes };
  const nota = pontuar(item, melhor);
  const segunda = opcoes[1] ? pontuar(item, opcoes[1]) : 0;
  // título igual e autoria batendo (15+); sem autoria no arquivo, título igual e sem empate
  const seguro = item.autor ? nota >= 14 : nota >= 10 && normalizar(melhor.titulo) === normalizar(item.titulo) && segunda < nota;
  return seguro ? { certo: melhor, opcoes } : { opcoes };
}

/** a capa abre de verdade? Tenta pelo cache do app e, se falhar, direto na origem (como a CapaLivro faz) */
async function capaAbre(capa?: string): Promise<boolean> {
  if (!capa) return false;
  const tentar = (src: string) => new Promise<boolean>((ok) => {
    const img = new Image();
    const prazo = setTimeout(() => ok(true), 2500); // na demora, damos como boa
    const fim = (abre: boolean) => { clearTimeout(prazo); ok(abre); };
    img.onload = () => fim(!capaIndisponivel(capa, img.naturalWidth, img.naturalHeight));
    img.onerror = () => fim(false);
    img.src = src;
  });
  const cache = urlCapaCache(capa)!;
  // cache do app e origem ao mesmo tempo: basta uma abrir (antes uma esperava a outra falhar)
  if (cache === capa) return tentar(cache);
  return new Promise<boolean>((ok) => {
    let falhas = 0;
    for (const src of [cache, capa]) void tentar(src).then((abre) => { if (abre) ok(true); else if (++falhas === 2) ok(false); });
  });
}

/** a capa do livro achado: a dele, a de outra edição igual ou a que der para encontrar nas outras fontes */
async function capaPara(item: ItemImport, certo: LivroBusca, opcoes: LivroBusca[]): Promise<{ capa?: string; incompleta?: boolean }> {
  const iguais = opcoes.filter((o) => o.id !== certo.id && normalizar(o.titulo) === normalizar(certo.titulo) && normalizar(o.autor) === normalizar(certo.autor));
  for (const l of [certo, ...iguais]) if (await capaAbre(l.capa)) return { capa: l.capa };
  return procurarCapaAFundo([{ titulo: certo.titulo, autor: certo.autor }, { titulo: item.titulo, autor: item.autor ?? certo.autor }]);
}

// ───────── gravar na estante ─────────

const status: Record<EstanteImport, StatusLivro> = { lido: "lido", quero: "quero", lendo: "lendo", abandonado: "abandonado", tenho: "tenho" };
const iso = (d?: string) => (d ? new Date(`${d}T12:00:00`).toISOString() : undefined);

/**
 * Grava um item na estante. Livro que já está lá: com "manter", não muda nada;
 * com "atualizar", completa com os dados do arquivo (sem apagar o que a pessoa já tinha).
 */
export function gravarItem(item: ItemImport, achado: LivroBusca | undefined, duplicados: Importacao["duplicados"], capa?: string): { id: string; mudou: boolean; antes: LivroSalvo | null } {
  const perfil = usePerfil.getState();
  const titulo = achado?.titulo ?? item.titulo;
  const existente = perfil.livros.find(
    (x) => (achado && x.id === achado.id) || normalizar(x.titulo) === normalizar(titulo) || normalizar(x.titulo) === normalizar(item.titulo),
  );
  if (existente && duplicados === "manter") {
    // nada muda no que a pessoa já tinha; só a marca de que o livro está em casa
    if (!item.tenho || existente.possuido) return { id: existente.id, mudou: false, antes: existente };
    semPublicar(() => perfil.editarLivro({ id: existente.id, titulo: existente.titulo, autor: existente.autor, capa: existente.capa, genero: existente.genero }, { possuido: true }));
    return { id: existente.id, mudou: true, antes: existente };
  }

  const estante = estanteDe(item);
  const base: Pick<LivroSalvo, "id" | "titulo" | "autor" | "capa" | "genero"> = existente
    ? { id: existente.id, titulo: existente.titulo, autor: existente.autor, capa: existente.capa, genero: existente.genero }
    : {
        id: achado?.id ?? `imp-${normalizar(item.titulo).replace(/ /g, "-")}`,
        titulo,
        autor: achado?.autor ?? (item.autor || "Autoria desconhecida"),
        capa: achado?.capa,
        genero: achado?.genero,
      };
  const paginas = item.paginas ?? achado?.paginas ?? existente?.paginas;
  const terminado = estante === "lido" || estante === "abandonado";
  semPublicar(() => {
    // capa escolhida ou enviada na revisão: vale por cima da do catálogo e o app não troca sozinho
    perfil.editarLivro(capa ? { ...base, capa } : base, {
      ...(capa ? { capaEscolhida: true } : {}),
      // "só tenho" não tira um livro da lista em que ele já está
      ...(estante === "tenho" && existente ? { possuido: true } : { status: status[estante] }),
      ...(estante === "lido"
        ? {
            lidoEm: iso(item.lidoEm) ?? (item.lidoAno ? new Date(`${item.lidoAno}-01-01T12:00:00`).toISOString() : existente?.lidoEm),
            lidoSoAno: item.lidoEm ? undefined : item.lidoAno ? true : existente?.lidoSoAno,
            paginaAtual: paginas,
          }
        : {}),
      iniciadoEm: iso(item.iniciadoEm) ?? existente?.iniciadoEm,
      ...(paginas ? { paginas } : {}),
      ...(item.nota && terminado ? { nota: item.nota } : {}),
      ...(item.reacao ? { reacao: item.reacao } : {}),
      ...(item.reacao === "favoritado" ? { amei: true } : {}),
      ...(item.formato ? { formato: item.formato } : {}),
      ...(item.tenho ? { possuido: true } : {}),
      ...(item.notas ? { notas: { personagens: 0, plot: 0, escrita: 0, final: 0, ...item.notas } } : {}),
      ...(item.personagem ? { personagem: item.personagem } : {}),
      ...(item.citacao ? { citacao: item.citacao } : {}),
      ...(item.resenha ? { resenha: item.resenha } : {}),
    });
  });
  return { id: base.id, mudou: true, antes: existente ?? null };
}

// ───────── executor (um só por aba) ─────────

let rodando = false;
const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** quantas buscas ao mesmo tempo: poucas, para não esbarrar no limite do catálogo */
const PARALELAS = 3;

export async function executarFila() {
  if (rodando) return;
  rodando = true;
  pausarCelebracoes(true);
  try {
    for (;;) {
      const imp = useImportacao.getState().atual;
      if (!imp || imp.situacao !== "importando" || !imp.dono || imp.dono !== usePerfil.getState().email) break;
      const proximos = imp.itens.filter((x) => x.estado === "fila").slice(0, PARALELAS);
      if (!proximos.length) {
        useImportacao.getState().concluir();
        break;
      }
      await Promise.all(
        proximos.map(async (x) => {
          // já está na estante e a pessoa quer manter o dela: nem precisa buscar
          if (imp.duplicados === "manter") {
            const ja = usePerfil.getState().livros.find((l) => normalizar(l.titulo) === normalizar(x.item.titulo));
            if (ja) return useImportacao.getState().mudarItem(x.chave, { estado: "mantido", livroId: ja.id });
          }
          // a pessoa já escolheu o livro ou a capa na revisão: entra como ela deixou
          if (x.item.escolhido || x.item.capaEscolhida) {
            const base = x.item.escolhido ?? (await buscarItem(x.item).catch(() => undefined))?.certo;
            const agora = useImportacao.getState();
            if (agora.atual?.id !== imp.id || agora.atual.situacao !== "importando") return;
            const minha = x.item.capaEscolhida;
            const r = gravarItem(x.item, base && { ...base, capa: minha ?? base.capa }, imp.duplicados, minha);
            if (r.mudou) agora.guardarAntes(r.id, r.antes);
            // a imagem já está no livro: não fica repetida na fila guardada no aparelho
            return agora.mudarItem(x.chave, { estado: r.mudou ? "importado" : "mantido", livroId: r.id, item: { ...x.item, capaEscolhida: undefined, escolhido: undefined } });
          }
          const { certo, opcoes } = await buscarItem(x.item).catch(() => ({ certo: undefined, opcoes: [] as LivroBusca[] }));
          const agora = useImportacao.getState();
          if (agora.atual?.id !== imp.id || agora.atual.situacao !== "importando") return;
          if (!certo || (imp.origem === "Planilha ou lista" && !x.item.autor && !x.item.isbn && !x.item.asin)) return agora.mudarItem(x.chave, { estado: opcoes.length ? "revisar" : "nao-achado", opcoes: opcoes.slice(0, 6) });
          // achado sem capa (e sem uma que a pessoa já tenha): procura em tudo antes de pedir revisão
          let achado = certo;
          const naEstante = usePerfil.getState().livros.find((l) => l.id === certo.id || normalizar(l.titulo) === normalizar(certo.titulo));
          if (!naEstante?.capa) {
            const { capa, incompleta } = await capaPara(x.item, certo, opcoes).catch(() => ({ capa: undefined, incompleta: true }));
            if (useImportacao.getState().atual?.id !== imp.id || useImportacao.getState().atual?.situacao !== "importando") return;
            achado = { ...certo, capa };
            if (!capa) return useImportacao.getState().mudarItem(x.chave, { estado: "revisar", semCapa: true, buscaIncompleta: incompleta, opcoes: [achado, ...opcoes.filter((o) => o.id !== certo.id)].slice(0, 6) });
          }
          const r = gravarItem(x.item, achado, imp.duplicados);
          if (r.mudou) agora.guardarAntes(r.id, r.antes);
          agora.mudarItem(x.chave, { estado: r.mudou ? "importado" : "mantido", livroId: r.id, opcoes: undefined });
        }),
      );
      await pausa(80);
    }
  } finally {
    rodando = false;
    // a celebração da última conclusão gravada passa por microtarefa: só depois disso volta ao normal
    setTimeout(() => pausarCelebracoes(false), 50);
  }
}

/** a pessoa escolheu uma opção (ou o próprio texto do arquivo) para um item em revisão */
export function resolverItem(chave: string, escolha: LivroBusca | "como-esta" | "ignorar", capa?: string) {
  const s = useImportacao.getState();
  const imp = s.atual;
  const x = imp?.itens.find((i) => i.chave === chave);
  if (!imp || !x) return;
  if (escolha === "ignorar") return s.mudarItem(chave, { estado: "ignorado", opcoes: undefined });
  pausarCelebracoes(true);
  const r = gravarItem(x.item, escolha === "como-esta" ? undefined : escolha, imp.duplicados, capa);
  setTimeout(() => pausarCelebracoes(false), 50);
  if (r.mudou) s.guardarAntes(r.id, r.antes);
  s.mudarItem(chave, { estado: r.mudou ? "importado" : "mantido", livroId: r.id, opcoes: undefined });
}

