"use client";

import { AppShell } from "@/components/AppShell";
import { InicioColecao } from "@/components/inicio/InicioColecao";
import { useHidratado } from "@/components/PerfilHidratacao";

/**
 * O início em blocos: leitura atual, meta, desafios, clubes, amigos e as experiências
 * especiais, cada um com cor e lugar fixos. A análise detalhada fica na Jornada.
 */
export default function InicioPage() {
  const hidratado = useHidratado();
  return <AppShell aba="inicio">{hidratado ? <InicioColecao /> : null}</AppShell>;
}
