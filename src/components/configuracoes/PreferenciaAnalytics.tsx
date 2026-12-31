"use client";

import { useEffect, useState } from "react";
import { Chavinha } from "@/components/ui/LinhaDeAjuste";
import { useNuvem } from "@/lib/nuvem";
import { analyticsPermitido, mudarAnalytics } from "@/lib/analytics";
export function PreferenciaAnalytics() {
  const id = useNuvem(s => s.usuario?.id);
  const [ativo, setAtivo] = useState(false);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => { setAtivo(!!id && analyticsPermitido(id)); }, [id]);
  if (!id) return <p className="mt-2 text-[13px] text-cinza">entre na conta para ajustar as métricas neste aparelho.</p>;
  return <>
    <Chavinha ligado={ativo} nome="permitir métricas de uso" dica="ajuda a melhorar o app. desligar não tira nenhuma função e vale só neste aparelho." aoMudar={v => {
      const ok = mudarAnalytics(id, v);
      setFalhou(!ok);
      if (ok) setAtivo(v);
    }} />
    {falhou && <p role="alert" className="text-[13px] text-erro">não deu para guardar sua escolha neste navegador.</p>}
  </>;
}
