"use client";

import { useState } from "react";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { CampoUsuario } from "@/components/CampoUsuario";
import { sugerirUsuario, usePerfil } from "@/lib/perfil-store";
import type { SituacaoUsuario } from "@/lib/usuario";

export default function NomePage() {
  const nome = usePerfil((s) => s.nome);
  const usuario = usePerfil((s) => s.usuario);
  const atualizar = usePerfil((s) => s.atualizar);
  const [usuarioEditado, setUsuarioEditado] = useState(false);

  const usuarioMostrado = usuario || sugerirUsuario(nome);
  const [situacao, setSituacao] = useState<SituacaoUsuario>("verificando");
  const podeContinuar =
    nome.trim().length > 0 &&
    usuarioMostrado.length > 0 &&
    (situacao === "ok" || situacao === "sem_internet");

  const classeCampo = "mt-1.5 block h-12 w-full rounded-[14px] border border-linha bg-creme-quente px-4 text-[15px] text-ameixa outline-none placeholder:text-cinza/70 focus:border-bordo focus:ring-1 focus:ring-bordo";
  return (
    <Passo
      tipoArte="perfil"
      voltar={{ href: "/criar-conta", rotulo: "criar conta" }}
      passo={1}
      totalPassos={9}
      titulo="vamos criar seu *perfil*."
      descricao="escolha o nome e o @ que aparecem para outros leitores."
      rodape={
        <BotaoLink
          href="/criar-perfil/dados"
          desabilitado={!podeContinuar}
          onClick={() => {
            if (!podeContinuar) return;
            atualizar({ usuario: usuarioMostrado });
          }}
        >
          continuar
        </BotaoLink>
      }
    >
      <div className="space-y-4">
        <label className="block">
          <span className="text-[12px] font-bold">nome</span>
          <input
            autoComplete="given-name"
            placeholder="seu nome"
            value={nome}
            onChange={(e) => {
              atualizar({ nome: e.target.value });
              if (!usuarioEditado) atualizar({ usuario: sugerirUsuario(e.target.value) });
            }}
            className={classeCampo}
          />
        </label>
        <div>
          <span className="text-[12px] font-bold">@usuário</span>
          <CampoUsuario
            valor={usuarioMostrado}
            nome={nome}
            onChange={(u) => {
              setUsuarioEditado(true);
              atualizar({ usuario: u });
            }}
            onSituacao={setSituacao}
            className="mt-1.5"
            classeCaixa="flex h-12 items-center rounded-[14px] border border-linha bg-creme-quente px-4 text-[15px] focus-within:border-bordo focus-within:ring-1 focus-within:ring-bordo"
          />
        </div>
        <div className="flex items-center gap-3 rounded-[18px] bg-rosa-fundo/60 p-3.5">
          <span className="grid size-12 flex-none place-items-center rounded-full bg-bordo font-revista text-[22px] text-creme">{nome.trim()[0]?.toUpperCase() || "✦"}</span>
          <div className="min-w-0"><p className="truncate font-revista text-[18px]">{nome.trim() || "seu nome"}</p><p className="truncate text-[12px] text-cinza">@{usuarioMostrado || "seu.usuario"}</p></div>
        </div>
      </div>
    </Passo>
  );
}
