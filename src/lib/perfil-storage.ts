"use client";

import type { StateStorage } from "zustand/middleware";

// Apenas caches que podem ser reconstruídos, nunca sessão, estante, notas ou rascunhos.
const CACHE_RECRIAVEL = new Set([
  "bookside-cores-capa-v1", "bookside-autorias-v1", "bookside-paises-v1", "bookside-paises-v2", "bookside-paises-v3",
  "bookside-autoria-genero-v1", "bookside-classificacao-v8", "bookside-indicacoes-v3",
]);
const LIMITE = 1024 * 1024;
const DONO = "bookside-perfil-dono";
const DB = "bookside-perfil-local";
const STORE = "perfis";
export const AVISO_ARMAZENAMENTO = "bookside:armazenamento-perfil";
let falhou = false;
let leituraFalhou = false;
export const falhaLeituraPerfil = () => leituraFalhou;
export const PERFIL_LOCAL_GRAVADO = "bookside:perfil-local-gravado";
export const falhaArmazenamentoPerfil = () => falhou;
function avisar(valor: boolean) {
  if (falhou === valor) return;
  falhou = valor;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AVISO_ARMAZENAMENTO));
}
function liberarCaches() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const chave = localStorage.key(i);
      if (chave && (CACHE_RECRIAVEL.has(chave) || chave.startsWith("bookside:curiosidade:wiki:v2:"))) localStorage.removeItem(chave);
    }
  } catch { /* armazenamento bloqueado */ }
}
function gravarLocal(chave: string, valor: string) {
  try { localStorage.setItem(chave, valor); return true; } catch {
    liberarCaches();
    try { localStorage.setItem(chave, valor); return true; } catch { return false; }
  }
}
function dono() {
  try { return localStorage.getItem(DONO); } catch { return null; }
}
type Referencia = { id: string; dono: string | null };
function referencia(valor: string | null): Referencia | null {
  try { return JSON.parse(valor ?? "null")?.indexedDB ?? null; } catch { return null; }
}
function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("armazenamento local bloqueado"));
  });
}
async function operar(modo: IDBTransactionMode, acao: (store: IDBObjectStore) => IDBRequest): Promise<unknown> {
  const db = await abrirBanco();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, modo);
      const req = acao(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error ?? req.error);
    });
  } finally { db.close(); }
}

let versao = 0;
let fila: Promise<void> = Promise.resolve();

/** Mantém o formato legado para perfis pequenos. Para os grandes, grava o JSON completo
 * no IndexedDB antes de substituir a cópia antiga por uma referência curta.
 * A referência carrega o dono para impedir que um rascunho de outra conta seja hidratado.
 */
export const armazenamentoPerfil: StateStorage = {
  getItem(chave) {
    try {
      leituraFalhou = false;
      const valor = localStorage.getItem(chave);
      const ref = referencia(valor);
      if (!ref) return valor;
      if (ref.dono !== dono()) return null;
      return operar("readonly", store => store.get(ref.id)).then(
        v => { if (typeof v === "string") return v; leituraFalhou = true; avisar(true); return null; },
        () => { leituraFalhou = true; avisar(true); return null; },
      );
    } catch { leituraFalhou = true; avisar(true); return null; }
  },
  setItem(chave, valor) {
    if (leituraFalhou) return; // não sobrescreve uma cópia que não conseguimos abrir
    const tentativa = ++versao;
    let anterior: Referencia | null = null;
    try { anterior = referencia(localStorage.getItem(chave)); } catch { /* bloqueado */ }
    const atual = dono();
    if (valor.length <= LIMITE && gravarLocal(chave, valor)) {
      avisar(false);
      if (anterior) fila = fila.then(() => operar("readwrite", s => s.delete(anterior!.id))).then(() => {}, () => {});
      return;
    }
    // Se IndexedDB estiver indisponível, ainda tenta manter a cópia integral em localStorage.
    const ref = anterior && anterior.dono === atual ? anterior : {
      id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2), dono: atual,
    };
    fila = fila.then(async () => {
      if (tentativa !== versao) return;
      try {
        await operar("readwrite", s => s.put(valor, ref.id));
        if (tentativa !== versao || atual !== dono()) return;
        const aparencia = JSON.parse(valor)?.state?.aparencia;
        if (!gravarLocal(chave, JSON.stringify({ indexedDB: ref, state: { aparencia } }))) throw new Error("sem espaço para referência");
        avisar(false);
        if (typeof window !== "undefined") window.dispatchEvent(new Event(PERFIL_LOCAL_GRAVADO));
        if (anterior && anterior.id !== ref.id) await operar("readwrite", s => s.delete(anterior!.id)).catch(() => {});
      } catch {
        if (tentativa !== versao || atual !== dono()) return;
        // Não apaga o último salvamento válido. O store em memória e a nuvem continuam ativos.
        avisar(!gravarLocal(chave, valor));
      }
    });
  },
  removeItem(chave) {
    ++versao;
    try {
      const ref = referencia(localStorage.getItem(chave));
      localStorage.removeItem(chave);
      if (ref) fila = fila.then(() => operar("readwrite", s => s.delete(ref.id))).then(() => {}, () => {});
    } catch { avisar(true); }
  },
};
