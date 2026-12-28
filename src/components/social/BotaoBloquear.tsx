"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { confirmar } from "@/components/ui/Confirmacao";
import { avisar } from "@/lib/aviso";
import { bloquearPessoa, bloqueados, desbloquearPessoa, useBloqueios } from "@/lib/bloqueios";
import { useMeuId } from "@/lib/social";

/** discreto, no fim do perfil de outra pessoa */
export function BotaoBloquear({ id, nome }: { id: string; nome: string }) {
  const eu = useMeuId();
  const router = useRouter();
  const ids = useBloqueios((s) => s.ids);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { void bloqueados(); }, []);
  if (!eu || eu === id) return null;
  const bloqueada = ids.has(id);

  async function alternar() {
    if (!bloqueada && !(await confirmar(`bloquear ${nome}? ela deixa de aparecer para você, e vocês deixam de se seguir. ela não é avisada.`, { sim: "bloquear", perigo: true }))) return;
    setOcupado(true);
    try {
      if (bloqueada) await desbloquearPessoa(id);
      else await bloquearPessoa(id);
      avisar(bloqueada ? "desbloqueada" : "bloqueada");
      // o perfil dela some para você: volta para onde estava
      if (!bloqueada) router.back();
    } catch {
      avisar("não deu para salvar agora. tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="px-5 pb-12 pt-4 text-center">
      <button type="button" onClick={alternar} disabled={ocupado} className="min-h-11 px-4 text-[13px] font-semibold text-cinza underline-offset-2 hover:text-erro hover:underline disabled:opacity-60">
        {bloqueada ? `desbloquear ${nome}` : `bloquear ${nome}`}
      </button>
    </div>
  );
}
