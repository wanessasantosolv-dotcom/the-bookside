"use client";

import { useState } from "react";
import { CampoGenero } from "@/components/conta/CampoGenero";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { CampoUsuario } from "@/components/CampoUsuario";
import { formaDoGenero, generoDaConta, guardarGenero, type GeneroPessoa } from "@/lib/genero-pessoa";
import { useNuvem } from "@/lib/nuvem";
import { sugerirUsuario, usePerfil } from "@/lib/perfil-store";
import type { SituacaoUsuario } from "@/lib/usuario";

export default function NomePage() {
  const nome = usePerfil((s) => s.nome);
  const usuario = usePerfil((s) => s.usuario);
  const atualizar = usePerfil((s) => s.atualizar);
  const daConta = generoDaConta(useNuvem((s) => s.usuario));
  const [escolhido, setEscolhido] = useState<GeneroPessoa | null>(null);
  const genero = escolhido ?? daConta;
  const [usuarioEditado, setUsuarioEditado] = useState(false);

  const usuarioMostrado = usuario || sugerirUsuario(nome);
  const [situacao, setSituacao] = useState<SituacaoUsuario>("verificando");
  const podeContinuar =
    nome.trim().length > 0 &&
    usuarioMostrado.length > 0 &&
    !!genero &&
    (situacao === "ok" || situacao === "sem_internet");

  return (
    <Passo
      voltar={{ href: "/entrar", rotulo: "entrar" }}
      passo={1}
      totalPassos={2}
      eyebrow="primeira página da sua ficha"
      frase="ficha de leitor nº 0001"
      titulo={
        <>
          conte quem
          <br />
          é você
        </>
      }
      descricao="nome e usuário são como seus amigos vão te reconhecer nas fichas e no clube."
      rodape={
        <BotaoLink
          href="/criar-perfil/gostos"
          desabilitado={!podeContinuar}
          onClick={() => {
            if (!genero) return;
            atualizar({ usuario: usuarioMostrado, tratamento: formaDoGenero(genero) });
            void guardarGenero(genero);
          }}
        >
          continuar
        </BotaoLink>
      }
    >
      <div className="relative rounded-md border border-linha bg-creme-quente p-5">
        <div className="flex justify-between">
          <span className="eyebrow !text-[10px] text-bordo">ficha de leitor</span>
          <span className="eyebrow !text-[10px] text-cinza">nº 0001</span>
        </div>
        <div className="mt-3.5 border-t border-linha" />

        <label className="mt-4 block">
          <span className="eyebrow !text-[10px] text-cinza">nome</span>
          <input
            autoComplete="given-name"
            placeholder="como você quer ser chamado"
            value={nome}
            onChange={(e) => {
              atualizar({ nome: e.target.value });
              if (!usuarioEditado) atualizar({ usuario: sugerirUsuario(e.target.value) });
            }}
            className="mt-2 h-12 w-full rounded-sm border border-bege bg-creme-quente px-3.5 font-accent text-lg italic text-ameixa outline-none placeholder:text-cinza focus:border-bordo focus:ring-1 focus:ring-bordo"
          />
        </label>

        <div className="mt-5">
          <span className="eyebrow !text-[10px] text-cinza">usuário</span>
          <CampoUsuario
            valor={usuarioMostrado}
            nome={nome}
            onChange={(u) => {
              setUsuarioEditado(true);
              atualizar({ usuario: u });
            }}
            onSituacao={setSituacao}
            className="mt-2"
            classeCaixa="flex h-10 items-center border-b border-linha text-base font-medium focus-within:border-bordo"
          />
        </div>

        <div className="mt-5">
          <CampoGenero valor={genero} onChange={setEscolhido} classeRotulo="eyebrow !text-[10px] text-cinza" />
        </div>
      </div>
    </Passo>
  );
}
