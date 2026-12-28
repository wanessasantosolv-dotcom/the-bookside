"use client";

import { visiveis } from "@/lib/ocultos";
import { PerfilPrivado, ehSoEu } from "@/components/privacidade/PerfilPrivado";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Voltar } from "@/components/Voltar";
import { CadernoVisita } from "@/components/caderno/CadernoVisita";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { perfilPorUsuario, useConsulta } from "@/lib/social";
import type { LivroSalvo } from "@/lib/perfil-store";
import { cadernoPublico } from "@/lib/caderno";

/** o caderninho de outra pessoa: aparece a menos que ela tenha escondido */
export default function CadernoDelaPage() {
  const usuario = String(useParams<{ usuario: string }>().usuario ?? "");
  const consulta = useConsulta(() => perfilPorUsuario(usuario), [usuario]);
  const pessoa = consulta.dados?.usuario === usuario ? consulta.dados : null;
  const caderno = pessoa?.dados?.caderno;
  if (pessoa && ehSoEu(pessoa.dados)) return <AppShell aba="perfil" className="casca-caderno"><PerfilPrivado usuario={pessoa.usuario ?? usuario} /></AppShell>;
  const nome = (pessoa?.nome || pessoa?.usuario || usuario).split(" ")[0].toLowerCase();
  return (
    <AppShell aba="perfil" className="casca-caderno">
      <div className="flex-1 bg-creme">
        {(!pessoa || consulta.carregando || consulta.erro || !cadernoPublico(caderno)) && <div className="px-4 pt-2"><Voltar padrao={`/u/${usuario}`} rotulo="Perfil" /></div>}
        {consulta.carregando ? <Carregamento painel texto="abrindo o caderninho…" forma="conversa" /> : consulta.erro ? <div className="p-6 text-[15px] text-cinza">Não foi possível abrir o caderninho. <button type="button" className="font-semibold text-bordo underline" onClick={consulta.recarregar}>Tentar de novo</button></div> : !pessoa ? <p className="p-6 text-[15px] text-cinza">Não encontrei essa pessoa.</p> : !cadernoPublico(caderno) ? <p className="p-6 text-[15px] text-cinza">{nome} não mostra o caderninho no perfil.</p> : <CadernoVisita livros={visiveis((pessoa.dados.livros ?? []) as LivroSalvo[])} prefs={caderno} nome={nome} usuario={usuario} meta={pessoa.dados.meta ?? undefined} />}
      </div>
    </AppShell>
  );
}

