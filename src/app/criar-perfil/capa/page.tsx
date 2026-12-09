"use client";

import { useModoEscuro } from "@/components/Aparencia";
import { Passo } from "@/components/onboarding/Passo";
import { EscolherCor, Frente } from "@/components/perfil/Carteirinha";
import { BotaoLink } from "@/components/ui/Botao";
import { usePerfil } from "@/lib/perfil-store";

export default function CapaPage() {
  const p = usePerfil();
  const escuro = useModoEscuro();
  return (
    <Passo
      voltar={{ href: "/criar-perfil/foto", rotulo: "foto" }}
      passo={3}
      eyebrow="sua carteirinha de leitor"
      frase="a cor da sua carteirinha"
      titulo="a cor da sua carteirinha"
      descricao="é o que as pessoas veem quando abrem o seu perfil. dá para trocar depois."
      rodape={<BotaoLink href="/criar-perfil/frase">continuar</BotaoLink>}
    >
      <Frente estatica escuro={escuro} p={{ nome: p.nome, foto: p.foto, frase: p.frase, capa: p.capa, capaImagem: p.capaImagem, capaPosY: p.capaPosY, favoritos: [] }} sub={<p className="text-[13px]">@{p.usuario || "seu.nome"}</p>} />
      <div className="mt-5 flex justify-center"><EscolherCor capa={p.capa} onMudar={(capa) => p.atualizar({ capa })} /></div>
    </Passo>
  );
}
