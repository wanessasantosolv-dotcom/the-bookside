"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { comDestaque } from "@/components/cadastro/titulo";
import { Estrela } from "@/components/cadastro/Arte";
import { Botao } from "@/components/ui/Botao";
import { usePerfil } from "@/lib/perfil-store";

const cartao = "rounded-[18px] border border-linha bg-creme-quente p-4";

function Capa({ titulo, cor, w = 60 }: { titulo: string; cor: string; w?: number }) {
  return (
    <div className="flex-none rounded-[5px] p-2 font-accent text-[11px] leading-[13px] text-creme italic" style={{ width: w, height: w * 1.5, background: cor }}>
      {titulo}
    </div>
  );
}

const ABAS = [
  { nome: "início", d: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { nome: "estantes", d: "M5 4h4v16H5zM11 4h4v16h-4zM17 5l3 .8-3 14-2.500-.6" },
  { nome: "juntos", d: "M8 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-3 3-5 6-5s6 2 6 5M17 11a3 3 0 100-6M18 15c2 .5 4 2.500 4 5" },
  { nome: "você", d: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6" },
];

function Carteirinha() {
  const nome = usePerfil((s) => s.nome);
  const usuario = usePerfil((s) => s.usuario);
  return (
    <div className={`${cartao} flex items-center gap-3`}>
      <span className="font-revista flex size-[52px] items-center justify-center rounded-full bg-bordo text-[24px] text-creme">{(nome.trim()[0] ?? "b").toUpperCase()}</span>
      <div><div className="font-revista text-[19px]">{nome || "seu nome"}</div><div className="text-[12px] text-cinza">@{usuario || "seu.usuario"}</div></div>
    </div>
  );
}

const PASSOS: { aba: string; titulo: string; texto: string; mock: ReactNode }[] = [
  {
    aba: "início",
    titulo: "atualize onde *parou*.",
    texto: "no início fica o livro de agora. anote a página ou abra o modo foco.",
    mock: (
      <>
        <div className={cartao}>
          <div className="flex gap-3.5">
            <Capa titulo="Água fresca para as flores" cor="#75132c" w={72} />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold text-cinza">lendo agora</div>
              <div className="font-revista mt-1 text-[17px] leading-[21px]">Água fresca para as flores</div>
              <div className="mt-3.5 h-1.5 rounded-full bg-linha"><div className="h-1.5 w-[73%] rounded-full bg-bordo" /></div>
              <div className="mt-1.5 text-[12px] text-cinza">página 350 de 480</div>
            </div>
          </div>
        </div>
        <div className="flex gap-2.5">
          <span className="flex h-11 flex-1 items-center justify-center rounded-pill bg-bordo text-[13px] font-bold text-creme">anotar página</span>
          <span className="flex h-11 flex-1 items-center justify-center rounded-pill bg-manteiga text-[13px] font-bold text-[#3b0716]">modo foco</span>
        </div>
      </>
    ),
  },
  {
    aba: "estantes",
    titulo: "cada livro no seu *lugar*.",
    texto: "lendo, quero ler, lidos e as estantes que você inventar. toque no + pra guardar um.",
    mock: (
      <>
        {[
          ["lendo", [["Água fresca", "#75132c"], ["Hamnet", "#52664e"]]],
          ["quero ler", [["Torto arado", "#35466c"], ["Gilead", "#a96c47"]]],
        ].map(([nome, livros]) => (
          <div key={nome as string}>
            <div className="mb-2 text-[12px] font-bold">{nome as string}</div>
            <div className="flex items-end gap-2 rounded-[4px] border-b-8 border-[#c98a5e] px-1.5">
              {(livros as string[][]).map(([t, c]) => <Capa key={t} titulo={t} cor={c} />)}
              {nome === "quero ler" ? <span className="flex size-[60px] h-[90px] flex-none items-center justify-center rounded-[5px] border-2 border-dashed border-bege text-[22px] text-bordo">+</span> : null}
            </div>
          </div>
        ))}
      </>
    ),
  },
  {
    aba: "juntos",
    titulo: "leia *junto*, sem spoiler.",
    texto: "leia em dupla ou em clube. no clube, spoiler marcado só abre pra quem já chegou na página.",
    mock: (
      <>
        <div className={cartao}>
          <div className="flex justify-between text-[12px] font-bold"><span>você</span><span className="text-bordo">pág. 350</span></div>
          <div className="mt-1.5 mb-3 h-2 rounded-full bg-linha"><div className="h-2 w-[73%] rounded-full bg-bordo" /></div>
          <div className="flex justify-between text-[12px] font-bold"><span>sua dupla</span><span className="text-oliva">pág. 410</span></div>
          <div className="mt-1.5 h-2 rounded-full bg-linha"><div className="h-2 w-[85%] rounded-full bg-oliva" /></div>
        </div>
        <div className={cartao}>
          <div className="text-[11px] text-cinza">na página 120</div>
          <div className="mt-1 text-[14px]">essa carta me pegou de jeito.</div>
        </div>
        <div className={`${cartao} flex items-center gap-2.5 text-[13px] text-cinza`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3" /></svg>
          um spoiler da página 390
        </div>
      </>
    ),
  },
  {
    aba: "você",
    titulo: "sua carteirinha de *leitora*.",
    texto: "meta do ano, favoritos, resenhas e conquistas ficam no seu perfil.",
    mock: (
      <>
        <Carteirinha />
        <div className={cartao}>
          <div className="flex justify-between text-[13px] font-bold"><span>sua meta</span><span className="text-bordo">3 de 12</span></div>
          <div className="mt-2.5 flex gap-[3px]">{Array.from({ length: 12 }, (_, k) => <span key={k} className={`h-[38px] flex-1 rounded-[3px] ${k < 3 ? "bg-bordo" : "bg-linha"}`} />)}</div>
        </div>
        <div className="flex justify-center gap-[18px]"><Estrela tamanho={40} cor="#e9b84a" /><Estrela tamanho={40} cor="#d9839a" /><Estrela tamanho={40} cor="#a8a599" /></div>
      </>
    ),
  },
];

/** Passo a passo da primeira abertura: uma tela para cada aba do app. */
export default function ComoUsarPage() {
  const router = useRouter();
  const atualizar = usePerfil((s) => s.atualizar);
  const [i, setI] = useState(0);
  const passo = PASSOS[i];
  const ultimo = i === PASSOS.length - 1;

  // quem já passou por aqui não vê o passo a passo antigo, em cima das telas
  useEffect(() => { atualizar({ tourVisto: true }); }, [atualizar]);
  const terminar = () => router.replace("/inicio");

  return (
    <div className="min-h-dvh bg-mesa lg:bg-creme">
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-creme lg:grid lg:max-w-[1040px] lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto_auto] lg:items-center lg:gap-x-10 lg:px-10 lg:py-8">
        <div className="flex items-center justify-between px-6 pt-3.5 lg:col-span-2">
          <div role="img" aria-label={`passo ${i + 1} de ${PASSOS.length}`} className="flex gap-1.5">
            {PASSOS.map((_, k) => <span key={k} className={`h-2 rounded-full ${k === i ? "w-[22px] bg-bordo" : "w-2 bg-linha"}`} />)}
          </div>
          <button type="button" onClick={terminar} className="flex h-11 items-center text-[13px] font-bold text-cinza">pular</button>
        </div>
        <div key={i} className="animate-subir mx-6 mt-2 flex h-[356px] flex-col justify-center gap-3 rounded-[28px] bg-[#e9e6dd] p-5 lg:row-span-2 lg:mx-0 lg:h-[440px] lg:p-8">{passo.mock}</div>
        <div key={`t${i}`} className="animate-subir px-6 pt-6 lg:self-end lg:px-0 lg:pb-8">
          <h1 className="font-revista !text-[32px] !leading-[1.15] lg:!text-[44px]">{comDestaque(passo.titulo)}</h1>
          <p className="mt-2.5 text-[14.5px] leading-[1.55] text-cinza">{passo.texto}</p>
        </div>
        <div className="mt-auto px-6 pt-4 pb-3.5 lg:mt-0 lg:self-start lg:px-0">
          <Botao onClick={() => (ultimo ? terminar() : setI(i + 1))}>{ultimo ? "começar a ler" : "próximo"}</Botao>
        </div>
        <nav aria-hidden className="flex border-t border-linha lg:col-span-2 lg:rounded-2xl bg-creme-quente px-2 pt-2 pb-[max(10px,env(safe-area-inset-bottom))]">
          {ABAS.map((a) => (
            <span key={a.nome} className={`flex flex-1 flex-col items-center gap-[3px] text-[11px] font-bold ${a.nome === passo.aba ? "text-bordo" : "text-[#8a8c84]"}`}>
              <span className={`flex h-7 w-11 items-center justify-center rounded-full ${a.nome === passo.aba ? "bg-[#f3e3e6]" : ""}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={a.d} /></svg>
              </span>
              {a.nome}
            </span>
          ))}
        </nav>
      </main>
    </div>
  );
}
