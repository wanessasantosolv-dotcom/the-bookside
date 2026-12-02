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
export function subirImagem(dataUrl: string): Promise<string | null> {
  const ja = subidas.get(dataUrl);
  if (ja) return ja;
  const p = (async () => {
    if (!supabase) return null;
    const { data: sessao } = await supabase.auth.getSession();
    const uid = sessao.session?.user.id;
    if (!uid) return null;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
      const caminho = `${uid}/${await resumo(await blob.arrayBuffer())}.${ext}`;
      const { error } = await supabase.storage.from(BUCKET).upload(caminho, blob, { upsert: true, contentType: blob.type || "image/jpeg", cacheControl: "31536000" });
      // já existe (mesmo conteúdo): serve o mesmo link
      if (error && !/exists|duplicate/i.test(error.message)) return null;
      return supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
    } catch {
      return null;
    }
  })();
  subidas.set(dataUrl, p);
  void p.then((r) => r === null && subidas.delete(dataUrl));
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
export async function semEmbutidas<T>(v: T, fundo = 0): Promise<T> {
  if (fundo > 8) return v;
  if (ehEmbutida(v)) return ((await subirImagem(v)) ?? v) as T;
  if (Array.isArray(v)) return (await Promise.all(v.map((x) => semEmbutidas(x, fundo + 1)))) as T;
  if (v && typeof v === "object") {
    if (!temEmbutida(v, fundo)) return v;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) out[k] = await semEmbutidas(x, fundo + 1);
    return out as T;
  }
  return v;
}
