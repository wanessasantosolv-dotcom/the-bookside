"use client";

import { useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatar } from "@/components/social/Pessoas";
import { marcaDe } from "@/lib/conversa";
import type { Atividade } from "@/lib/social";

const quando = (iso: string) => {
  const d = new Date(iso);
  const hoje = new Date();
  const mesmoDia = d.toDateString() === hoje.toDateString();
  return mesmoDia
    ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
};

/** uma mensagem da conversa; quem ainda não chegou na página vê escondida */
export function Mensagem({ a }: { a: Atividade }) {
  const { membros, progresso, eu } = useClube();
  const { marca, texto } = marcaDe(a);
  const pessoa = membros.find((m) => m.usuario_id === a.autor)?.pessoa ?? null;
  const nome = a.autor === eu ? "Você" : nomeCurto(pessoa?.nome) || "Alguém";
  const minha = progresso.find((p) => p.usuario_id === eu);
  const pagina = marca?.tipo === "pagina" ? marca.pagina : null;
  const esconder = !!pagina && a.autor !== eu && minha?.status !== "terminei" && (minha?.numero ?? 0) < pagina;
  const [ver, setVer] = useState(false);

  return (
    <li className="flex gap-3 py-3">
      <Avatar pessoa={pessoa} tamanho={36} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px]">
          <b className="font-semibold text-tinta">{nome}</b>{" "}
          <span className="text-cinza">
            · {quando(a.criado_em)}
            {pagina ? ` · pág. ${pagina}` : ""}
          </span>
        </p>
        {esconder && !ver ? (
          <button type="button" onClick={() => setVer(true)} className="mt-1 rounded-xl bg-creme-quente px-3 py-2 text-left text-[13px] text-cinza">
            Fala da página {pagina}, e você ainda não chegou lá. <span className="font-semibold text-bordo">Ver mesmo assim</span>
          </button>
        ) : (
          <p className="mt-0.5 whitespace-pre-line text-[15px] leading-relaxed text-tinta">{texto}</p>
        )}
      </div>
    </li>
  );
}
