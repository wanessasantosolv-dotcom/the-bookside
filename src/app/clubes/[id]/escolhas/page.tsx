"use client";

import Link from "next/link";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";
import { FaseEscolher, OrdemDoRodizio } from "@/components/clube/Fases";
import { EstanteQueremos } from "@/components/clube/Escolhas";
import { SugerirLivro, SugestoesPorPessoa } from "@/components/clube/Sugestoes";

export default function EscolhasPage() {
  const { clube, fase, jeito, votacao, souMembro, rodizio, eu } = useClube();
  const votando = jeito === "votacao" && votacao.aberta;
  // quem escolhe, no rodízio; nos outros jeitos, como a escolha acontece
  const vez = jeito === "rodizio" ? rodizio.vez : null;
  const quem = vez ? (vez.usuario_id === eu ? "você" : nomeCurto(vez.pessoa.nome) || vez.pessoa.usuario || "alguém") : "";
  const titulo = vez ? (quem === "você" ? "a próxima vez é sua" : `a próxima vez é de ${quem}`) : "qual vai ser o próximo?";
  const como = { rodizio: quem === "você" ? "você escolhe o próximo livro" : "é quem escolhe o próximo livro", votacao: votando ? "a votação está aberta" : "o clube decide no voto", sorteio: "a roleta escolhe por vocês", moderacao: "quem organiza escolhe entre as ideias" }[jeito];
  return (
    <div className="mx-auto w-full min-w-0 max-w-[720px] space-y-6 px-4 pt-4 pb-6 lg:max-w-none lg:px-0">
      <header className={`${lavado.amarelo} flex items-center gap-4 rounded-3xl p-5`}>
        {vez ? <Avatar pessoa={vez.pessoa} tamanho={60} /> : <Estrela className="size-10 flex-none" />}
        <span className="min-w-0"><h2 className="!text-[20px] leading-tight !font-semibold">{titulo}</h2><p className="mt-1 text-[13px]">{como}</p></span>
      </header>
      {fase === "escolher" ? (
        <div id={jeito !== "rodizio" ? "sugerir" : undefined} className="scroll-mt-24"><FaseEscolher /></div>
      ) : (
        <>
          <EstanteQueremos naAbaEscolhas />
          {souMembro && !votando && jeito !== "rodizio" ? <div id="sugerir" className="scroll-mt-24"><SugerirLivro cheio /></div> : null}
          {jeito === "rodizio" ? <OrdemDoRodizio titulo="a ordem do clube" /> : null}
        </>
      )}
      {jeito === "rodizio" ? (
        <section id="minhas-sugestoes" className="scroll-mt-24 space-y-3">
          <Titulo>de cada pessoa</Titulo>
          <p className="text-[13px] text-cinza">a primeira ideia de cada pessoa é a que vale na vez dela.</p>
          <SugestoesPorPessoa />
          <div id="sugerir" className="scroll-mt-24"><SugerirLivro cheio /></div>
        </section>
      ) : null}
      <Link href={`/clubes/${clube.id}/estante/queremos-ler`} className="flex min-h-11 items-center justify-center text-[13px] font-semibold text-bordo">abrir estante queremos ler ›</Link>
    </div>
  );
}
