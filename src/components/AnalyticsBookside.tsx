"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { usePerfil } from "@/lib/perfil-store";
import { useNuvem } from "@/lib/nuvem";
import { analyticsPermitido, enviarAnalyticsPendente, MUDANCA_ANALYTICS, PREFERENCIA_ANALYTICS, registrarAnalytics, telaAnalytics } from "@/lib/analytics";

export function AnalyticsBookside() {
  const pathname = usePathname();
  const usuario = useNuvem(s => s.usuario?.id);
  const estado = useNuvem(s => s.estado);
  const [permitido, setPermitido] = useState(false);
  const caminho = useRef(pathname);
  const atualizarTela = useRef<() => void>(() => {});
  useEffect(() => {
    caminho.current = pathname;
    atualizarTela.current();
  }, [pathname]);
  useEffect(() => {
    const verificar = () => setPermitido(!!usuario && analyticsPermitido(usuario));
    const storage = (e: StorageEvent) => { if (!e.key || e.key.startsWith(PREFERENCIA_ANALYTICS)) verificar(); };
    verificar();
    window.addEventListener(MUDANCA_ANALYTICS, verificar);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener(MUDANCA_ANALYTICS, verificar);
      window.removeEventListener("storage", storage);
    };
  }, [usuario]);
  const pronto = !!usuario && estado !== "carregando" && estado !== "sem-conta";
  useEffect(() => {
    if (!usuario || !pronto || !permitido || !analyticsPermitido(usuario)) return;
    let sessao = "";
    let ultimaTela: ReturnType<typeof telaAnalytics> = null;
    let ultimoCaminho = "";
    let ultimaInteracao = Date.now();
    let ultimoTick = performance.now();
    let ficouOculto = 0;
    let inicioCadastro = false;
    let fimCadastro = false;
    let ultimoErro = 0;
    const enviar = (evento: Parameters<typeof registrarAnalytics>[2], tela: NonNullable<ReturnType<typeof telaAnalytics>>, segundos = 0) => {
      if (sessao) registrarAnalytics(usuario, sessao, evento, tela, segundos);
    };
    const atualizar = () => {
      if (document.visibilityState !== "visible") return;
      const tela = telaAnalytics(caminho.current);
      if (!tela) { ultimaTela = null; ultimoCaminho = ""; return; }
      if (!sessao || Date.now() - ultimaInteracao > 30 * 60_000) {
        sessao = crypto.randomUUID();
        ultimoCaminho = "";
        enviar("session_start", tela);
      }
      if (ultimoCaminho !== caminho.current) {
        enviar("page_view", tela);
        ultimoCaminho = caminho.current;
      }
      ultimaTela = tela;
      if (!inicioCadastro && tela === "criar-perfil") { inicioCadastro = true; enviar("onboarding_start", tela); }
      if (!fimCadastro && caminho.current === "/bem-vinda/abrindo" && usePerfil.getState().onboardingConcluido) {
        fimCadastro = true; enviar("onboarding_complete", tela);
      }
    };
    const tick = () => {
      const agora = performance.now();
      const segundos = Math.min(30, Math.floor((agora - ultimoTick) / 1000));
      ultimoTick = agora;
      if (document.visibilityState === "visible" && ultimaTela && Date.now() - ultimaInteracao <= 60_000 && segundos > 0)
        enviar("active_time", ultimaTela, segundos);
    };
    const interacao = () => {
      if (Date.now() - ultimaInteracao > 30 * 60_000) atualizar();
      ultimaInteracao = Date.now();
    };
    const visibilidade = () => {
      if (document.visibilityState === "hidden") { ficouOculto = Date.now(); ultimoTick = performance.now(); enviarAnalyticsPendente(); return; }
      if (ficouOculto && Date.now() - ficouOculto > 30 * 60_000) sessao = "";
      ultimoTick = performance.now();
      ultimaInteracao = Date.now();
      atualizar();
    };
    const erro = () => {
      if (ultimaTela && Date.now() - ultimoErro >= 60_000) {
        ultimoErro = Date.now();
        enviar("frontend_error", ultimaTela);
      }
    };
    atualizarTela.current = () => { tick(); atualizar(); };
    atualizar();
    const pararPerfil = usePerfil.subscribe((novo, anterior) => {
      if (novo.onboardingConcluido && !anterior.onboardingConcluido) atualizar();
    });
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", visibilidade);
    window.addEventListener("pagehide", enviarAnalyticsPendente);
    window.addEventListener("pointerdown", interacao, { passive: true });
    window.addEventListener("keydown", interacao);
    window.addEventListener("error", erro);
    window.addEventListener("unhandledrejection", erro);
    return () => {
      atualizarTela.current = () => {};
      pararPerfil();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibilidade);
      window.removeEventListener("pagehide", enviarAnalyticsPendente);
      window.removeEventListener("pointerdown", interacao);
      window.removeEventListener("keydown", interacao);
      window.removeEventListener("error", erro);
      window.removeEventListener("unhandledrejection", erro);
      enviarAnalyticsPendente();
    };
  }, [usuario, pronto, permitido]);
  return null;
}
