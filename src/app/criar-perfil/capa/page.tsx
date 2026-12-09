"use client";

import { useRef, useState } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";
import { useModoEscuro } from "@/components/Aparencia";
import { Passo } from "@/components/onboarding/Passo";
import { Frente } from "@/components/perfil/Carteirinha";
import { Botao, BotaoLink } from "@/components/ui/Botao";
import { reduzirImagem } from "@/lib/imagem";
import { usePerfil } from "@/lib/perfil-store";

/** a capa da carteirinha: uma imagem da galeria, opcional (a cor vem do tema, mais adiante) */
export default function CapaPage() {
  const p = usePerfil();
  const escuro = useModoEscuro();
  const galeria = useRef<HTMLInputElement>(null);
  const [paraAjustar, setParaAjustar] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Passo
      voltar={{ href: "/criar-perfil/foto", rotulo: "foto" }}
      passo={3}
      eyebrow="sua carteirinha de leitor"
      frase="a capa da sua carteirinha"
      titulo="a capa da sua carteirinha"
      descricao="uma imagem da sua galeria no topo do perfil. se preferir, pule; dá para pôr depois."
      rodape={<BotaoLink href="/criar-perfil/frase">{p.capaImagem ? "continuar" : "pular"}</BotaoLink>}
    >
      <Frente estatica escuro={escuro} p={{ nome: p.nome, foto: p.foto, frase: p.frase, tema: p.tema, capaImagem: p.capaImagem, capaPosY: p.capaPosY, favoritos: [] }} sub={<p className="text-[13px]">@{p.usuario || "seu.nome"}</p>} />
      <input
        ref={galeria}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const arquivo = e.target.files?.[0];
          e.target.value = "";
          if (!arquivo) return;
          setOcupado(true);
          setErro(null);
          try {
            setParaAjustar(await reduzirImagem(arquivo, 3000, 0.92));
          } catch {
            setErro("Não foi possível abrir a imagem. Escolha outro arquivo.");
          } finally {
            setOcupado(false);
          }
        }}
      />
      <Botao variante="contorno" disabled={ocupado} className="mt-5 !h-12" onClick={() => galeria.current?.click()}>
        {ocupado ? "Preparando imagem…" : p.capaImagem ? "trocar a capa" : "escolher uma imagem"}
      </Botao>
      {p.capaImagem ? (
        <Botao variante="contorno" className="mt-3 !h-12" onClick={() => setParaAjustar(p.capaImagem)}>
          ajustar a capa
        </Botao>
      ) : null}
      {erro ? <p role="alert" className="mt-2 text-sm text-bordo">{erro}</p> : null}
      {paraAjustar ? (
        <AjustarFoto
          src={paraAjustar}
          formato="capa"
          posY={paraAjustar === p.capaImagem ? p.capaPosY : 50}
          onCancelar={() => setParaAjustar(null)}
          onPronto={(dataUrl, posY) => {
            p.atualizar({ capaImagem: dataUrl, capaPosY: posY ?? 50 });
            setParaAjustar(null);
          }}
        />
      ) : null}
    </Passo>
  );
}
