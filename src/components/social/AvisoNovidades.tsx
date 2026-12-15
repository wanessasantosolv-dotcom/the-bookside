"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { usePerfil } from "@/lib/perfil-store";
import { useNuvem } from "@/lib/nuvem";
import { contarNovidades, useMeuId } from "@/lib/social";

/** quantas novidades ainda não vistas (um só contador para o app todo) */
const useContador = create<{ n: number }>(() => ({ n: 0 }));

let ultimaBusca = 0;
let buscando = false;
let versao = 0;
let pendente = false;

async function atualizarContador(desde: string | null, forcar = false) {
  const usuario = useNuvem.getState().usuario?.id;
  if (!usuario) return;
  if (buscando) { if (forcar) pendente = true; return; }
  if (!forcar && Date.now() - ultimaBusca < 60_000) return;
  buscando = true;
  const atual = versao;
  try {
    const n = await contarNovidades(desde);
    if (atual === versao && useNuvem.getState().usuario?.id === usuario) {
      ultimaBusca = Date.now();
      useContador.setState({ n });
    }
  } catch {
    /* sem rede ou sem nuvem: o sininho só não acende */
  } finally {
    buscando = false;
    if (pendente) { pendente = false; void atualizarContador(usePerfil.getState().novidadesVistasEm, true); }
  }
}

/** reconta na hora (depois de responder um convite) */
export const recontarNovidades = () => atualizarContador(usePerfil.getState().novidadesVistasEm, true);

/**
 * Vigia as novidades: a cada 3 minutos com o app na tela, quando o app volta a ficar visível e
 * quando a pessoa abre as novidades. Também põe "(3)" no título da aba do
 * navegador e o número no ícone do app instalado (quando o aparelho deixa).
 */
export function VigiaNovidades() {
  const eu = useMeuId();
  const vistasEm = usePerfil((s) => s.novidadesVistasEm);
  const n = useContador((s) => s.n);

  useEffect(() => {
    versao++;
    ultimaBusca = 0;
    useContador.setState({ n: 0 });
  }, [eu]);

  useEffect(() => {
    versao++;
    if (!eu) {
      pendente = false;
      useContador.setState({ n: 0 });
      return;
    }
    void atualizarContador(vistasEm, true);
    const id = setInterval(() => document.visibilityState === "visible" && void atualizarContador(vistasEm), 180_000);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") void atualizarContador(vistasEm);
    };
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("focus", aoVoltar);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("focus", aoVoltar);
    };
  }, [eu, vistasEm]);

  useEffect(() => {
    const limpo = document.title.replace(/^\(\d+\+?\)\s*/, "");
    document.title = n ? `(${n > 99 ? "99+" : n}) ${limpo}` : limpo;
    const nav = navigator as Navigator & {
      setAppBadge?: (n?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    try {
      if (n) void nav.setAppBadge?.(n)?.catch(() => {});
      else void nav.clearAppBadge?.()?.catch(() => {});
    } catch {
      /* navegador sem suporte */
    }
  }, [n]);

  return null;
}

export function useNovidadesNovas() {
  return useContador((s) => s.n);
}

/** zera o contador na hora (ao abrir a tela de novidades) */
export function zerarNovidades() {
  versao++;
  ultimaBusca = 0;
  pendente = false;
  useContador.setState({ n: 0 });
}

/** a bolinha com o número, por cima de um ícone */
export function SeloNovidades({ className = "" }: { className?: string }) {
  const n = useNovidadesNovas();
  if (!n) return null;
  return (
    <span
      className={`pointer-events-none absolute flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-bordo px-1 text-[10px] leading-none font-bold text-creme ring-2 ring-creme ${className}`}
    >
      {n > 99 ? "99+" : n}
      <span className="sr-only">
        {n === 1 ? " novidade nova" : " novidades novas"}
      </span>
    </span>
  );
}

/** um pontinho discreto, para o menu */
export function PontoNovidades({ className = "" }: { className?: string }) {
  const n = useNovidadesNovas();
  if (!n) return null;
  return (
    <span
      aria-label={`${n} ${n === 1 ? "novidade" : "novidades"}`}
      className={`pointer-events-none absolute size-2 rounded-full bg-bordo ring-2 ring-creme-quente ${className}`}
    />
  );
}
