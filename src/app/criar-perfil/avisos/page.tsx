"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ComoInstalar, marcarConviteVisto, useLigarAvisos } from "@/components/ConviteAvisos";
import { Passo } from "@/components/onboarding/Passo";
import { Botao, BotaoLink } from "@/components/ui/Botao";
import { situacaoDosAvisos, type Situacao } from "@/lib/avisos";

const EXEMPLOS = [
  ["comentaram na sua publicação", "“também amei esse final!”"],
  ["você tem gente nova te seguindo", "veja o que essa pessoa está lendo"],
  ["o clube escolheu o próximo livro", "bora separar o seu exemplar"],
];

export default function AvisosPage() {
  const router = useRouter();
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const seguir = () => { marcarConviteVisto(); router.push("/bem-vinda/abrindo"); };
  const { ligar, ocupado, erro } = useLigarAvisos(seguir);

  useEffect(() => {
    void situacaoDosAvisos().then((r) => {
      // nada a perguntar neste aparelho: segue o cadastro
      if (r.situacao === "desligado" || r.situacao === "instalar") setSituacao(r.situacao);
      else router.replace("/bem-vinda/abrindo");
    });
  }, [router]);

  return (
    <Passo
      voltar={{ href: "/criar-perfil/cara", rotulo: "perfil" }}
      passo={9}
      totalPassos={9}
      titulo="quer receber *avisos*?"
      descricao="só o que importa, direto no seu celular."
      rodape={
        situacao === "desligado" ? (
          <div className="flex flex-col gap-0.5">
            <Botao onClick={() => void ligar()} disabled={ocupado}>ativar notificações</Botao>
            <Link href="/bem-vinda/abrindo" onClick={marcarConviteVisto} className="flex min-h-11 items-center justify-center text-[15px] font-semibold text-cinza">agora não</Link>
          </div>
        ) : (
          <BotaoLink href="/bem-vinda/abrindo" onClick={marcarConviteVisto}>continuar</BotaoLink>
        )
      }
    >
      <ul className="space-y-2">
        {EXEMPLOS.map(([titulo, texto]) => (
          <li key={titulo} className="flex items-center gap-3 rounded-2xl border border-linha bg-creme-quente p-3.5">
            <span aria-hidden className="grid size-9 flex-none place-items-center rounded-xl bg-bordo font-revista text-[18px] text-creme">b</span>
            <span className="min-w-0"><span className="block text-[14px] font-semibold">{titulo}</span><span className="block text-[12.5px] text-cinza">{texto}</span></span>
          </li>
        ))}
      </ul>
      {situacao === "instalar" ? <div className="mt-4"><ComoInstalar /></div> : null}
      {erro ? <p role="alert" className="mt-3 text-[13px] text-erro">{erro}</p> : null}
    </Passo>
  );
}
