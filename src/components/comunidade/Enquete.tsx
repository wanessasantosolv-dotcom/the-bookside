"use client";

import { useEffect, useState } from "react";
import { useMeuId, votar, votosDaEnquete } from "@/lib/social";

/** as opções da enquete; depois do voto, cada uma mostra a sua parte */
export function Enquete({ id, opcoes }: { id: string; opcoes: string[] }) {
  const eu = useMeuId();
  const [votos, setVotos] = useState<{ autor: string; opcao: number }[] | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    let vivo = true;
    votosDaEnquete(id).then((v) => vivo && setVotos(v)).catch(() => {});
    return () => {
      vivo = false;
    };
  }, [id]);
  const meu = votos?.find((v) => v.autor === eu)?.opcao;
  const total = votos?.length ?? 0;

  async function escolher(opcao: number) {
    if (!eu || !votos || meu === opcao) return;
    const antes = votos;
    setErro(false);
    setVotos([...antes.filter((v) => v.autor !== eu), { autor: eu, opcao }]);
    try {
      await votar(id, opcao);
    } catch {
      setVotos(antes);
      setErro(true);
    }
  }

  return (
    <div className="mt-2">
      <ul className="space-y-2">
        {opcoes.map((nome, i) => {
          const pct = total ? Math.round(((votos?.filter((v) => v.opcao === i).length ?? 0) / total) * 100) : 0;
          return (
            <li key={i}>
              <button type="button" disabled={!votos || !eu} aria-pressed={meu === i} onClick={() => void escolher(i)} className={`relative flex min-h-11 w-full items-center justify-between gap-2 overflow-hidden rounded-2xl border bg-creme-quente px-4 text-left text-[13px] ${meu === i ? "border-bordo font-semibold" : "border-linha"}`}>
                {meu !== undefined ? <span aria-hidden className="absolute inset-y-0 left-0 bg-rosa-claro/35 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${pct}%` }} /> : null}
                <span className="relative min-w-0 break-words">{nome}</span>
                {meu !== undefined ? <span className="relative flex-none text-[13px] tabular-nums">{pct}%</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[12px] text-cinza">{total} {total === 1 ? "voto" : "votos"}</p>
      {erro ? <p role="alert" className="text-[12px] text-erro">não deu para votar agora.</p> : null}
    </div>
  );
}
