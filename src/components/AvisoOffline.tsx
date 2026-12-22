"use client";

import { useEffect, useState } from "react";
import { AVISO_ARMAZENAMENTO, falhaArmazenamentoPerfil } from "@/lib/perfil-storage";

/** Faixa no topo quando a internet cai: o app segue funcionando com o que está salvo no aparelho. */
export function AvisoOffline() {
  const [offline, setOffline] = useState(false);
  const [semEspaco, setSemEspaco] = useState(false);
  useEffect(() => {
    const atualizar = () => setSemEspaco(falhaArmazenamentoPerfil());
    atualizar();
    window.addEventListener(AVISO_ARMAZENAMENTO, atualizar);
    return () => window.removeEventListener(AVISO_ARMAZENAMENTO, atualizar);
  }, []);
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
  if (!offline && !semEspaco) return null;
  return (
    <div role="status" className="inverso fixed inset-x-0 top-0 z-50 bg-ameixa px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2 text-center text-xs font-semibold text-creme">
      {semEspaco ? "não foi possível salvar neste aparelho · mantenha o app aberto e confira a sincronização" : "sem conexão · alguns recursos podem ficar indisponíveis"}
    </div>
  );
}
