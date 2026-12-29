"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { useEffect, useState, type CSSProperties } from "react";
import { AppShell } from "@/components/AppShell";
import { useModoEscuro } from "@/components/Aparencia";
import { useHidratado } from "@/components/PerfilHidratacao";
import { AbaConquistas } from "@/components/conquistas/Conquistas";
import { PerfilEditorial, type AbaDoPerfil } from "@/components/perfil/PerfilEditorial";
import { PublicacoesDoPerfil } from "@/components/perfil/PublicacoesDoPerfil";
import { ResenhasLista } from "@/components/perfil/ResenhasLista";
import { usePerfil } from "@/lib/perfil-store";
import { contagemSeguidores, useConsulta, useMeuId } from "@/lib/social";
import { estanteDoPerfil } from "@/lib/temas";
import { estiloDoPerfil } from "@/lib/tema";

const ABAS: AbaDoPerfil[] = ["geral", "publicacoes", "conquistas", "resenhas"];
const daUrl = (): AbaDoPerfil => {
  const q = new URLSearchParams(window.location.search);
  const a = q.get("aba") as AbaDoPerfil | null;
  if (a && ABAS.includes(a)) return a;
  return "geral";
};

/** o seu perfil: perfil, estantes, jornada e conquistas (cada aba com endereço próprio) */
export default function PerfilPage() {
  const hidratado = useHidratado();
  const p = usePerfil();
  const eu = useMeuId();
  const modoEscuro = useModoEscuro();
  const [aba, setAba] = useState<AbaDoPerfil>("geral");
  // Preserva links antigos da Jornada, incluindo o ano e a seção selecionados.
  useEffect(() => {
    const voltar = () => {
      const q = new URLSearchParams(window.location.search);
      if (q.get("aba") === "caderninho") { window.location.replace("/caderno"); return; }
      // links antigos que apontavam para uma seção da jornada continuam valendo
      if (q.get("aba") === "estantes") { window.location.replace("/estantes"); return; }
      if (q.get("aba") === "jornada" || (!q.has("aba") && (q.has("ano") || q.has("ver")))) {
        if (window.location.hash === "#desafios") { window.location.replace("/juntos?ver=desafios"); return; }
        const secao = q.get("secao");
        q.delete("aba"); q.delete("secao");
        if (secao && secao !== "ano") q.set("aba", secao);
        window.location.replace("/numeros" + (q.size ? "?" + q.toString() : "") + window.location.hash);
        return;
      }
      setAba(daUrl());
    };
    voltar();
    window.addEventListener("popstate", voltar);
    return () => window.removeEventListener("popstate", voltar);
  }, []);
  const numeros = useConsulta(async () => (eu ? contagemSeguidores(eu) : null), [eu]);

  if (!hidratado) return <AppShell aba="perfil"><Carregamento painel texto="abrindo seu perfil…" forma="perfil" /></AppShell>;

  function mudarAba(a: AbaDoPerfil) {
    if (a === "jornada" || a === "estantes") { window.location.assign(a === "jornada" ? "/numeros" : "/estantes"); return; }
    setAba(a);
    window.history.pushState(null, "", a === "geral" ? "/perfil" : `/perfil?aba=${a}`);
  }

  return (
    <AppShell
      aba="perfil"
      className="[&_main]:!bg-[var(--papel,var(--color-creme))]"
      // o papel do tema também cobre o respiro do menu, no fim da página
      style={{ "--papel": (estiloDoPerfil(p.tema, modoEscuro) as Record<string, string> | undefined)?.["--papel"] } as CSSProperties}
    >
      {/* o tema do perfil vale só aqui dentro (a navegação continua institucional) */}
      <div
        style={{ ...estiloDoPerfil(p.tema, modoEscuro), ...estanteDoPerfil(p.estiloEstante, p.tema, modoEscuro).estilo }}
        data-previa-estante={estanteDoPerfil(p.estiloEstante, p.tema, modoEscuro).atributo}
        className="acc-tema flex flex-1 flex-col bg-[var(--papel)] text-[var(--tinta)]"
      >
      <PerfilEditorial
        p={p}
        proprio
        numeros={numeros.dados ?? null}
        aba={aba}
        onAba={mudarAba}
        conteudoAba={{
          publicacoes: eu ? <PublicacoesDoPerfil dono={eu} proprio fixada={p.publicacaoFixada} /> : null,
          resenhas: <ResenhasLista />,
          conquistas: <AbaConquistas livros={p.livros} meta={p.meta} proprio resumo />,
        }}
      />
      </div>
    </AppShell>
  );
}
