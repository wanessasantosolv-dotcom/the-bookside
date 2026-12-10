"use client";

import { useState } from "react";
import { useClube } from "@/components/clube/Contexto";
import { CartaoEncontro, ProximasDoRodizio } from "@/components/clube/Fases";
import { presencasDe, responderPresenca, type Encontro, type RespostaPresenca } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

/* Depois dos recados: o próximo encontro e a fila das próximas leituras. */

const cartao = "flex min-w-0 flex-col gap-1 rounded-[20px] bg-creme-quente p-3.5";
const botao = (cheio: boolean) => `inline-flex min-h-9 items-center rounded-pill border border-bordo px-3.5 text-[13px] font-semibold disabled:opacity-60 ${cheio ? "bg-bordo text-creme" : "text-bordo"}`;

function VouOuNao({ e }: { e: Encontro }) {
  const { eu } = useClube();
  const lista = useConsulta(() => presencasDe(e.id), [e.id]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  if (lista.dados === null) return null;
  const minha = lista.dados?.find((p) => p.usuario_id === eu)?.resposta;
  async function responder(r: RespostaPresenca) {
    setOcupado(true);
    setErro(false);
    try {
      await responderPresenca(e.id, r);
      lista.recarregar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }
  return (
    <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
      <button type="button" aria-pressed={minha === "vou"} disabled={ocupado} onClick={() => responder("vou")} className={botao(minha === "vou")}>vou</button>
      <button type="button" aria-pressed={minha === "nao"} disabled={ocupado} onClick={() => responder("nao")} className={botao(minha === "nao")}>não</button>
      {erro ? <p role="alert" className="text-[12px] text-erro">não salvou</p> : null}
    </div>
  );
}

export function ResumoDoClube() {
  const { encontros, jeito, sugeridos, organizo, modoEncontro } = useClube();
  const [marcando, setMarcando] = useState(false);
  const proximo = encontros.filter((e) => Date.parse(e.quando) + 3 * 3600000 > Date.now()).sort((a, b) => a.quando.localeCompare(b.quando))[0];
  const d = proximo ? new Date(proximo.quando) : null;
  const rodizio_ = jeito === "rodizio";

  const encontro =
    modoEncontro === "nunca" ? null : d && proximo ? (
      <div className={cartao}>
        <p className="text-[12px] text-cinza">próximo encontro</p>
        <p className="font-revista text-[18px] leading-tight text-ameixa">{d.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" }).replaceAll(".", "")}</p>
        <p className="line-clamp-2 text-[12px] break-words text-cinza">{[d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), proximo.local].filter(Boolean).join(" · ")}</p>
        <VouOuNao e={proximo} />
      </div>
    ) : organizo || modoEncontro === "sempre" ? (
      <div className={cartao}>
        <p className="text-[12px] text-cinza">próximo encontro</p>
        <p className="font-revista text-[18px] leading-tight text-ameixa">sem data ainda</p>
        {organizo ? (
          <div className="mt-auto pt-2">
            <button type="button" aria-expanded={marcando} onClick={() => setMarcando((v) => !v)} className={botao(false)}>marcar</button>
          </div>
        ) : null}
      </div>
    ) : null;

  // no rodízio, a fila inteira aparece embaixo; nos outros jeitos, um cartão com as sugestões
  const proxima = !rodizio_ && sugeridos.length ? (
    <div className={cartao}>
      <p className="text-[12px] text-cinza">próxima leitura</p>
      <p className="font-revista text-[18px] leading-tight text-ameixa">{sugeridos.length} {sugeridos.length === 1 ? "sugestão" : "sugestões"}</p>
      <p className="line-clamp-2 text-[12px] text-cinza">{sugeridos[0].livro.titulo}</p>
    </div>
  ) : null;

  if (!encontro && !proxima && !rodizio_) return null;
  return (
    <div className="mt-3 space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5 [&>*:only-child]:col-span-2">
        {encontro}
        {proxima}
      </div>
      {marcando && !proximo ? <CartaoEncontro /> : null}
      <ProximasDoRodizio />
    </div>
  );
}
