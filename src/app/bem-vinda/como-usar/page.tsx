"use client";

import Image from "next/image";
import { registrarEventoAnalytics } from "@/lib/analytics";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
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
    texto: "acompanhe o livro atual, registre a página, compartilhe seu avanço ou finalize a leitura.",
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
    texto: "organize lendo, quero ler e lidos, crie estantes, importe seu histórico do Goodreads e use o + para adicionar livros.",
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
    texto: "convide amigos ou encontre uma leitura conjunta pública. acompanhe o progresso e converse com proteção contra spoilers.",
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
    titulo: "sua identidade *literária*.",
    texto: "sua jornada, favoritos e conquistas ficam no perfil. descubra sua carta literária no teste nas entrelinhas.",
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
  {
    aba: "modo foco", titulo: "um momento só seu.", texto: "abra o modo foco, leia com o mascote e registre o tempo da sua sessão. pause quando precisar.",
    mock: <div className="overflow-hidden rounded-[20px] bg-creme-quente"><div className="relative mx-auto h-44 w-full overflow-hidden bg-creme"><Image src="/foco/sem-janela/dia/lendo.webp" alt="mascote lendo no modo foco" fill className="object-contain" sizes="(max-width: 640px) 90vw, 420px" /></div><div className="flex items-center justify-between p-4"><span className="font-revista text-2xl tabular-nums">25:00</span><span className="rounded-pill bg-bordo px-4 py-2 text-xs text-creme">iniciar foco</span></div></div>,
  },
  {
    aba: "explorar", titulo: "encontre novas *histórias*.", texto: "receba indicações pelos seus gostos, descubra estantes públicas e explore as sugestões do livreiro.",
    mock: <><div className={cartao}><p className="mb-2 text-xs font-bold text-cinza">para sua próxima leitura</p><div className="flex justify-center gap-3"><Capa titulo="Piranesi" cor="#52664e" w={66}/><Capa titulo="O avesso da pele" cor="#b75a6b" w={66}/><Capa titulo="A biblioteca da meia-noite" cor="#35466c" w={66}/></div></div><div className={cartao}><p className="font-revista text-base">estantes da comunidade</p><p className="mt-1 text-xs text-cinza">livros para viajar sem sair de casa</p></div></>,
  },
  {
    aba: "comunidade", titulo: "a leitura rende *conversa*.", texto: "compartilhe pensamentos e atualizações, acompanhe amigos, curta, responda e converse sobre livros.",
    mock: <><div className={cartao}><div className="flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-full bg-rosa-fundo text-bordo">a</span><span className="text-xs font-bold">@amiga.leitora</span></div><p className="mt-3 text-sm">terminei esse livro e ainda estou pensando no final!</p><div className="mt-3 flex gap-4 text-xs text-bordo">♡ curtir <span>↳ responder</span></div></div><div className={cartao}><p className="text-xs text-cinza">seu próximo post</p><p className="mt-1 text-sm">o que você está lendo?</p></div></>,
  },
  {
    aba: "clubes", titulo: "um clube, muitas *histórias*.", texto: "escolham o próximo livro, votem, combinem encontros e acompanhem a leitura e as resenhas do grupo.",
    mock: <><div className={cartao}><div className="flex items-center gap-3"><Estrela tamanho={40} cor="#b75a6b"/><div><p className="font-revista text-lg">clube das entrelinhas</p><p className="text-xs text-cinza">leitura do mês · 4 participantes</p></div></div></div><div className={cartao}><p className="text-sm font-bold">próximo encontro</p><p className="mt-1 text-xs text-cinza">sábado · 16h</p><div className="mt-3 flex gap-2"><span className="rounded-pill bg-manteiga px-3 py-2 text-xs">eu vou</span><span className="rounded-pill border border-linha px-3 py-2 text-xs">votar no próximo livro</span></div></div></>,
  },
  {
    aba: "resenhas e grifos", titulo: "guarde o que te *marcou*.", texto: "registre frases e anotações, faça sua ficha de leitura e avalie o livro. suas resenhas ajudam a formar sua jornada.",
    mock: <><div className={cartao}><p className="text-xs font-bold text-cinza">grifos · página 42</p><p className="mt-2 font-revista text-lg leading-snug"><span className="bg-manteiga/60">uma frase para voltar depois.</span></p></div><div className={cartao}><p className="font-revista text-base">minha ficha de leitura</p><p className="mt-1 text-xl tracking-widest text-bordo">★★★★☆</p><p className="mt-2 text-xs text-cinza">minhas impressões sobre a história</p></div></>,
  },
  {
    aba: "desafios", titulo: "cada página é uma *conquista*.", texto: "participe de desafios, acompanhe seu ritmo, desbloqueie selos e celebre cada livro finalizado.",
    mock: <><div className={cartao}><div className="flex justify-between text-xs font-bold"><span>desafio de leitura</span><span className="text-bordo">3 de 5</span></div><div className="mt-3 h-2 rounded-full bg-linha"><div className="h-2 w-3/5 rounded-full bg-oliva"/></div></div><div className="flex justify-center gap-4"><Estrela tamanho={56} cor="#e9b84a"/><Estrela tamanho={56} cor="#d9839a"/><Estrela tamanho={56} cor="#8297d1"/></div></>,
  },
  {
    aba: "journal", titulo: "do seu *jeito*.", texto: "personalize seu caderninho, registre memórias da leitura e compartilhe a sua jornada literária. explore o restante quando quiser.",
    mock: <div className="mx-auto w-full max-w-[280px] -rotate-2 rounded-[6px_20px_20px_6px] border-l-8 border-bordo bg-creme-quente p-5 shadow-sm"><p className="font-accent text-xs italic text-bordo">meu journal</p><p className="mt-3 font-revista text-xl">memórias de leitura</p><div className="mt-4 flex items-end gap-3"><Capa titulo="Hamnet" cor="#52664e"/><Capa titulo="Torto arado" cor="#35466c"/><Estrela tamanho={32} cor="#e9b84a"/></div><div className="mt-4 space-y-2"><div className="h-px bg-linha"/><div className="h-px bg-linha"/><div className="h-px bg-linha"/></div></div>,
  },

];

