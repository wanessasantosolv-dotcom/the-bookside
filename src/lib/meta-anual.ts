"use client";

import { usePerfil } from "@/lib/perfil-store";

/**
 * A meta é de um ano. A do ano em curso fica em `meta`; quando o ano vira, ela é
 * guardada em `metasPorAno` e a do ano novo passa a valer (a escolhida antes, em
 * dezembro; sem escolha, o ano começa sem meta).
 */
export function virarAnoDaMeta(hoje = new Date()) {
  const s = usePerfil.getState();
  if (!s.email) return;
  const ano = hoje.getFullYear();
  if (s.metaAno === ano) return;
  if (s.metaAno == null) return s.atualizar({ metaAno: ano });
  if (s.metaAno > ano) return;
  const metas = { ...(s.metasPorAno ?? {}) };
  if (metas[s.metaAno] === undefined) metas[s.metaAno] = s.meta;
  // quem não escolheu a meta do ano novo começa o ano sem meta
  const nova = metas[ano] !== undefined ? metas[ano] : null;
  s.atualizar({ metasPorAno: metas, meta: nova, metaAno: ano });
}

/** a meta de um ano: a atual, a guardada de um ano passado, ou nenhuma */
export function metaDoAno(p: { meta: number | null; metaAno?: number; metasPorAno?: Record<string, number | null> }, ano: number) {
  if (ano === (p.metaAno ?? new Date().getFullYear())) return p.meta;
  return p.metasPorAno?.[ano] ?? null;
}

/** escolher já a meta do ano que vem: fica guardada e só vale quando o ano virar */
export function definirMetaDoProximoAno(meta: number | null, hoje = new Date()) {
  const s = usePerfil.getState();
  s.atualizar({ metasPorAno: { ...(s.metasPorAno ?? {}), [hoje.getFullYear() + 1]: meta } });
}

/** confirmar a meta do ano em curso (em janeiro) */
export function definirMetaDoAno(meta: number | null, hoje = new Date()) {
  const s = usePerfil.getState();
  const ano = hoje.getFullYear();
  s.atualizar({ meta, metaAno: ano, metasPorAno: { ...(s.metasPorAno ?? {}), [ano]: meta } });
}
