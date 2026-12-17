"use client";

import { supabase } from "@/lib/supabase";

/*
 * Imagens fora do banco: foto, capas enviadas e imagens de clube iam como base64
 * dentro dos dados (e desciam pela rede a cada leitura). Agora vão para o Storage
 * do Supabase (bucket público "imagens", pasta de cada conta) e os dados guardam só o link.
 * O nome do arquivo é o resumo do conteúdo: a mesma imagem nunca sobe duas vezes
 * e o navegador pode guardar em cache para sempre.
 */

const BUCKET = "imagens";
const ehEmbutida = (v: unknown): v is string => typeof v === "string" && v.startsWith("data:image/");

async function resumo(buf: ArrayBuffer) {
  const h = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const subidas = new Map<string, Promise<string | null>>();

/** sobe uma imagem embutida e devolve o link público (ou null se não deu: o dado fica como estava) */
export async function subirImagem(dataUrl: string, donoEsperado?: string): Promise<string | null> {
  if (!supabase) return null;
  const cliente = supabase;
  const { data: sessao } = await cliente.auth.getSession();
  const uid = sessao.session?.user.id;
  if (!uid || (donoEsperado && donoEsperado !== uid)) return null;
  const chave = `${uid}|${dataUrl}`;
  const ja = subidas.get(chave);
  if (ja) return ja;
  const p = (async () => {
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
      const caminho = `${uid}/${await resumo(await blob.arrayBuffer())}.${ext}`;
      const { data: atual } = await cliente.auth.getSession();
      if (atual.session?.user.id !== uid) return null;
      const { error } = await cliente.storage.from(BUCKET).upload(caminho, blob, { upsert: true, contentType: blob.type || "image/jpeg", cacheControl: "31536000" });
      if (error && !/exists|duplicate/i.test(error.message)) return null;
      return cliente.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
    } catch {
      return null;
    }
  })();
  subidas.set(chave, p);
  void p.then((r) => r === null && subidas.delete(chave));
  return p;
}

/** há alguma imagem embutida em qualquer lugar deste valor? */
export function temEmbutida(v: unknown, fundo = 0): boolean {
  if (fundo > 8) return false;
  if (ehEmbutida(v)) return true;
  if (Array.isArray(v)) return v.some((x) => temEmbutida(x, fundo + 1));
  if (v && typeof v === "object") return Object.values(v).some((x) => temEmbutida(x, fundo + 1));
  return false;
}

/** devolve uma cópia com cada imagem embutida trocada pelo link no Storage (as que não subirem ficam como estão) */
export async function semEmbutidas<T>(v: T, fundo = 0, donoEsperado?: string): Promise<T> {
  if (fundo > 8) return v;
  if (ehEmbutida(v)) return ((await subirImagem(v, donoEsperado)) ?? v) as T;
  if (Array.isArray(v)) return (await Promise.all(v.map((x) => semEmbutidas(x, fundo + 1, donoEsperado)))) as T;
  if (v && typeof v === "object") {
    if (!temEmbutida(v, fundo)) return v;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) out[k] = await semEmbutidas(x, fundo + 1, donoEsperado);
    return out as T;
  }
  return v;
}
