"use client";

import { useEffect, useSyncExternalStore } from "react";
import { falhaLeituraPerfil } from "@/lib/perfil-storage";
import { virarAnoDaMeta } from "@/lib/meta-anual";
import { iniciarAnosDePublicacao } from "@/lib/anos-de-publicacao";
import { iniciarCapas } from "@/lib/catalogo";
import { iniciarSincronizacaoClubes } from "@/lib/clubes";
import { preaquecerIndicacoes } from "@/lib/indicacoes";
import { iniciarNuvem, useNuvem } from "@/lib/nuvem";
import { iniciarAtividades } from "@/lib/social";
import { usePerfil } from "@/lib/perfil-store";
import { useTeste } from "@/lib/teste-store";
import { iniciarCartaNoPerfil, selecionarContaEntrelinhas } from "@/lib/entrelinhas-store";
import { supabase } from "@/lib/supabase";

/**
 * O perfil fica salvo no navegador (e, com conta, também no Supabase). Ele só é lido depois que a página monta,
 * para o HTML do servidor e o do navegador começarem iguais.
 */
export function PerfilHidratacao() {
  useEffect(() => {
    let parar = () => {};
    let ativo = true;
    // No modo conectado, só hidrata os testes depois que a sessão foi identificada.
    let donoDosTestes: string | null | undefined;
    const atualizarTestes = () => {
      const { usuario, estado } = useNuvem.getState();
      if (supabase && !usuario && estado === "carregando") return;
      const id = usuario?.id ?? null;
      if (donoDosTestes === id) return;
      donoDosTestes = id;
      selecionarContaEntrelinhas(id);
      useTeste.persist.setOptions({ name: "bookside-teste:transicao" });
      useTeste.getState().recomecar();
      useTeste.persist.setOptions({ name: supabase ? (id ? `bookside-teste:conta:${id}` : "bookside-teste:visitante") : "bookside-teste" });
      void useTeste.persist.rehydrate();
    };
    const pararTestes = useNuvem.subscribe(atualizarTestes);
    atualizarTestes();
    // primeiro o que está no navegador; depois a nuvem (se houver conta) por cima
    void Promise.resolve(usePerfil.persist.rehydrate()).then(() => {
      if (!ativo) return;
      if (falhaLeituraPerfil()) {
        useNuvem.setState({ estado: "erro", erro: "não conseguimos abrir os dados salvos neste aparelho. recarregue a página." });
        return;
      }
      virarAnoDaMeta();
      // depois que a nuvem chega (e em cada volta ao app), confere a virada do ano de novo
      const conferirAno = () => { if (document.visibilityState === "visible") virarAnoDaMeta(); };
      document.addEventListener("visibilitychange", conferirAno);
      const pararAno = usePerfil.subscribe((s, a) => { if (s.email !== a.email || s.metaAno !== a.metaAno) virarAnoDaMeta(); });
      const pararNuvem = iniciarNuvem();
      const pararCapas = iniciarCapas();
      const pararAnos = iniciarAnosDePublicacao();
      const pararAtividades = iniciarAtividades();
      const pararClubes = iniciarSincronizacaoClubes();
      const pararCarta = iniciarCartaNoPerfil();
      // as indicações do "descobrir" ficam prontas antes da pessoa abrir a aba
      const aquecer = setTimeout(preaquecerIndicacoes, 4000);
      parar = () => {
        document.removeEventListener("visibilitychange", conferirAno);
        pararAno();
        clearTimeout(aquecer);
        pararClubes();
        pararCarta();
        pararNuvem();
        pararCapas();
        pararAnos();
        pararAtividades();
      };
    });
    return () => {
      ativo = false;
      parar();
      pararTestes();
    };
  }, []);
  return null;
}

function assinar(aviso: () => void) {
  return usePerfil.persist.onFinishHydration(aviso);
}

/** true quando o perfil salvo já foi carregado. */
export function useHidratado() {
  return useSyncExternalStore(
    assinar,
    () => usePerfil.persist.hasHydrated(),
    () => false,
  );
}
