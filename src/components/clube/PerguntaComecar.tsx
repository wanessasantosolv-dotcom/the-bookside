"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Janela } from "@/components/estantes/AcoesDoLivro";
import { avisar } from "@/lib/aviso";
import { useParaComecar } from "@/lib/comecar-no-clube";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** o clube escolheu o livro: cada pessoa diz se começa agora ou depois. nada muda na estante antes disso */
export function PerguntaComecar() {
  const atual = useParaComecar((s) => s.fila[0]);
  const tirar = useParaComecar((s) => s.tirar);
  const pronto = usePerfil((s) => s.onboardingConcluido);
  const caminho = usePathname();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const id = atual?.leitura.id;
  useEffect(() => { setErro(false); setOcupado(false); }, [id]);
  // a chegada ao clube já faz essa pergunta; no foco e na história, nada interrompe
  if (!atual || !pronto || /\/bem-vinda|^\/(?:foco|story|retrospectivas|onboarding|entrar)/.test(caminho)) return null;
  const { leitura, clube } = atual;

  async function responder(agora: boolean) {
    setOcupado(true);
    setErro(false);
    try {
      await (await import("@/lib/clubes")).responderInicio(leitura, agora);
      tirar(leitura.id);
      if (!agora) avisar("guardado em quero ler");
    } catch {
      setErro(true);
      setOcupado(false);
    }
  }

  return (
    <Janela titulo="quer começar agora?" onFechar={() => tirar(leitura.id)}>
      <div className="mt-4 flex items-center gap-4">
        <CapaAuto livro={leitura.livro} className="w-[72px] flex-none !rounded-lg [&>span:last-child]:hidden" />
        <div className="min-w-0">
          <p className="text-[13px] text-cinza">o {clube} vai ler</p>
          <p className="mt-0.5 text-[17px] leading-tight font-semibold text-texto-post [overflow-wrap:anywhere]">{tituloLimpo(leitura.livro.titulo)}</p>
          {leitura.prazo ? <p className="mt-1 text-[13px] text-cinza">até {new Date(`${leitura.prazo.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}</p> : null}
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" autoFocus disabled={ocupado} onClick={() => void responder(true)} className="min-h-12 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-60">começar agora</button>
        <button type="button" disabled={ocupado} onClick={() => void responder(false)} className="min-h-12 rounded-full bg-papel px-5 text-[15px] font-semibold text-ameixa disabled:opacity-60">começo depois</button>
      </div>
      {erro ? <p role="alert" className="mt-3 text-center text-[13px] text-erro">não deu para salvar. tente de novo.</p>
        : <p className="mt-4 text-center text-[13px] text-cinza">se deixar para depois, é só começar pela página do clube.</p>}
    </Janela>
  );
}
