"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useHidratado } from "@/components/PerfilHidratacao";
import { InicioColecao } from "./InicioColecao";
import { InicioNovo } from "./novo/Inicio";
import { direcoesInicio, type DirecaoInicio } from "./DirecaoInicio";
import estilos from "./EditorialContemporaneo.module.css";

export function InicioComparador({ direcao, comparar }: { direcao: DirecaoInicio; comparar: boolean }) {
  const hidratado = useHidratado();
  return (
    <AppShell aba="inicio">
      {comparar ? (
        <nav className={estilos.seletor} aria-label="Comparar versões do Início">
          {direcoesInicio.map(({ id, nome }) => (
            <Link scroll={false} key={id} href={`/inicio?visual=${id}`} aria-current={id === direcao ? "page" : undefined}>
              {nome}
            </Link>
          ))}
        </nav>
      ) : null}
      {hidratado ? direcao === "vivo" ? <InicioNovo /> : <InicioColecao direcao={direcao} /> : (
        <Carregamento painel texto="abrindo seu início…" forma="inicio"/>
      )}
    </AppShell>
  );
}
