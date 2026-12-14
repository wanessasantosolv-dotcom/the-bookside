"use client";

import { usePerfil } from "@/lib/perfil-store";
import Link from "next/link";
import { BuscaLivros } from "@/components/BuscaLivros";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";

export default function PrimeiroLivroPage() {
  const temLivro = usePerfil((s) => s.livros.length > 0);
  return (
    <Passo
      voltar={{ href: "/bem-vinda/clube", rotulo: "clube" }}
      rotuloTopo="opcional"
      eyebrow="sua estante"
      frase="sua estante"
      titulo={temLivro ? "sua estante já começou" : "adicione seu primeiro livro"}
      descricao="busque o que você está lendo, ou deixe para depois."
      rodape={
        <>
          <p className="mb-3 text-center">
            <Link href="/bem-vinda/pronto" className="inline-block py-2 font-accent text-[15px] italic text-cinza">
              pular por agora
            </Link>
          </p>
          <BotaoLink href="/bem-vinda/pronto">concluir</BotaoLink>
        </>
      }
    >
      {temLivro ? null : <BuscaLivros status="lendo" volta="/bem-vinda/primeiro-livro" />}
    </Passo>
  );
}
