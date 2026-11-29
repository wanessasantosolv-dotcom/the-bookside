"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { AlternarAparencia } from "@/components/Aparencia";
import { useHidratado } from "@/components/PerfilHidratacao";
import { SeloNovidades } from "@/components/social/AvisoNovidades";
import { useNuvem, nuvemPronta } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { nuvemAtiva } from "@/lib/supabase";
import { DesafiosHome, EntrelinhasHome, EntrePalavras } from "./Edicao";
import { EntreLeitores, JournalTemporario, LendoAgoraHome, MetaDeLeitura, SeusClubes } from "./Secoes";
import estilos from "./propostas.module.css";

const propostas = {
  editorial: "Editorial Modular",
  cromatico: "Minimalismo Cromático",
  expressivo: "Editorial Expressivo",
} as const;

type Proposta = keyof typeof propostas;

const caminhos = {
  buscar: ["/buscar", "Buscar livros"],
  desafios: ["/desafios", "Desafios"],
  clubes: ["/clubes", "Clubes"],
  coread: ["/co-read", "Leituras em conjunto"],
  descobrir: ["/descobrir", "Descobrir"],
  caderno: ["/caderno", "Caderno de leitura"],
  revista: ["/journal", "Revista mensal"],
  pessoas: ["/pessoas", "Encontrar pessoas"],
} as const;

function Atalho({ destino }: { destino: keyof typeof caminhos }) {
  const [href, titulo] = caminhos[destino];
  return (
    <Link href={href} className={estilos.atalho} data-destino={destino}>
      <span>{titulo}</span><span aria-hidden>↗</span>
    </Link>
  );
}

function AtalhosProposta({ variante }: { variante: Proposta }) {
  const ordem = variante === "cromatico"
    ? ["buscar", "desafios", "clubes", "coread", "descobrir", "caderno", "revista", "pessoas"] as const
    : variante === "expressivo"
      ? ["descobrir", "coread", "revista", "pessoas", "buscar"] as const
      : ["descobrir", "coread", "caderno", "revista", "pessoas"] as const;
  return (
    <nav className={estilos.atalhos} aria-label="Acesso rápido">
      {ordem.map((destino) => <Atalho key={destino} destino={destino} />)}
    </nav>
  );
}

function CadernoEditorial() {
  return (
    <Link href="/caderno" className={estilos.capaEditorial}>
      <span className={estilos.capaTexto}>
        <span>Caderno de leitura</span>
        <span>Abrir caderno <span aria-hidden>↗</span></span>
      </span>
      <Image src="/nas-entrelinhas/perguntas/objeto-caderno.png" alt="" width={554} height={563} loading="eager" sizes="(max-width: 767px) 125px, 180px" />
    </Link>
  );
}

function Modulo({ id, children }: { id: string; children: ReactNode }) {
  return <div className={estilos.modulo} data-modulo={id}>{children}</div>;
}

export function PropostasInicio({ variante }: { variante: Proposta }) {
  const hidratado = useHidratado();
  const estado = useNuvem((s) => s.estado);
  const conta = useNuvem((s) => s.usuario);
  const nome = usePerfil((s) => s.nome);
  const pronta = hidratado && !!conta && (estado === "salvo" || nuvemPronta());

  return (
    <div className={estilos.casca} data-proposta={variante}>
      <AppShell aba="inicio">
        <div className={estilos.pagina} data-proposta={variante}>
          <div className={estilos.conteudo}>
            <header className={estilos.controles}>
              <Link href="/inicio" className={estilos.voltar}><span aria-hidden>←</span> Início atual</Link>
              <nav className={estilos.seletor} aria-label="Propostas do Início">
                {(Object.keys(propostas) as Proposta[]).map((id) => (
                  <Link key={id} href={`/inicio/propostas?proposta=${id}`} scroll={false} aria-current={variante === id ? "page" : undefined}>
                    {propostas[id]}
                  </Link>
                ))}
              </nav>
            </header>

            <div className={estilos.topo}>
              <h1>{nome && pronta ? `Olá, ${nome.trim().split(/\s+/)[0]}` : "Início"}</h1>
              <nav aria-label="Conta e novidades" className={estilos.conta}>
                <Link href="/buscar" className={estilos.busca}>Buscar<span className="sr-only"> livros</span></Link>
                <Link href="/novidades" className={estilos.notificacoes} aria-label="Novidades">
                  <SeloNovidades className="right-1 top-1" />
                  <svg aria-hidden width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
                  </svg>
                </Link>
                <AlternarAparencia />
              </nav>
            </div>

            {!nuvemAtiva ? (
              <p className={estilos.estado} role="status">Este Preview precisa estar conectado ao Supabase de homologação para abrir as propostas.</p>
            ) : estado === "erro" && !pronta ? (
              <p className={estilos.estado} role="alert">Não foi possível recuperar o perfil de homologação. Recarregue a página para tentar novamente.</p>
            ) : !pronta ? (
              <div className={estilos.estado} role="status">
                {estado === "sem-conta" ? <Link href="/entrar">Entrar no Bookside</Link> : "Carregando o perfil de homologação…"}
              </div>
            ) : (
              <>
                <div className={estilos.grade}>
                  <Modulo id="leitura"><LendoAgoraHome proposta /></Modulo>
                  {variante === "expressivo" ? <Modulo id="caderno"><CadernoEditorial /></Modulo> : null}
                  <Modulo id="meta"><MetaDeLeitura proposta /></Modulo>
                  {variante === "cromatico" ? <Modulo id="atalhos"><AtalhosProposta variante={variante} /></Modulo> : null}
                  <Modulo id="desafios"><DesafiosHome proposta /></Modulo>
                  <Modulo id="teste"><EntrelinhasHome proposta /></Modulo>
                  <Modulo id="clubes"><SeusClubes limite={variante === "cromatico" ? 2 : 3} proposta /></Modulo>
                  <Modulo id="atividade"><EntreLeitores proposta /></Modulo>
                  {variante !== "cromatico" ? <Modulo id="atalhos"><AtalhosProposta variante={variante} /></Modulo> : null}
                  <Modulo id="revista"><JournalTemporario /></Modulo>
                  <Modulo id="citacao"><EntrePalavras proposta /></Modulo>
                </div>
              </>
            )}
          </div>
        </div>
      </AppShell>
    </div>
  );
}
