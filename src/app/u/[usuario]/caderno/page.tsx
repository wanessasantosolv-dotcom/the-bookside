"use client";

import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Voltar } from "@/components/Voltar";
import { CadernoVisita } from "@/components/caderno/CadernoVisita";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { perfilPorUsuario, useConsulta } from "@/lib/social";
import type { LivroSalvo } from "@/lib/perfil-store";

/** o caderninho de outra pessoa: só aparece se ela escolheu mostrar no perfil */
export default function CadernoDelaPage() {
  const usuario = String(useParams<{ usuario: string }>().usuario ?? "");
  const consulta = useConsulta(() => perfilPorUsuario(usuario), [usuario]);
  const pessoa = consulta.dados;
  const caderno = pessoa?.dados?.caderno;
  const nome = (pessoa?.nome || pessoa?.usuario || usuario).split(" ")[0].toLowerCase();
  return (
    <AppShell aba="perfil">
      <div className="flex-1 bg-[#e4e1d8]">
        <div className="px-4 pt-2"><Voltar padrao={`/u/${usuario}`} rotulo="Perfil" className="inline-flex items-center" /></div>
        {consulta.carregando && !pessoa ? <Carregamento painel texto="abrindo o caderninho…" /> : !pessoa ? <p className="p-6 text-[14px] text-cinza">Não encontrei essa pessoa.</p> : !caderno?.publico ? <p className="p-6 text-[14px] text-cinza">{nome} não mostra o caderninho no perfil.</p> : <CadernoVisita livros={(pessoa.dados.livros ?? []) as LivroSalvo[]} prefs={caderno} nome={nome} />}
      </div>
    </AppShell>
  );
}
