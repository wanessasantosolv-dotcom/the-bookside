"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { analyticsConfigurado, alterarConsentimento, eventoConsentimento, lerConsentimento } from "@/lib/analytics-consent";

function assinar(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener(eventoConsentimento, fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener(eventoConsentimento, fn);
  };
}
function servidor() { return "carregando" as const; }
function useEstado() { return useSyncExternalStore<ReturnType<typeof lerConsentimento> | ReturnType<typeof servidor>>(assinar, lerConsentimento, servidor); }

function Escolhas() {
  const classe = "min-h-11 flex-1 rounded-xl border border-linha px-3 py-2 text-sm font-semibold text-bordo focus-visible:outline-2 focus-visible:outline-bordo";
  return (
    <div className="flex gap-2">
      <button type="button" className={classe} onClick={() => alterarConsentimento("recusado")}>Não permitir</button>
      <button type="button" className={classe} onClick={() => alterarConsentimento("aceito")}>Permitir</button>
    </div>
  );
}

export function BannerConsentimentoAnalytics() {
  const escolha = useEstado();
  if (!analyticsConfigurado || escolha !== null) return null;
  return (
    <aside aria-label="Preferências de privacidade" className="fixed inset-x-4 bottom-[calc(78px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md space-y-3 rounded-2xl border border-linha bg-creme p-4 text-ameixa shadow-lg md:inset-x-auto md:right-6 md:bottom-6">
      <h2 className="font-revista text-xl text-bordo">Sua privacidade importa.</h2>
      <p className="text-sm">Podemos registrar eventos de uso, como concluir o cadastro, para melhorar o Bookside? É opcional. Você pode mudar sua escolha nas configurações.</p>
      <Escolhas />
      <Link className="text-xs text-bordo underline" href="/privacidade">Política de privacidade</Link>
    </aside>
  );
}

export function PreferenciasAnalytics() {
  const escolha = useEstado();
  return (
    <div className="space-y-3">
      <p className="text-sm text-cinza">Medição opcional neste navegador: <strong className="text-ameixa">{!analyticsConfigurado ? "desativada" : escolha === "aceito" ? "permitida" : "não permitida"}</strong>.</p>
      {analyticsConfigurado && <Escolhas />}
    </div>
  );
}
