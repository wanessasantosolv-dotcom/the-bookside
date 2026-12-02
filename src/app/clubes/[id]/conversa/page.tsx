"use client";

import Link from "next/link";
import { useState } from "react";
import { useClube } from "@/components/clube/ClubeContexto";
import { EscreverNoClube } from "@/components/clube/EscreverNoClube";
import { FeedDoClube } from "@/components/clube/FeedDoClube";

/** Conversa do clube: o mural (mensagens, fichas, encontros e leituras) num lugar só. */
export default function ConversaDoClubePage() {
  const { clube } = useClube();
  const [versao, setVersao] = useState(0);
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pt-5 pb-10 sm:px-5 lg:px-0 lg:pt-6">
      <EscreverNoClube aoPublicar={() => setVersao((v) => v + 1)} />
      <div className="mt-5">
        <FeedDoClube key={versao} />
      </div>
      <p className="mt-6 text-[13px] text-cinza">
        Fichas e opiniões de cada leitura também ficam na página do livro, em{" "}
        <Link href={`/clubes/${clube.id}/livros?ver=lidos`} className="font-semibold text-bordo hover:underline">
          Livros
        </Link>
        .
      </p>
    </div>
  );
}