const TOUR = [0, 4, 1, 5, 6, 2, 7, 8, 9, 3, 10].map((i) => PASSOS[i]);

/** Passeio opcional pelas ferramentas, sem navegação falsa. */
export default function ComoUsarPage() {
  const router = useRouter();
  const atualizar = usePerfil((s) => s.atualizar);
  const [i, setI] = useState(0);
  const passo = TOUR[i];
  const ultimo = i === TOUR.length - 1;
  const terminar = () => { atualizar({ tourVisto: true }); void registrarEventoAnalytics("tour_complete"); router.replace("/inicio"); };

  return (
    <div className="min-h-dvh bg-mesa lg:bg-creme">
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-creme lg:grid lg:max-w-[1000px] lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto] lg:items-center lg:gap-x-12 lg:px-12">
        <header className="sticky top-0 z-20 bg-creme px-5 pt-[max(12px,env(safe-area-inset-top))] pb-3 lg:col-span-2 lg:px-0">
          <div className="flex items-center justify-between gap-3">
            <button type="button" className="min-h-11 text-[13px] font-semibold text-bordo disabled:opacity-40" disabled={i === 0} onClick={() => setI(i - 1)}>voltar</button>
            <span className="text-xs text-cinza">{i + 1} de {TOUR.length}</span>
            <button type="button" onClick={terminar} className="min-h-11 text-[13px] font-semibold text-cinza">pular passeio</button>
          </div>
          <div role="progressbar" aria-label="progresso do passeio" aria-valuemin={1} aria-valuemax={TOUR.length} aria-valuenow={i + 1} className="h-1 rounded-full bg-linha"><div className="h-1 rounded-full bg-bordo transition-[width]" style={{ width: `${(i+1)/TOUR.length*100}%` }}/></div>
        </header>
        <div key={i} className="animate-subir mx-5 mt-3 flex min-h-[240px] flex-col justify-center gap-3 rounded-[24px] bg-[#e9e6dd] p-4 lg:row-span-2 lg:mx-0 lg:min-h-[390px] lg:p-8">{passo.mock}</div>
        <div key={`t${i}`} className="animate-subir px-5 pt-5 pb-5 lg:self-end lg:px-0">
          <p className="mb-2 text-xs font-bold text-bordo">{passo.aba}</p>
          <h1 className="font-revista !text-[28px] !leading-[1.15] lg:!text-[40px]">{comDestaque(passo.titulo)}</h1>
          <p className="mt-2.5 text-[14px] leading-relaxed text-cinza lg:text-[16px]">{passo.texto}</p>
        </div>
        <footer className="sticky bottom-0 z-10 mt-auto bg-creme px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] lg:static lg:mt-0 lg:self-start lg:px-0">
          <Botao onClick={() => { if (ultimo) terminar(); else { setI(i + 1); window.scrollTo(0, 0); } }}>{ultimo ? "começar a ler" : "próximo"}</Botao>
        </footer>
      </main>
    </div>
  );
}
