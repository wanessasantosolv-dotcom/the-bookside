"use client";
import { Caderno } from "@/components/caderno/Caderno";
import type { PreferenciasCaderno } from "@/lib/caderno";
import type { LivroSalvo } from "@/lib/perfil-store";

/** Mesma apresentação do caderno do dono, sem edição nem dados do visitante. */
export function CadernoVisita(visita: { livros: LivroSalvo[]; prefs: PreferenciasCaderno; nome: string; usuario: string; meta?: number }) {
  return <Caderno key={visita.usuario} visita={visita} />;
}
