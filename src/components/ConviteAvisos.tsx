"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { avisar } from "@/lib/aviso";
import { ligarAvisos, PREFERENCIAS_PADRAO, situacaoDosAvisos, type Situacao } from "@/lib/avisos";
import { usePerfil } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";

/** marca, neste aparelho, que o convite já foi respondido */
const CHAVE = "bookside-convite-avisos";
export function marcarConviteVisto() {
  try { localStorage.setItem(CHAVE, "1"); } catch {}
}
function conviteVisto() {
  try { return !!localStorage.getItem(CHAVE); } catch { return true; }
}

export function useLigarAvisos(depois: () => void) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  async function ligar() {
    setOcupado(true);
    setErro("");
    try {
      await ligarAvisos(PREFERENCIAS_PADRAO);
      avisar("notificações ligadas");
      depois();
    } catch (e) {
      setErro(e instanceof Error && e.message === "bloqueado" ? "o celular não liberou. dá pra ligar depois em configurações." : "não deu para ligar agora. dá pra tentar depois em configurações.");
    } finally {
      setOcupado(false);
    }
  }
  return { ligar, ocupado, erro };
}

export function ComoInstalar() {
  return <p className="text-[14px] leading-relaxed">no iPhone, elas chegam com o bookside na tela de início: no Safari, toque em <b>compartilhar</b>, depois em <b>Adicionar à Tela de Início</b> e abra por lá.</p>;
}

/** o pedido não abre por cima da primeira visita: espera a pessoa voltar em outro dia */
function primeiroDiaNoInicio() {
  const hoje = new Date().toDateString();
  try {
    const primeira = localStorage.getItem(`${CHAVE}-desde`);
    if (!primeira) localStorage.setItem(`${CHAVE}-desde`, hoje);
    return !primeira || primeira === hoje;
  } catch { return true; }
}

/** para quem já tem conta: aparece uma vez, ao abrir o início a partir do segundo dia */
export function ConviteAvisos() {
  const eu = useMeuId();
  const pronto = usePerfil((s) => s.onboardingConcluido && s.tourVisto);
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const fechar = () => { marcarConviteVisto(); setSituacao(null); };
  const { ligar, ocupado, erro } = useLigarAvisos(fechar);

  useEffect(() => {
    if (!eu || !pronto || conviteVisto() || primeiroDiaNoInicio()) return;
    const t = setTimeout(() => {
      void situacaoDosAvisos().then(({ situacao }) => {
        if (situacao === "desligado" || situacao === "instalar") setSituacao(situacao);
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [eu, pronto]);

  if (!situacao) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <button type="button" aria-label="fechar" onClick={fechar} className="absolute inset-0 size-full bg-[#27272566]" />
      <section role="dialog" aria-modal="true" aria-label="ativar notificações" className="animate-subir absolute inset-x-0 bottom-0 mx-auto max-w-[480px] rounded-t-[28px] bg-creme px-5 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] font-sans text-ameixa">
        <p className="font-revista text-[26px] leading-tight">quer receber <em className="text-bordo">avisos</em>?</p>
        <p className="mt-1.5 mb-4 text-[14px] text-cinza">quando comentarem, quando te seguirem e quando o clube escolher o próximo livro.</p>
        {situacao === "instalar" ? (
          <>
            <ComoInstalar />
            <button type="button" onClick={fechar} className="mt-4 min-h-12 w-full rounded-full bg-bordo text-[15px] font-semibold text-creme">entendi</button>
          </>
        ) : (
          <>
            <button type="button" disabled={ocupado} onClick={() => void ligar()} className="min-h-12 w-full rounded-full bg-bordo text-[15px] font-semibold text-creme disabled:opacity-60">ativar notificações</button>
            <button type="button" onClick={fechar} className="mt-1 min-h-11 w-full text-[14px] font-semibold text-cinza">agora não</button>
          </>
        )}
        {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      </section>
    </div>,
    document.body,
  );
}
