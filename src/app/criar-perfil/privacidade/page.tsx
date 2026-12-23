"use client";

import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { CartoesQuemVe } from "@/components/privacidade/QuemVe";

export default function PrivacidadePage() {
  return (
    <Passo
      voltar={{ href: "/criar-perfil/estante", rotulo: "estante" }}
      passo={6}
      totalPassos={9}
      titulo="quem pode ver *seu perfil*?"
      descricao="você escolhe agora e muda quando quiser."
      pular="/criar-perfil/gente"
      rodape={<div className="flex flex-col gap-2"><p className="px-2 text-center text-[12.5px] leading-[19px] text-cinza">dá pra mudar pelo selinho ao lado do seu @, no perfil, ou em configurações → privacidade.</p><BotaoLink href="/criar-perfil/gente">continuar</BotaoLink></div>}
    >
      <CartoesQuemVe />
    </Passo>
  );
}
