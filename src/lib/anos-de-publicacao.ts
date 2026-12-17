"use client";

import { useEffect, useState } from "react";
import { buscaDoApp, chaveTitulo } from "@/lib/catalogo";
import { generoGenerico, generoRefinadoDe, traduzirGenero } from "@/lib/generos";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

const tentados = new Set<string>();
const mesmaAutoria = (a: string, b: string) => {
  const x = chaveTitulo(a), y = chaveTitulo(b);
  return !x || !y || x.includes(y) || y.includes(x);
};

/** busca o ano e as páginas de um livro no catálogo e guarda; só acerta quando título e autoria batem */
async function descobrir(l: LivroSalvo) {
  try {
    const achados = await buscaDoApp(`${l.titulo} ${l.autor}`.trim());
    const certo = achados.find((r) => (r.ano || r.paginas) && chaveTitulo(r.titulo) === chaveTitulo(l.titulo) && mesmaAutoria(r.autor, l.autor));
    const dados: { ano?: number; paginas?: number } = {};
    if (certo?.ano && !l.ano) dados.ano = certo.ano;
    if (certo?.paginas && !l.paginas) dados.paginas = certo.paginas;
    if (dados.ano || dados.paginas) usePerfil.getState().editarLivro(l, dados, { silenciarProgresso: true });
  } catch { /* sem rede ou sem resultado: tenta de novo na próxima sessão */ }
}

/** 4 buscas por vez, uma única vez por livro; devolve quando acabou */
export async function completarAnosDePublicacao(livros: LivroSalvo[], limite = 60) {
  const fila = livros.filter((l) => (!l.ano || !l.paginas) && !tentados.has(l.id)).slice(0, limite);
  fila.forEach((l) => tentados.add(l.id));
  await Promise.all(Array.from({ length: 4 }, async () => { for (let l = fila.shift(); l; l = fila.shift()) await descobrir(l); }));
}

/** em segundo plano, logo que o perfil carrega: quando a retrospectiva abrir, os anos já estão guardados */
export function iniciarAnosDePublicacao() {
  const t = setTimeout(() => {
    const lidos = usePerfil.getState().livros.filter((l) => l.status === "lido");
    void completarAnosDePublicacao(lidos, 80);
    prepararAnoAtual();
  }, 6000);
  return () => clearTimeout(t);
}

/** na retrospectiva: espera (no máximo 7 segundos) o que falta, para a primeira abertura já sair completa */
export function useAnosDePublicacao(livros: LivroSalvo[], ativo: boolean) {
  const faltam = livros.some((l) => (!l.ano || !l.paginas) && !tentados.has(l.id));
  const [pronto, setPronto] = useState(!faltam);
  useEffect(() => {
    if (!ativo || pronto) return;
    let vivo = true;
    const fim = () => vivo && setPronto(true);
    const limite = setTimeout(fim, 7000);
    void completarAnosDePublicacao(livros).then(() => { clearTimeout(limite); fim(); });
    return () => { vivo = false; clearTimeout(limite); };
    // roda uma vez ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo]);
  return pronto || !ativo;
}

/* ───── o preparo da retrospectiva do ano: só abre com tudo completo ───── */

const generosTentados = new Set<string>();
const faltaDado = (l: LivroSalvo) => (!l.ano || !l.paginas) && !tentados.has(l.id);
const faltaGenero = (l: LivroSalvo) => generoGenerico(l.genero) && !generosTentados.has(l.id);

/** completa anos, páginas e gêneros de todos os livros do ano, sem limite de quantidade, 4 buscas por vez */
async function prepararLivros(livros: LivroSalvo[], progresso: (feitos: number) => void) {
  const dados = livros.filter(faltaDado);
  dados.forEach((l) => tentados.add(l.id));
  const generos = livros.filter(faltaGenero);
  generos.forEach((l) => generosTentados.add(l.id));
  let feitos = 0;
  const avancar = () => progresso(++feitos);
  const filaDados = [...dados];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let l = filaDados.shift(); l; l = filaDados.shift()) { await descobrir(l); avancar(); } }));
  const filaGeneros = [...generos];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let l = filaGeneros.shift(); l; l = filaGeneros.shift()) {
      try {
        const g = await generoRefinadoDe(l);
        if (g && g !== traduzirGenero(l.genero)) usePerfil.getState().editarLivro({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, genero: l.genero }, { genero: g }, { silenciarProgresso: true });
      } catch { /* sem resposta: segue com o gênero que tem */ }
      avancar();
    }
  }));
}

type Preparo = { feitos: number; total: number; promessa: Promise<void>; ouvintes: Set<() => void> };
const preparos = new Map<number, Preparo>();
const doAno = (ano: number) => usePerfil.getState().livros.filter((l) => l.status === "lido" && l.lidoEm?.startsWith(String(ano)));
const faltaAlgo = (ano: number) => doAno(ano).some((l) => faltaDado(l) || faltaGenero(l));

/**
 * Prepara o ano em segundo plano (uma vez só por ano, mesmo que várias telas peçam):
 * completa ano, páginas e gênero dos livros lidos. Repete enquanto chegarem livros novos (uma importação, por exemplo).
 */
export function prepararAno(ano: number): Preparo | null {
  const ativo = preparos.get(ano);
  if (ativo) return ativo;
  if (!faltaAlgo(ano)) return null;
  const p: Preparo = { feitos: 0, total: 0, promessa: Promise.resolve(), ouvintes: new Set() };
  const avisar = () => p.ouvintes.forEach((f) => f());
  p.promessa = (async () => {
    for (let volta = 0; volta < 6 && faltaAlgo(ano); volta++) {
      const livros = doAno(ano);
      p.total += livros.filter(faltaDado).length + livros.filter(faltaGenero).length;
      const antes = p.feitos;
      await prepararLivros(livros, (n) => { p.feitos = antes + n; avisar(); });
    }
  })().finally(() => { preparos.delete(ano); avisar(); });
  preparos.set(ano, p);
  return p;
}

/** o ano de agora, em segundo plano: no começo do app e quando uma importação termina */
export function prepararAnoAtual() {
  void prepararAno(new Date().getFullYear());
}

/**
 * A retrospectiva do ano só abre com cada livro do ano completo (ano, páginas e gênero), para não sair pela metade.
 * Quase sempre o preparo em segundo plano já terminou e abre na hora; se não, mostra o andamento.
 * Livros que o catálogo não conhece contam como feitos: não há mais o que buscar.
 * `abrirAssimMesmo` existe para quem está sem internet e não ficaria preso na espera.
 */
export function usePreparoDoAno(ano: number, ativo: boolean) {
  const [, tique] = useState(0);
  const [liberado, setLiberado] = useState(false);
  const preparo = ativo && !liberado ? prepararAno(ano) : null;
  useEffect(() => {
    if (!preparo) return;
    const f = () => tique((x) => x + 1);
    preparo.ouvintes.add(f);
    return () => { preparo.ouvintes.delete(f); };
  }, [preparo]);
  const pronto = !ativo || liberado || (!preparo && !faltaAlgo(ano));
  return { pronto, feitos: preparo?.feitos ?? 0, total: preparo?.total ?? 0, abrirAssimMesmo: () => setLiberado(true) };
}
