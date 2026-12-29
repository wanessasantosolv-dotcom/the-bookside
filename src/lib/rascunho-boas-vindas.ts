"use client";

import type { LivroDaEscolha } from "@/components/boasvindas/livros";
import { definirMetaDoAno, definirMetaDoProximoAno } from "@/lib/meta-anual";
import { usePerfil } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";

/*
 * O que a pessoa escolhe antes de ter conta: o livro, os gostos, a meta. Fica no aparelho e vai junto
 * com o pedido de conta, porque o e-mail de confirmação pode ser aberto em outro navegador.
 */
export type Rascunho = {
  livro?: LivroDaEscolha;
  pagina?: number;
  quero: LivroDaEscolha[];
  gostos: string[];
  meta: number | null;
  /** o que abrir assim que a conta existir */
  depois?: "importar" | "foto";
  nome?: string;
  nascimento?: string;
};
export const RASCUNHO_VAZIO: Rascunho = { quero: [], gostos: [], meta: null };
export const LIMITE_QUERO = 12;
const CHAVE = "bookside-boas-vindas";
const VALE_POR = 7 * 86_400_000;

const texto = (v: unknown, max: number) => (typeof v === "string" && v ? v.slice(0, max) : undefined);
const inteiro = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(max, Math.round(v)) : undefined);
function lerLivro(v: unknown): LivroDaEscolha | undefined {
  const l = (v ?? {}) as Record<string, unknown>;
  const id = texto(l.id, 200), titulo = texto(l.titulo, 300);
  if (!id || !titulo) return undefined;
  const capa = texto(l.capa, 600);
  return { id, titulo, autor: texto(l.autor, 200) ?? "", capa: capa && /^(https:\/\/|\/)/.test(capa) ? capa : undefined, paginas: inteiro(l.paginas, 20000), ano: inteiro(l.ano, 3000), genero: texto(l.genero, 60) };
}
/** só o que tem a forma certa entra: o rascunho pode vir de uma versão antiga do app */
export function lerRascunho(bruto: unknown): Rascunho {
  const r = (bruto ?? {}) as Record<string, unknown>;
  const livro = lerLivro(r.livro);
  const lista = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    livro,
    pagina: livro ? inteiro(r.pagina, livro.paginas ?? 20000) : undefined,
    quero: lista(r.quero).map(lerLivro).filter((l): l is LivroDaEscolha => !!l && l.id !== livro?.id).slice(0, LIMITE_QUERO),
    gostos: lista(r.gostos).map((g) => texto(g, 40)).filter((g): g is string => !!g).slice(0, 12),
    meta: inteiro(r.meta, 999) || null,
    depois: r.depois === "importar" || r.depois === "foto" ? r.depois : undefined,
    nome: texto(r.nome, 80),
    nascimento: texto(r.nascimento, 10),
  };
}

export function rascunhoGuardado(): Rascunho | null {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) ?? "null");
    if (!g || Date.now() - g.em > VALE_POR) return null;
    return lerRascunho(g.dados);
  } catch { return null; }
}
export function guardarRascunho(dados: Rascunho) {
  try { localStorage.setItem(CHAVE, JSON.stringify({ em: Date.now(), dados })); } catch { /* sem armazenamento: segue com o que vai junto da conta */ }
}
/** depois de aplicado, some do aparelho e da conta */
export async function esquecerRascunho() {
  try { localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ }
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user.user_metadata?.rascunho) await supabase.auth.updateUser({ data: { rascunho: null } });
  } catch { /* fica para a próxima; aplicado o cadastro, ninguém mais lê */ }
}

/** em dezembro, a meta escolhida já é a do ano que vem */
export const anoDaMeta = (hoje = new Date()) => hoje.getFullYear() + (hoje.getMonth() === 11 ? 1 : 0);

/** leva as escolhas para o perfil recém-criado */
export function aplicarRascunho(r: Rascunho, hoje = new Date()) {
  const { guardarLivro, atualizar } = usePerfil.getState();
  // cada um entra com a sua hora: o que está sendo lido fica por cima
  for (const l of r.quero) guardarLivro({ ...l, status: "quero" });
  if (r.livro) guardarLivro({ ...r.livro, status: "lendo", iniciadoEm: hoje.toISOString(), ...(r.pagina ? { paginaAtual: r.pagina, unidadeProgresso: "pagina" as const } : {}) });
  if (r.gostos.length) atualizar({ gostos: r.gostos });
  if (r.meta) (anoDaMeta(hoje) > hoje.getFullYear() ? definirMetaDoProximoAno : definirMetaDoAno)(r.meta, hoje);
}
