"use client";

import { create } from "zustand";
import { subirImagem } from "@/lib/armazenamento";
import { chaveTitulo } from "@/lib/chave-titulo";
import { supabase } from "@/lib/supabase";

/*
 * Capas da comunidade: quem acha uma capa melhor sugere, a administração aprova
 * e ela passa a valer para quem tem o livro sem capa ou com a capa automática.
 * Banco: supabase/capas-sugeridas-2026-12-28.sql
 */

/** o mesmo livro em edições diferentes: título sem subtítulo + último nome de quem escreveu */
export function chaveDaCapa(titulo: string, autor?: string) {
  const t = chaveTitulo(titulo.split(/[:(\[]/)[0]);
  const a = autor && !autor.startsWith("autoria") ? (chaveTitulo(autor).split(" ").pop() ?? "") : "";
  return `${t}|${a}`;
}

/** `disponivel` só quando o banco já tem a tabela: antes disso nada muda no app */
export const useCapasDaComunidade = create<{ disponivel: boolean; capas: Record<string, string> }>(() => ({ disponivel: false, capas: {} }));

/** uma imagem que a própria pessoa enviou nunca é trocada */
export const capaEnviada = (capa?: string) => !!capa && (capa.startsWith("data:") || capa.includes("/storage/v1/object/public/imagens/"));

let carregando: Promise<void> | null = null;
const GUARDADAS = "bookside-capas-comunidade-v1";
/** usa as da última visita até a resposta chegar: a capa não troca na frente da pessoa */
let jaUsadas = false;
function usarGuardadas() {
  // uma vez só, marcada antes de avisar: quem escuta as capas volta a chamar esta função
  if (jaUsadas) return;
  jaUsadas = true;
  try {
    const capas = JSON.parse(localStorage.getItem(GUARDADAS) ?? "null");
    if (capas && !useCapasDaComunidade.getState().disponivel) useCapasDaComunidade.setState({ capas });
  } catch { /* sem armazenamento */ }
}

/** as capas aprovadas, uma vez por visita (tenta de novo se ainda não havia sessão) */
export function carregarCapasDaComunidade(): Promise<void> {
  if (!supabase) return Promise.resolve();
  const cliente = supabase;
  usarGuardadas();
  return (carregando ??= (async () => {
    const { data: sessao } = await cliente.auth.getSession();
    if (!sessao.session) throw new Error("sem sessão");
    const { data, error } = await cliente.rpc("capas_aprovadas");
    if (error) throw error;
    const lista = (data ?? []) as { chave: string; url: string }[];
    const capas = Object.fromEntries(lista.map((c) => [c.chave, c.url]));
    const iguais = JSON.stringify(capas) === JSON.stringify(useCapasDaComunidade.getState().capas);
    useCapasDaComunidade.setState(iguais ? { disponivel: true } : { disponivel: true, capas });
    try { localStorage.setItem(GUARDADAS, JSON.stringify(capas)); } catch { /* sem armazenamento */ }
  })().catch(() => {
    carregando = null;
  }));
}

export async function sugerirCapa(livro: { titulo: string; autor: string }, capa: string) {
  if (!supabase) throw new Error("sem conexão");
  const url = capa.startsWith("data:") ? await subirImagem(capa) : capa;
  if (!url?.startsWith("https://")) throw new Error("não deu para enviar a imagem");
  const { error } = await supabase.from("capas_sugeridas").insert({ chave: chaveDaCapa(livro.titulo, livro.autor), titulo: livro.titulo, autor: livro.autor, url });
  // a mesma capa já sugerida não é erro
  if (error && error.code !== "23505") throw error;
}

export async function souAdminDasCapas() {
  if (!supabase) return false;
  const { data } = await supabase.rpc("eh_admin_capas");
  return data === true;
}

export type CapaSugerida = { id: string; titulo: string; autor: string; url: string; usuario?: string };

export async function capasPendentes(): Promise<CapaSugerida[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("capas_sugeridas").select("id,titulo,autor,url,enviado_por").eq("estado", "pendente").order("criado_em").limit(100);
  if (error) throw error;
  const ids = [...new Set((data ?? []).map((c) => c.enviado_por).filter(Boolean))];
  const { data: pessoas } = ids.length ? await supabase.from("perfis_publicos").select("id,usuario").in("id", ids) : { data: [] };
  return (data ?? []).map((c) => ({ id: c.id, titulo: c.titulo, autor: c.autor, url: c.url, usuario: pessoas?.find((p) => p.id === c.enviado_por)?.usuario ?? undefined }));
}

/**
 * Aprovar copia a imagem para a pasta de quem aprova: assim quem sugeriu não
 * consegue trocar o arquivo depois que ele passou a valer para todo mundo.
 */
export async function decidirCapa(c: { id: string; url: string }, aprovar: boolean) {
  if (!supabase) return;
  let url = c.url;
  if (aprovar) {
    const blob = await (await fetch(c.url)).blob();
    const dados = await new Promise<string>((ok, falha) => {
      const leitor = new FileReader();
      leitor.onload = () => ok(leitor.result as string);
      leitor.onerror = falha;
      leitor.readAsDataURL(blob);
    });
    const copia = await subirImagem(dados);
    if (!copia) throw new Error("não deu para copiar a imagem");
    url = copia;
  }
  const { data, error } = await supabase.from("capas_sugeridas").update({ url, estado: aprovar ? "aprovada" : "recusada", decidido_em: new Date().toISOString() }).eq("id", c.id).select("id");
  if (error || !data?.length) throw error ?? new Error("sem permissão");
  carregando = null;
  void carregarCapasDaComunidade();
}
