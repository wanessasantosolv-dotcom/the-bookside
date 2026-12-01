"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useHidratado } from "@/components/PerfilHidratacao";
import { InicioColecao } from "./InicioColecao";
import { direcoesInicio, type DirecaoInicio } from "./DirecaoInicio";
import estilos from "./EditorialContemporaneo.module.css";

export function InicioComparador({ direcao, comparar }: { direcao: DirecaoInicio; comparar: boolean }) {
  const hidratado = useHidratado();
  return (
    <AppShell aba="inicio" className={direcao === "vivo" ? estilos.cascaVivo : undefined}>
      {comparar ? (
        <nav className={estilos.seletor} aria-label="Comparar versões do Início">
          {direcoesInicio.map(({ id, nome }) => (
            <Link scroll={false} key={id} href={`/inicio?visual=${id}`} aria-current={id === direcao ? "page" : undefined}>
              {nome}
            </Link>
          ))}
        </nav>
      ) : null}
      {hidratado ? <InicioColecao direcao={direcao} /> : (
        <p className={estilos.carregando} role="status">Carregando seu Início</p>
      )}
    </AppShell>
  );
}
