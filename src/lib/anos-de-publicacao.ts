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

/**
 * A retrospectiva do ano só abre depois que cada livro do ano foi completado (ano, páginas e gênero),
 * para não sair pela metade. Livros que o catálogo não conhece contam como feitos: não há mais o que buscar.
 * `abrirAssimMesmo` existe para quem está sem internet e não ficaria preso na espera.
 */
export function usePreparoDoAno(livros: LivroSalvo[], ativo: boolean) {
  const total = livros.filter((l) => faltaDado(l)).length + livros.filter((l) => faltaGenero(l)).length;
  const [pronto, setPronto] = useState(total === 0);
  const [feitos, setFeitos] = useState(0);
  const [totalInicial, setTotalInicial] = useState(total);
  useEffect(() => {
    if (!ativo || pronto) return;
    let vivo = true;
    setTotalInicial(total);
    void prepararLivros(livros, (n) => vivo && setFeitos(n)).then(() => vivo && setPronto(true));
    return () => { vivo = false; };
    // roda uma vez ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo]);
  return { pronto: pronto || !ativo, feitos, total: totalInicial, abrirAssimMesmo: () => setPronto(true) };
}
