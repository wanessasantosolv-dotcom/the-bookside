"use client";

import { useCallback, useMemo, useState } from "react";
import { CompartilharCarteirinha } from "@/components/perfil/Carteirinha";
import { leiturasConcluidas } from "@/lib/leituras";
import { paginasDoLivro } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

/** convidar alguém: abre a carteirinha como arte, com recado e o link do perfil */
export function ConvidarAmigos() {
  const perfil = usePerfil();
  const [aberto, setAberto] = useState(false);
  const fechar = useCallback(() => setAberto(false), []);
  const concluidas = useMemo(() => leiturasConcluidas(perfil.livros), [perfil.livros]);
  if (!perfil.usuario) return null;
  const historico = {
    livros: concluidas.length,
    paginas: concluidas.reduce((n, l) => n + (paginasDoLivro(l) ?? 0), 0),
    resenhas: perfil.livros.filter((l) => l.resenha?.trim()).length,
  };
  const favoritos = (perfil.favoritos ?? []).map((id) => perfil.livros.find((l) => l.id === id)).filter((l): l is LivroSalvo => !!l).slice(0, 4);
  const pessoa = { nome: perfil.nome || perfil.usuario, foto: perfil.foto, frase: perfil.frase, tema: perfil.tema, capaImagem: perfil.capaImagem, capaPosY: perfil.capaPosY, favoritos };
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className="mt-6 flex w-full items-center gap-3.5 rounded-[20px] border border-dashed border-[#c7b8aa] px-4 py-3.5 text-left text-ameixa">
        <span aria-hidden className="relative h-[52px] w-[40px] flex-none -rotate-6 overflow-hidden rounded-[6px] bg-[#711427] shadow-[0_6px_12px_-8px_rgba(0,0,0,.5)]">
          <span className="absolute inset-x-0 top-0 h-[18px] bg-[#FBDB91]" />
          {perfil.foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={perfil.foto} alt="" className="absolute top-[10px] left-[5px] size-[16px] rounded-full object-cover ring-2 ring-[#711427]" />
          ) : <span className="absolute top-[10px] left-[5px] size-[16px] rounded-full bg-[#ECAABB] ring-2 ring-[#711427]" />}
          <span className="absolute top-[31px] left-[5px] h-[3px] w-[22px] rounded bg-[#FBF2E6]/80" />
          <span className="absolute top-[38px] left-[5px] h-[3px] w-[14px] rounded bg-[#FBF2E6]/50" />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-[15px] font-extrabold">convidar <i className="font-normal text-bordo" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>alguém</i></b>
          <span className="block text-[12.5px] text-cinza">mande sua carteirinha com o link do perfil</span>
        </span>
        <span aria-hidden className="text-bordo">→</span>
      </button>
      {aberto ? <CompartilharCarteirinha convite p={pessoa} usuario={perfil.usuario} historico={historico} fechar={fechar} /> : null}
    </>
  );
}
