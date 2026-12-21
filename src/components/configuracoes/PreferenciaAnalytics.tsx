"use client";

import { useEffect, useState } from "react";
import { useNuvem } from "@/lib/nuvem";
import { analyticsPermitido, mudarAnalytics } from "@/lib/analytics";
export function PreferenciaAnalytics() {
  const id = useNuvem(s => s.usuario?.id);
  const [ativo, setAtivo] = useState(false);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => { setAtivo(!!id && analyticsPermitido(id)); }, [id]);
  if (!id) return <p>Entre na conta para ajustar a coleta de métricas neste dispositivo.</p>;
  return <section className="space-y-2">
    <label className="flex items-center gap-3 font-semibold">
      <input type="checkbox" checked={ativo} onChange={e => {
        const ok = mudarAnalytics(id, e.target.checked);
        setFalhou(!ok);
        if (ok) setAtivo(e.target.checked);
      }} />
      Permitir métricas de utilização neste dispositivo
    </label>
    {falhou && <p role="alert">Não conseguimos guardar sua preferência neste navegador.</p>}
    <p className="text-sm">Você pode desativar a coleta sem perder nenhuma funcionalidade. A preferência é local a este navegador ou aparelho.</p>
  </section>;
}
