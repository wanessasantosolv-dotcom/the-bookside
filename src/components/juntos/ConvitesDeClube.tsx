"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/social/Pessoas";
import { ConviteInvalido, meusConvitesDeClube, responderConviteDeClube } from "@/lib/clubes";
import { nomeDe, pessoasPorId, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";

/** quem te chamou para um clube pelo app: aceitar entra, recusar some */
export function ConvitesDeClube() {
  const eu = useMeuId();
  const router = useRouter();
  const c = useConsulta(async () => {
    const lista = await meusConvitesDeClube();
    const pessoas = lista.length ? await pessoasPorId([...new Set(lista.flatMap((x) => (x.convidada_por ? [x.convidada_por] : [])))]).catch(() => new Map<string, PessoaResumo>()) : new Map<string, PessoaResumo>();
    return { lista, pessoas };
  }, [eu]);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  if (!c.dados?.lista.length) return null;
  async function responder(clube: string, aceitar: boolean) {
    setOcupado(clube);
    setErro("");
    try {
      const id = await responderConviteDeClube(clube, aceitar);
      if (id) router.push(`/clubes/${id}`);
      else c.recarregar();
    } catch (e) {
      setErro(e instanceof ConviteInvalido ? e.message : "não deu agora. tente de novo.");
    } finally {
      setOcupado(null);
    }
  }
  return (
    <ul aria-label="convites de clube" className="mt-4 grid gap-2">
      {c.dados.lista.map((v) => {
        const quem = v.convidada_por ? c.dados!.pessoas.get(v.convidada_por) ?? null : null;
        return (
          <li key={v.clube_id} className="flex items-center gap-3 rounded-[20px] bg-rosa-claro p-3 text-[#3b0716]">
            <Avatar pessoa={quem} tamanho={36} />
            <span className="min-w-0 flex-1 text-[13px] leading-snug"><b>{quem ? nomeDe(quem) : "alguém"}</b> te chamou para o clube <b>{v.nome}</b></span>
            <button type="button" disabled={ocupado === v.clube_id} onClick={() => void responder(v.clube_id, false)} className="min-h-10 flex-none rounded-full px-3 text-[13px] font-semibold">recusar</button>
            <button type="button" disabled={ocupado === v.clube_id} onClick={() => void responder(v.clube_id, true)} className="min-h-10 flex-none rounded-full bg-bordo px-4 text-[13px] font-semibold text-creme">entrar</button>
          </li>
        );
      })}
      {erro ? <li role="alert" className="text-[13px] text-erro">{erro}</li> : null}
    </ul>
  );
}
