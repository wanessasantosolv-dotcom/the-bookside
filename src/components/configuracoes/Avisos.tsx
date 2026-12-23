"use client";

import { useEffect, useState } from "react";
import { avisar } from "@/lib/aviso";
import { desligarAvisos, ligarAvisos, PREFERENCIAS_PADRAO, situacaoDosAvisos, type Preferencias, type Situacao } from "@/lib/avisos";

/** notificações no celular: ligar e desligar */
export function Avisos() {
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const [prefs, setPrefs] = useState(PREFERENCIAS_PADRAO);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    void situacaoDosAvisos().then((r) => {
      setSituacao(r.situacao);
      setPrefs(r.prefs);
    });
  }, []);

  async function gravar(novas: Preferencias, ligar: boolean) {
    setOcupado(true);
    setErro("");
    try {
      if (ligar) await ligarAvisos(novas);
      else await desligarAvisos();
      setPrefs(novas);
      setSituacao(ligar ? "ligado" : "desligado");
      avisar(ligar ? "notificações salvas" : "notificações desligadas");
    } catch (e) {
      if (e instanceof Error && e.message === "bloqueado") setSituacao("bloqueado");
      else setErro("não deu para salvar agora. tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  if (!situacao) return null;
  return (
    <div className="rounded-2xl border border-linha bg-creme-quente p-4">
      {situacao === "instalar" ? (
        <p className="text-[14px] leading-relaxed">no iPhone, as notificações só chegam com o bookside na tela de início: abra no Safari, toque em <b>compartilhar</b>, depois em <b>Adicionar à Tela de Início</b> e abra por lá.</p>
      ) : situacao === "sem-suporte" ? (
        <p className="text-[14px]">este navegador não recebe notificações. tente pelo Chrome ou pelo Safari atualizado.</p>
      ) : situacao === "bloqueado" ? (
        <p className="text-[14px]">as notificações estão bloqueadas. libere nas configurações do celular ou do navegador e volte aqui.</p>
      ) : situacao === "desligado" ? (
        <>
          <p className="text-[14px]">saiba quando comentarem, quando te seguirem e quando o clube escolher o próximo livro.</p>
          <button type="button" disabled={ocupado} onClick={() => void gravar(prefs, true)} className="mt-3 min-h-11 w-full rounded-full bg-bordo text-[14px] font-semibold text-creme disabled:opacity-60">ativar notificações</button>
        </>
      ) : (
        <>
          <p className="text-[14px]">ligadas neste celular ✓</p>
          <button type="button" disabled={ocupado} onClick={() => void gravar(prefs, false)} className="mt-2 min-h-10 text-[13px] font-semibold text-bordo">desligar neste celular</button>
        </>
      )}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </div>
  );
}
