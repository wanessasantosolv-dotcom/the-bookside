"use client";

import Link from "next/link";
import { useClube } from "@/components/clube/ClubeContexto";
import { FeedDoClube } from "@/components/clube/FeedDoClube";

/** Conversa do clube: o mural (mensagens, fichas, encontros e leituras) num lugar só. */
export default function ConversaDoClubePage() {
  const { clube } = useClube();
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pt-5 pb-10 sm:px-5 lg:px-0 lg:pt-6">
      <FeedDoClube />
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
