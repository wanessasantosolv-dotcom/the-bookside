"use client";

import { useState } from "react";
import { CamposPessoais } from "@/components/conta/CamposPessoais";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { CampoUsuario } from "@/components/CampoUsuario";
import { dadosDaConta, erroNoNascimento, formaDoGenero, guardarDadosPessoais, type DadosPessoais } from "@/lib/dados-pessoais";
import { useNuvem } from "@/lib/nuvem";
import { sugerirUsuario, usePerfil } from "@/lib/perfil-store";
import type { SituacaoUsuario } from "@/lib/usuario";

export default function NomePage() {
  const nome = usePerfil((s) => s.nome);
  const usuario = usePerfil((s) => s.usuario);
  const atualizar = usePerfil((s) => s.atualizar);
  const daConta = dadosDaConta(useNuvem((s) => s.usuario));
  const [mudados, setMudados] = useState<Partial<DadosPessoais>>({});
  const pessoa = { ...daConta, ...mudados };
  const [usuarioEditado, setUsuarioEditado] = useState(false);

  const usuarioMostrado = usuario || sugerirUsuario(nome);
  const [situacao, setSituacao] = useState<SituacaoUsuario>("verificando");
  const podeContinuar =
    nome.trim().length > 0 &&
    usuarioMostrado.length > 0 &&
    !!pessoa.genero &&
    !erroNoNascimento(pessoa.nascimento) &&
    (situacao === "ok" || situacao === "sem_internet");

  const classeCampo = "mt-1.5 block h-[54px] w-full rounded-[14px] border border-linha bg-creme-quente px-4 text-[15px] text-ameixa outline-none placeholder:text-cinza/70 focus:border-bordo focus:ring-1 focus:ring-bordo";
  return (
    <Passo
      voltar={{ href: "/criar-conta", rotulo: "criar conta" }}
      passo={1}
      totalPassos={5}
      titulo="como a gente te *chama*?"
      descricao="é assim que seus amigos vão te achar."
      rodape={
        <BotaoLink
          href="/criar-perfil/objetivo"
          desabilitado={!podeContinuar}
          onClick={() => {
            if (!podeContinuar || !pessoa.genero) return;
            atualizar({ usuario: usuarioMostrado, tratamento: formaDoGenero(pessoa.genero) });
            void guardarDadosPessoais(pessoa);
          }}
        >
          continuar
        </BotaoLink>
      }
    >
      <div className="space-y-5">
        <label className="block">
          <span className="text-[12px] font-bold">nome</span>
          <input
            autoComplete="given-name"
            placeholder="como você quer ser chamado"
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
            classeCaixa="flex h-[54px] items-center rounded-[14px] border border-linha bg-creme-quente px-4 text-[15px] focus-within:border-bordo focus-within:ring-1 focus-within:ring-bordo"
          />
        </div>
        <CamposPessoais valor={pessoa} mudar={(d) => setMudados((x) => ({ ...x, ...d }))} classeRotulo="text-[12px] font-bold" classeCampo={classeCampo} />
      </div>
    </Passo>
  );
}
