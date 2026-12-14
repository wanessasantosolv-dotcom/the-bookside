"use client";

import { useEffect, useState } from "react";

/** Faixa no topo quando a internet cai: o app segue funcionando com o que está salvo no aparelho. */
export function AvisoOffline() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const atualizar = () => setOffline(!navigator.onLine);
    atualizar();
    window.addEventListener("online", atualizar);
    window.addEventListener("offline", atualizar);
    return () => {
      window.removeEventListener("online", atualizar);
      window.removeEventListener("offline", atualizar);
    };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="inverso fixed inset-x-0 top-0 z-50 bg-ameixa px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2 text-center text-xs font-semibold text-creme">
      sem conexão · alguns recursos podem ficar indisponíveis
    </div>
  );
}
